#include "CoreMinimal.h"
#include "GlobalShader.h"
#include "ShaderParameterStruct.h"
#include "RenderGraphBuilder.h"
#include "RenderGraphUtils.h"
#include "RenderingThread.h"
#include "RHICommandList.h"
#include "RHIGPUReadback.h"
#include "Misc/AutomationTest.h"
#include "Misc/Paths.h"
#include "Misc/FileHelper.h"
#include "HAL/FileManager.h"
#include "ImageUtils.h"

class FEbruFilmDropCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruFilmDropCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruFilmDropCS, FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters, )
        SHADER_PARAMETER(FIntPoint, GridSize)
        SHADER_PARAMETER(FVector2f, Center)
        SHADER_PARAMETER(float, Radius)
        SHADER_PARAMETER(float, OldRadius)
        SHADER_PARAMETER(float, Sharpness)
        SHADER_PARAMETER(FVector4f, NewPigment)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>, InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>, OutputFilm)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    {
        return IsFeatureLevelSupported(P.Platform, ERHIFeatureLevel::SM5);
    }
};
IMPLEMENT_GLOBAL_SHADER(FEbruFilmDropCS, "/EbruSurface/Private/EbruFilmDrop.usf", "MainCS", SF_Compute);

namespace EbruSurfaceLab
{
    struct FFixtureResult
    {
        TArray<FVector4f> Before;
        TArray<FVector4f> After;
        bool bReadback = false;
    };

    static FRDGBufferRef Drop(FRDGBuilder& Graph, FRDGBufferRef Input, FIntPoint Size, FVector2f Center,
        float Radius, FVector4f Pigment, const TCHAR* BufferName, float OldRadius=0.0f,float Sharpness=1.0f)
    {
        FRDGBufferRef Output = Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector4f), Size.X * Size.Y), BufferName);
        auto* P = Graph.AllocParameters<FEbruFilmDropCS::FParameters>();
        P->GridSize = Size;
        P->Center = Center;
        P->Radius = Radius;
        P->OldRadius = OldRadius;
        P->Sharpness = Sharpness;
        P->NewPigment = Pigment;
        P->InputFilm = Graph.CreateSRV(Input);
        P->OutputFilm = Graph.CreateUAV(Output);
        TShaderMapRef<FEbruFilmDropCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph, RDG_EVENT_NAME("EbruFilmDrop"), CS, P, FComputeShaderUtils::GetGroupCount(Size, 8));
        return Output;
    }

    static void Run(FRHICommandListImmediate& RHICmdList, FIntPoint Size, FFixtureResult& Result)
    {
        const int32 Count = Size.X * Size.Y;
        const uint32 Bytes = Count * sizeof(FVector4f);
        TArray<FVector4f> Clear;
        Clear.Init(FVector4f(0,0,0,0), Count);
        FRHIGPUBufferReadback First(TEXT("EbruBefore"));
        FRHIGPUBufferReadback Second(TEXT("EbruAfter"));
        FRDGBuilder Graph(RHICmdList);
        FRDGBufferRef Start = CreateStructuredBuffer(Graph, TEXT("EbruClear"), Clear);
        const FVector2f Center(Size.X * 0.5f, Size.Y * 0.5f);
        FRDGBufferRef A = Drop(Graph, Start, Size, Center, Size.Y * 0.145833333f, FVector4f(1,0,0,1), TEXT("EbruRed"));
        FRDGBufferRef B = Drop(Graph, A, Size, Center, Size.Y * 0.083333333f, FVector4f(0,0,1,1), TEXT("EbruBlue"));
        AddEnqueueCopyPass(Graph, &First, A, Bytes);
        AddEnqueueCopyPass(Graph, &Second, B, Bytes);
        Graph.Execute();
        // Bounded one-off fixture only; production drawing must use asynchronous readback, never block per frame.
        RHICmdList.SubmitAndBlockUntilGPUIdle();
        if (!First.IsReady() || !Second.IsReady()) return;
        const void* AData = First.Lock(Bytes);
        if (!AData) return;
        Result.Before.SetNumUninitialized(Count);
        FMemory::Memcpy(Result.Before.GetData(), AData, Bytes);
        First.Unlock();
        const void* BData = Second.Lock(Bytes);
        if (!BData) return;
        Result.After.SetNumUninitialized(Count);
        FMemory::Memcpy(Result.After.GetData(), BData, Bytes);
        Second.Unlock();
        Result.bReadback = true;
    }

    static bool SavePreview(const FString& Path, FIntPoint Size, const TArray<FVector4f>& Data)
    {
        TArray<FColor> Pixels;
        Pixels.Reserve(Data.Num());
        const FLinearColor Bath(0.78f, 0.73f, 0.62f);
        const FLinearColor Red(0.62f, 0.035f, 0.027f);
        const FLinearColor Blue(0.018f, 0.09f, 0.48f);
        for (const FVector4f& V : Data)
        {
            const FLinearColor Film = Red * V.X + Blue * V.Z + Bath * (1.0f - FMath::Clamp(V.W,0.0f,1.0f));
            Pixels.Add(Film.ToFColorSRGB());
            Pixels.Last().A = 255;
        }
        TArray64<uint8> Png;
        FImageUtils::PNGCompressImageArray(Size.X, Size.Y, TArrayView64<const FColor>(Pixels.GetData(), Pixels.Num()), Png);
        return Png.Num() > 0 && FFileHelper::SaveArrayToFile(Png, *Path);
    }
}

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruGPUFilmTest, "EbruAtlas.Physics.GPU.DoubleDrop", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FEbruGPUFilmTest::RunTest(const FString& Parameters)
{
    using namespace EbruSurfaceLab;
    const FIntPoint Size(512,384);
    FFixtureResult R;
    ENQUEUE_RENDER_COMMAND(EbruDropFixture)([&R, Size](FRHICommandListImmediate& RHICmdList)
    {
        Run(RHICmdList, Size, R);
    });
    FlushRenderingCommands();
    if (!TestTrue(TEXT("Both RDG GPU buffers read back"), R.bReadback)) return false;
    if (!TestEqual(TEXT("After pixel count"), R.After.Num(), Size.X*Size.Y)) return false;
    if (!TestEqual(TEXT("Before pixel count"), R.Before.Num(), Size.X*Size.Y)) return false;
    double OldBefore=0, OldAfter=0, BlueAfter=0;
    bool bFinite=true, bBounded=true;
    for (int32 I=0; I<R.After.Num(); ++I)
    {
        const auto& V=R.After[I];
        OldBefore+=R.Before[I].X; OldAfter+=V.X; BlueAfter+=V.Z;
        bFinite &= FMath::IsFinite(V.X) && FMath::IsFinite(V.Y) && FMath::IsFinite(V.Z) && FMath::IsFinite(V.W);
        bBounded &= V.X>=-0.00001f && V.Z>=-0.00001f && V.W>=-0.00001f && V.W<=1.00001f;
    }
    const auto CenterIndex=(Size.Y/2)*Size.X+Size.X/2;
    const auto Center=R.After[CenterIndex];
    const auto Ring=R.After[CenterIndex+44];
    const auto Corner=R.After[0];
    const double Drift=OldBefore > 0 ? FMath::Abs(OldAfter-OldBefore)/OldBefore : 1;
    TestTrue(TEXT("Finite, bounded film values"), bFinite && bBounded);
    TestTrue(TEXT("New blue drop displaces red at center"), Center.Z>0.98f && Center.X<0.02f);
    TestTrue(TEXT("Prior red remains in annulus"), Ring.X>0.98f && Ring.Z<0.02f);
    TestTrue(TEXT("Clear far corner retained"), Corner.W<0.001f);
    TestTrue(TEXT("Old pigment area proxy within 3 percent"), OldBefore>0 && Drift<0.03);
    TestTrue(TEXT("New drop area within 3 percent of ideal disk"), FMath::Abs(BlueAfter-PI*32.0*32.0)/(PI*32.0*32.0)<0.03);
    AddInfo(FString::Printf(TEXT("GPU film 512x384: red before %.3f; after %.3f; relative drift %.4f%%; blue area %.3f"), OldBefore, OldAfter, Drift*100, BlueAfter));
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("Automation/G2-Lab"));
    IFileManager::Get().MakeDirectory(*Dir, true);
    TestTrue(TEXT("GPU before preview saved"), SavePreview(FPaths::Combine(Dir,TEXT("01-red.png")), Size, R.Before));
    TestTrue(TEXT("GPU after preview saved"), SavePreview(FPaths::Combine(Dir,TEXT("02-blue-displacement.png")), Size, R.After));
    return !HasAnyErrors();
}
#endif

class FEbruFilmTransportCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruFilmTransportCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruFilmTransportCS, FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters, )
        SHADER_PARAMETER(FIntPoint, GridSize)
        SHADER_PARAMETER(float,Strength)
        SHADER_PARAMETER(FVector2f,ToolCenter)
        SHADER_PARAMETER(FVector2f,ToolDirection)
        SHADER_PARAMETER(float,ToolRadius)
        SHADER_PARAMETER(int32,ToolMode)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>, InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>, OutputFilm)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    {
        return IsFeatureLevelSupported(P.Platform, ERHIFeatureLevel::SM5);
    }
};
IMPLEMENT_GLOBAL_SHADER(FEbruFilmTransportCS, "/EbruSurface/Private/EbruFilmTransport.usf", "MainCS", SF_Compute);


class FEbruFilmBudgetCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruFilmBudgetCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruFilmBudgetCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(float,Strength)
        SHADER_PARAMETER(FVector2f,ToolCenter)
        SHADER_PARAMETER(FVector2f,ToolDirection)
        SHADER_PARAMETER(float,ToolRadius)
        SHADER_PARAMETER(int32,ToolMode)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>,PositiveBudgetOut)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>,NegativeBudgetOut)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    { return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5); }
};
IMPLEMENT_GLOBAL_SHADER(FEbruFilmBudgetCS,"/EbruSurface/Private/EbruFilmSharp.usf","BudgetCS",SF_Compute);
class FEbruFilmSharpCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruFilmSharpCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruFilmSharpCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(float,Strength)
        SHADER_PARAMETER(FVector2f,ToolCenter)
        SHADER_PARAMETER(FVector2f,ToolDirection)
        SHADER_PARAMETER(float,ToolRadius)
        SHADER_PARAMETER(int32,ToolMode)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,PositiveBudget)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,NegativeBudget)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>,OutputFilm)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    { return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5); }
};
IMPLEMENT_GLOBAL_SHADER(FEbruFilmSharpCS,"/EbruSurface/Private/EbruFilmSharp.usf","SharpCS",SF_Compute);

namespace EbruSurfaceLab
{
    static FRDGBufferRef Transport(FRDGBuilder& Graph, FRDGBufferRef Input, FIntPoint Size)
    {
        auto* Output=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector4f),Size.X*Size.Y),TEXT("EbruConservativeFlow"));
        auto* P=Graph.AllocParameters<FEbruFilmTransportCS::FParameters>();
        P->GridSize=Size;
        // Deliberately conservative Courant bound: max face speed <= 0.24 cells/step.
        P->Strength=0.24f; P->ToolCenter=FVector2f(0,0); P->ToolDirection=FVector2f(1,0); P->ToolRadius=25; P->ToolMode=0;
        P->InputFilm=Graph.CreateSRV(Input);
        P->OutputFilm=Graph.CreateUAV(Output);
        TShaderMapRef<FEbruFilmTransportCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruConservativeTransport"),CS,P,FComputeShaderUtils::GetGroupCount(Size,8));
        return Output;
    }

    static FRDGBufferRef SharpTransport(FRDGBuilder& Graph,FRDGBufferRef Input,FIntPoint Size,FVector2f Center=FVector2f(0,0),FVector2f Direction=FVector2f(1,0),float Radius=25,int32 Mode=0)
    {
        const auto Desc=FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector4f),Size.X*Size.Y);
        auto* Pos=Graph.CreateBuffer(Desc,TEXT("EbruPositiveBudget"));
        auto* Neg=Graph.CreateBuffer(Desc,TEXT("EbruNegativeBudget"));
        auto* Out=Graph.CreateBuffer(Desc,TEXT("EbruSharpFilm"));
        auto* B=Graph.AllocParameters<FEbruFilmBudgetCS::FParameters>();
        B->GridSize=Size; B->Strength=Mode==0?0.24f:0.15f; B->ToolCenter=Center; B->ToolDirection=Direction; B->ToolRadius=Radius; B->ToolMode=Mode; B->InputFilm=Graph.CreateSRV(Input);
        B->PositiveBudgetOut=Graph.CreateUAV(Pos); B->NegativeBudgetOut=Graph.CreateUAV(Neg);
        TShaderMapRef<FEbruFilmBudgetCS> Budget(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        const auto Groups=FComputeShaderUtils::GetGroupCount(Size,8);
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruFilmBudgets"),Budget,B,Groups);
        auto* S=Graph.AllocParameters<FEbruFilmSharpCS::FParameters>();
        S->GridSize=Size; S->Strength=Mode==0?0.24f:0.15f; S->ToolCenter=Center; S->ToolDirection=Direction; S->ToolRadius=Radius; S->ToolMode=Mode; S->InputFilm=Graph.CreateSRV(Input);
        S->PositiveBudget=Graph.CreateSRV(Pos); S->NegativeBudget=Graph.CreateSRV(Neg); S->OutputFilm=Graph.CreateUAV(Out);
        TShaderMapRef<FEbruFilmSharpCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruFilmSharp"),CS,S,Groups);
        return Out;
    }

}
#if WITH_DEV_AUTOMATION_TESTS
namespace EbruSurfaceLab
{
    static bool ReadFilm(FRHIGPUBufferReadback& Read,TArray<FVector4f>& Out,int32 Count)
    {
        const uint32 Bytes=Count*sizeof(FVector4f);
        if(!Read.IsReady()) return false;
        const void* Ptr=Read.Lock(Bytes);
        if(!Ptr) return false;
        Out.SetNumUninitialized(Count);
        FMemory::Memcpy(Out.GetData(),Ptr,Bytes);
        Read.Unlock();
        return true;
    }
    struct FFlowFixture
    {
        TArray<FVector4f> Red, Early, Expanded, WallBefore, WallAfter, Sharp;
        bool bReadback=false;
    };
    static void RunFlow(FRHICommandListImmediate& Cmd,FIntPoint Size,FFlowFixture& R,bool bSharp=false)
    {
        const int32 Count=Size.X*Size.Y;
        const uint32 Bytes=Count*sizeof(FVector4f);
        TArray<FVector4f> Clear, Wall;
        Clear.Init(FVector4f(0,0,0,0),Count);
        Wall=Clear;
        // Wall-touching film and a separate internal patch exercise the closed boundary.
        for(int32 y=65;y<200;++y)
            for(int32 x=0;x<25;++x)
                Wall[y*Size.X+x]=FVector4f(0,0,1,1);
        FRHIGPUBufferReadback A(TEXT("EbruRed")), B(TEXT("EbruEarly")), C(TEXT("EbruExpanded")), D(TEXT("EbruWallBefore")), E(TEXT("EbruWallAfter")), F(TEXT("EbruSharpAfter"));
        FRDGBuilder Graph(Cmd);
        auto* Start=CreateStructuredBuffer(Graph,TEXT("EbruFlowClear"),Clear);
        auto* Red=Drop(Graph,Start,Size,FVector2f(225,191),65,FVector4f(1,0,0,1),TEXT("EbruOffCenterRed"));
        auto* Early=Drop(Graph,Red,Size,FVector2f(250,200),21.5f,FVector4f(0,0,1,1),TEXT("EbruBlueEarly"));
        auto* Expanded=Early;
        float Previous=21.5f;
        for(int32 i=2;i<=4;++i)
        {
            // Constant injected area per substep; radius follows sqrt(area).
            const float Radius=21.5f*FMath::Sqrt(float(i));
            Expanded=Drop(Graph,Expanded,Size,FVector2f(250,200),Radius,FVector4f(0,0,1,1),TEXT("EbruBlueGrowth"),Previous);
            Previous=Radius;
        }
        auto* WallStart=CreateStructuredBuffer(Graph,TEXT("EbruWallSeed"),Wall);
        auto* WallRed=Drop(Graph,WallStart,Size,FVector2f(225,191),65,FVector4f(1,0,0,1),TEXT("EbruWallRed"));
        auto* Advected=WallRed;
        for(int32 i=0;i<96;++i) Advected=Transport(Graph,Advected,Size);
        AddEnqueueCopyPass(Graph,&A,Red,Bytes);
        AddEnqueueCopyPass(Graph,&B,Early,Bytes);
        AddEnqueueCopyPass(Graph,&C,Expanded,Bytes);
        AddEnqueueCopyPass(Graph,&D,WallRed,Bytes);
        AddEnqueueCopyPass(Graph,&E,Advected,Bytes);
        if(bSharp){ auto* S=WallRed; for(int32 i=0;i<96;++i) S=SharpTransport(Graph,S,Size); AddEnqueueCopyPass(Graph,&F,S,Bytes); }
        Graph.Execute();
        Cmd.SubmitAndBlockUntilGPUIdle(); // test fixture only
        R.bReadback=ReadFilm(A,R.Red,Count)&&ReadFilm(B,R.Early,Count)&&ReadFilm(C,R.Expanded,Count)&&ReadFilm(D,R.WallBefore,Count)&&ReadFilm(E,R.WallAfter,Count)&&(!bSharp||ReadFilm(F,R.Sharp,Count));
    }
    static FVector4d Sum(const TArray<FVector4f>& Data)
    {
        FVector4d S(0,0,0,0);
        for(const auto& X:Data) S+=FVector4d(X);
        return S;
    }
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruGPUFlowTest,"EbruAtlas.Physics.GPU.OffCenterGrowthAndClosedFlow",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruGPUFlowTest::RunTest(const FString& Parameters)
{
    using namespace EbruSurfaceLab;
    const FIntPoint Size(512,384);
    FFlowFixture R;
    ENQUEUE_RENDER_COMMAND(EbruClosedFlowFixture)([&R,Size](FRHICommandListImmediate& Cmd){ RunFlow(Cmd,Size,R); });
    FlushRenderingCommands();
    if(!TestTrue(TEXT("Five real GPU readbacks"),R.bReadback)) return false;
    const auto Red=Sum(R.Red), Early=Sum(R.Early), Expanded=Sum(R.Expanded), Before=Sum(R.WallBefore), After=Sum(R.WallAfter);
    const double GrowthDrift=FMath::Abs(Expanded.X-Red.X)/Red.X;
    const double RedFlowDrift=FMath::Abs(After.X-Before.X)/Before.X;
    const double BlueFlowDrift=FMath::Abs(After.Z-Before.Z)/Before.Z;
    double Change=0; bool bBounds=true;
    for(int32 i=0;i<R.WallAfter.Num();++i)
    {
        const auto& X=R.WallAfter[i];
        Change+=FMath::Abs(X.Z-R.WallBefore[i].Z)+FMath::Abs(X.X-R.WallBefore[i].X);
        bBounds &= FMath::IsFinite(X.X)&&FMath::IsFinite(X.W)&&X.X>=-0.0001f&&X.Z>=-0.0001f&&X.W>=-0.0001f&&X.W<=1.0001f&&FMath::Abs(X.W-X.X-X.Z)<0.0001f;
    }
    TestTrue(TEXT("Off-center old red survives progressive growth within 4%"),GrowthDrift<0.04);
    TestTrue(TEXT("Blue area grows approximately fourfold"),FMath::Abs(Expanded.Z/Early.Z-4.0)<0.15);
    TestTrue(TEXT("New center is blue"),R.Expanded[200*Size.X+250].Z>0.98f);
    TestTrue(TEXT("Closed-domain red mass proxy within 0.1% after 96 steps"),RedFlowDrift<0.001);
    TestTrue(TEXT("Wall-touching blue mass proxy within 0.1% after 96 steps"),BlueFlowDrift<0.001);
    TestTrue(TEXT("Film actually moves, rather than being frozen"),Change>250.0);
    TestTrue(TEXT("Bounded and premultiplied film"),bBounds);
    AddInfo(FString::Printf(TEXT("G2b: red growth drift %.5f%%; blue %.3f -> %.3f; closed flow red drift %.6f%%, wall blue drift %.6f%%; L1 movement %.3f"),GrowthDrift*100,Early.Z,Expanded.Z,RedFlowDrift*100,BlueFlowDrift*100,Change));
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2b-Lab"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    TestTrue(TEXT("Progressive preview"),SavePreview(FPaths::Combine(Dir,TEXT("01-offcenter-early.png")),Size,R.Early));
    TestTrue(TEXT("Expanded preview"),SavePreview(FPaths::Combine(Dir,TEXT("02-offcenter-expanded.png")),Size,R.Expanded));
    TestTrue(TEXT("Closed-flow before preview"),SavePreview(FPaths::Combine(Dir,TEXT("03-wall-start.png")),Size,R.WallBefore));
    TestTrue(TEXT("Closed-flow after preview"),SavePreview(FPaths::Combine(Dir,TEXT("04-wall-flow.png")),Size,R.WallAfter));
    return !HasAnyErrors();
}
#endif

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruGPUSharpTest,"EbruAtlas.Physics.GPU.SharpConservativeTransport",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruGPUSharpTest::RunTest(const FString& Parameters)
{
    using namespace EbruSurfaceLab;
    const FIntPoint Size(512,384);
    FFlowFixture R;
    ENQUEUE_RENDER_COMMAND(EbruSharpFixture)([&R,Size](FRHICommandListImmediate& Cmd){ RunFlow(Cmd,Size,R,true); });
    FlushRenderingCommands();
    if(!TestTrue(TEXT("Sharp GPU readbacks"),R.bReadback)) return false;
    const auto Before=Sum(R.WallBefore), After=Sum(R.Sharp);
    double LowMix=0,SharpMix=0,Change=0; bool bBounds=true;
    for(int32 i=0;i<R.Sharp.Num();++i)
    {
        const auto& X=R.Sharp[i]; const auto& L=R.WallAfter[i];
        LowMix+=L.W*(1-L.W); SharpMix+=X.W*(1-X.W);
        Change+=FMath::Abs(X.X-R.WallBefore[i].X)+FMath::Abs(X.Z-R.WallBefore[i].Z);
        bBounds &= FMath::IsFinite(X.X)&&FMath::IsFinite(X.W)&&X.X>=-0.0001f&&X.Z>=-0.0001f&&X.W>=-0.0001f&&X.W<=1.0001f&&FMath::Abs(X.W-X.X-X.Z)<0.0001f;
    }
    const double RedDrift=FMath::Abs(After.X-Before.X)/Before.X;
    const double BlueDrift=FMath::Abs(After.Z-Before.Z)/Before.Z;
    TestTrue(TEXT("Sharp flow preserves red within 0.1%"),RedDrift<0.001);
    TestTrue(TEXT("Sharp wall flow preserves blue within 0.1%"),BlueDrift<0.001);
    TestTrue(TEXT("Sharp shared limiter preserves bounds and coverage"),bBounds);
    TestTrue(TEXT("Sharp flow still moves film"),Change>250);
    TestTrue(TEXT("Mixed coverage falls by at least 25% versus baseline"),SharpMix<LowMix*0.75);
    AddInfo(FString::Printf(TEXT("G2c: mixed coverage donor cell %.3f vs FCT %.3f (%.2f%% less); red drift %.6f%%; blue drift %.6f%%; movement %.3f"),LowMix,SharpMix,100*(1-SharpMix/LowMix),RedDrift*100,BlueDrift*100,Change));
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2c-Lab"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    TestTrue(TEXT("Donor reference image"),SavePreview(FPaths::Combine(Dir,TEXT("01-donor-cell.png")),Size,R.WallAfter));
    TestTrue(TEXT("Sharp FCT image"),SavePreview(FPaths::Combine(Dir,TEXT("02-sharp-fct.png")),Size,R.Sharp));
    return !HasAnyErrors();
}
#endif

#include "EbruFilmRuntime.h"
#include "EbruWallDrop.h"
#include "Engine/TextureRenderTarget2D.h"
#include "TextureResource.h"
#include "RenderTargetPool.h"


class FEbruWaveCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWaveCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWaveCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(FVector2f,ImpulseCenter)
        SHADER_PARAMETER(float,ImpulseRadius)
        SHADER_PARAMETER(float,Impulse)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float2>,InputWave)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float2>,OutputWave)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    { return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5); }
};
IMPLEMENT_GLOBAL_SHADER(FEbruWaveCS,"/EbruSurface/Private/EbruWave.usf","MainCS",SF_Compute);
static FRDGBufferRef WaveStep(FRDGBuilder& Graph,FRDGBufferRef Input,FIntPoint Size,FVector2f Center,float Radius,float Impulse)
{
    auto* Out=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector2f),Size.X*Size.Y),TEXT("EbruWaveNext"));
    auto* P=Graph.AllocParameters<FEbruWaveCS::FParameters>();
    P->GridSize=Size; P->ImpulseCenter=Center; P->ImpulseRadius=FMath::Max(1.0f,Radius); P->Impulse=Impulse;
    P->InputWave=Graph.CreateSRV(Input); P->OutputWave=Graph.CreateUAV(Out);
    TShaderMapRef<FEbruWaveCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
    FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWaveStep"),CS,P,FComputeShaderUtils::GetGroupCount(Size,8));
    return Out;
}

class FEbruFilmCompositeCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruFilmCompositeCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruFilmCompositeCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(int32,LinerMode)
        SHADER_PARAMETER(float,Backlight)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,Film)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float2>,Wave)
        SHADER_PARAMETER_RDG_TEXTURE_UAV(RWTexture2D<float4>,Surface)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P)
    { return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5); }
};
IMPLEMENT_GLOBAL_SHADER(FEbruFilmCompositeCS,"/EbruSurface/Private/EbruFilmComposite.usf","MainCS",SF_Compute);

class FEbruWaterLayerCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWaterLayerCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWaterLayerCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,Film)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float2>,Wave)
        SHADER_PARAMETER_RDG_TEXTURE_UAV(RWTexture2D<float4>,PigmentLayer)
        SHADER_PARAMETER_RDG_TEXTURE_UAV(RWTexture2D<float4>,WaveNormalLayer)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P){return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5);}
};
IMPLEMENT_GLOBAL_SHADER(FEbruWaterLayerCS,"/EbruSurface/Private/EbruWaterLayer.usf","MainCS",SF_Compute);
static void RenderWaterLayers(FRDGBuilder& Graph,FIntPoint Size,FRDGBufferRef Film,FRDGBufferRef Wave,FTextureRenderTargetResource* PigmentTarget,FTextureRenderTargetResource* NormalTarget)
{
    if(!PigmentTarget||!NormalTarget||!PigmentTarget->GetRenderTargetTexture().IsValid()||!NormalTarget->GetRenderTargetTexture().IsValid())return;
    auto* PigmentRT=Graph.RegisterExternalTexture(CreateRenderTarget(PigmentTarget->GetRenderTargetTexture(),TEXT("EbruPigmentTarget")));
    auto* NormalRT=Graph.RegisterExternalTexture(CreateRenderTarget(NormalTarget->GetRenderTargetTexture(),TEXT("EbruWaveNormalTarget")));
    auto Desc=FRDGTextureDesc::Create2D(Size,PF_FloatRGBA,FClearValueBinding::None,TexCreate_ShaderResource|TexCreate_UAV);
    auto* PImage=Graph.CreateTexture(Desc,TEXT("EbruPigmentLayer"));
    auto* NImage=Graph.CreateTexture(Desc,TEXT("EbruNormalLayer"));
    auto* P=Graph.AllocParameters<FEbruWaterLayerCS::FParameters>();
    P->GridSize=Size;P->Film=Graph.CreateSRV(Film);P->Wave=Graph.CreateSRV(Wave);P->PigmentLayer=Graph.CreateUAV(PImage);P->WaveNormalLayer=Graph.CreateUAV(NImage);
    TShaderMapRef<FEbruWaterLayerCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
    FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWaterLayers"),CS,P,FComputeShaderUtils::GetGroupCount(Size,8));
    AddCopyTexturePass(Graph,PImage,PigmentRT);AddCopyTexturePass(Graph,NImage,NormalRT);
}

struct FEbruFilmRenderState
{
    TRefCountPtr<FRDGPooledBuffer> Film;
    TRefCountPtr<FRDGPooledBuffer> Wave;
    FIntPoint Size=FIntPoint::ZeroValue;
};
FEbruFilmRuntime::FEbruFilmRuntime():State(MakeShared<FEbruFilmRenderState,ESPMode::ThreadSafe>()) {}
FEbruFilmRuntime::~FEbruFilmRuntime()=default;
void FEbruFilmRuntime::Submit(FTextureRenderTargetResource* Target,FIntPoint Size,bool bReset,
    FVector2f Center,float PreviousRadius,float Radius,FVector4f Pigment,bool bFlow,FVector2f ToolCenter,FVector2f ToolDirection,float ToolRadius,int32 ToolMode,int32 FlowSteps,int32 LinerMode,float Backlight,FTextureRenderTargetResource* PigmentTarget,FTextureRenderTargetResource* NormalTarget)
{
    if(!Target||Size.X<1||Size.Y<1) return;
    auto S=State;
    ENQUEUE_RENDER_COMMAND(EbruNativeSurface)([S,Target,Size,bReset,Center,PreviousRadius,Radius,Pigment,bFlow,ToolCenter,ToolDirection,ToolRadius,ToolMode,FlowSteps,LinerMode,Backlight,PigmentTarget,NormalTarget](FRHICommandListImmediate& Cmd)
    {
        using namespace EbruSurfaceLab;
        if(!Target->GetRenderTargetTexture().IsValid()) return;
        FRDGBuilder Graph(Cmd);
        FRDGBufferRef Film=nullptr;
        if(bReset||!S->Film.IsValid()||S->Size!=Size)
        {
            TArray<FVector4f> Empty;
            Empty.Init(FVector4f(0,0,0,0),Size.X*Size.Y);
            Film=CreateStructuredBuffer(Graph,TEXT("EbruRuntimeClear"),Empty);
        }
        else Film=Graph.RegisterExternalBuffer(S->Film);
        // Contained geometric drops remain the sharper method; near the boundary use the conservative pressure/coverage path.
        const float Edge=FMath::Min(FMath::Min(Center.X,Center.Y),FMath::Min(Size.X-1.0f-Center.X,Size.Y-1.0f-Center.Y));
        if(Radius>PreviousRadius && Radius>0.0f && Edge>=0.0f)
        {
            if(Edge<=Radius*2+3.0f) Film=EbruWallDrop::Apply(Graph,Film,Size,Center,Radius,Pigment,24);
            else Film=Drop(Graph,Film,Size,Center,Radius,Pigment,TEXT("EbruRuntimeDrop"),PreviousRadius);
        }
        FRDGBufferRef Wave=nullptr;
        if(bReset||!S->Wave.IsValid()||S->Size!=Size)
        {
            TArray<FVector2f> EmptyWave;
            EmptyWave.Init(FVector2f(0,0),Size.X*Size.Y);
            Wave=CreateStructuredBuffer(Graph,TEXT("EbruRuntimeWaveClear"),EmptyWave);
        }
        else Wave=Graph.RegisterExternalBuffer(S->Wave);
        const bool bKick=Radius>0 && PreviousRadius<=0 && Edge>=0.0f;
        Wave=WaveStep(Graph,Wave,Size,Center,FMath::Max(5.0f,Radius*0.15f),bKick?0.08f:0.0f);
        Wave=WaveStep(Graph,Wave,Size,Center,5.0f,0);
        if(bFlow) for(int32 i=0;i<FMath::Clamp(FlowSteps,1,6);++i) Film=SharpTransport(Graph,Film,Size,ToolCenter,ToolDirection,ToolRadius,ToolMode);
        auto* RT=Graph.RegisterExternalTexture(CreateRenderTarget(Target->GetRenderTargetTexture(),TEXT("EbruRuntimeTarget")));
        auto* Intermediate=Graph.CreateTexture(FRDGTextureDesc::Create2D(Size,PF_FloatRGBA,FClearValueBinding::None,TexCreate_ShaderResource|TexCreate_UAV),TEXT("EbruSurfaceComposite"));
        auto* P=Graph.AllocParameters<FEbruFilmCompositeCS::FParameters>();
        P->GridSize=Size; P->LinerMode=FMath::Clamp(LinerMode,0,4); P->Backlight=FMath::Clamp(Backlight,0.0f,1.0f); P->Film=Graph.CreateSRV(Film); P->Wave=Graph.CreateSRV(Wave); P->Surface=Graph.CreateUAV(Intermediate);
        TShaderMapRef<FEbruFilmCompositeCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruSurfaceComposite"),CS,P,FComputeShaderUtils::GetGroupCount(Size,8));
        AddCopyTexturePass(Graph,Intermediate,RT);
        RenderWaterLayers(Graph,Size,Film,Wave,PigmentTarget,NormalTarget);
        Graph.QueueBufferExtraction(Film,&S->Film);
        Graph.QueueBufferExtraction(Wave,&S->Wave);
        S->Size=Size;
        Graph.Execute();
    });
}
#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruNativeSurfaceTest,"EbruAtlas.Physics.GPU.NativeSurfaceRenderTarget",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruNativeSurfaceTest::RunTest(const FString& Parameters)
{
    const FIntPoint Size(1024,768);
    UTextureRenderTarget2D* RT=NewObject<UTextureRenderTarget2D>();
    RT->AddToRoot(); RT->InitCustomFormat(Size.X,Size.Y,PF_FloatRGBA,true); RT->UpdateResourceImmediate(true);
    auto* Res=RT->GameThread_GetRenderTargetResource();
    FEbruFilmRuntime Runtime;
    Runtime.Submit(Res,Size,true,FVector2f(415,370),0,90,FVector4f(0.65f,0.025f,0.02f,1),false);
    Runtime.Submit(Res,Size,false,FVector2f(450,390),0,35,FVector4f(0.015f,0.08f,0.63f,1),false);
    Runtime.Submit(Res,Size,false,FVector2f(450,390),35,50,FVector4f(0.015f,0.08f,0.63f,1),false);
    for(int32 i=0;i<20;i++) Runtime.Submit(Res,Size,false,FVector2f(0,0),0,0,FVector4f(0,0,0,0),true);
    FlushRenderingCommands();
    TArray<FLinearColor> Pixels;
    const bool bRead=Res->ReadLinearColorPixels(Pixels);
    const bool bCount=Pixels.Num()==Size.X*Size.Y;
    TestTrue(TEXT("Runtime 1024x768 GPU texture readback"),bRead&&bCount);
    if(bCount)
    {
        const auto Center=Pixels[390*Size.X+450], Ring=Pixels[370*Size.X+370], Clear=Pixels[40*Size.X+40];
        TestTrue(TEXT("Persistent runtime blue center"),Center.B>Center.R*2);
        TestTrue(TEXT("Prior red remains visible"),Ring.R>Ring.B*2);
        TestTrue(TEXT("Unpainted liner color"),Clear.R>Clear.G&&Clear.G>Clear.B);
        TArray<FColor> PngPixels; PngPixels.Reserve(Pixels.Num());
        for(auto& Color:Pixels) PngPixels.Add(Color.ToFColorSRGB());
        TArray64<uint8> Png;
        FImageUtils::PNGCompressImageArray(Size.X,Size.Y,TArrayView64<const FColor>(PngPixels.GetData(),PngPixels.Num()),Png);
        const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2d-Lab"));
        IFileManager::Get().MakeDirectory(*Dir,true);
        TestTrue(TEXT("Native render target PNG"),FFileHelper::SaveArrayToFile(Png,*FPaths::Combine(Dir,TEXT("native-optical-surface.png"))));
    }
    Runtime.Submit(Res,Size,true,FVector2f(0,0),0,0,FVector4f(0,0,0,0),false);
    FlushRenderingCommands();
    Pixels.Reset();
    const bool bReset=Res->ReadLinearColorPixels(Pixels)&&Pixels.Num()==Size.X*Size.Y;
    TestTrue(TEXT("Runtime reset restores liner"),bReset&&Pixels[390*Size.X+450].R>Pixels[390*Size.X+450].B);
    TArray<FLinearColor> Dark, Lit;
    Runtime.Submit(Res,Size,true,FVector2f(0,0),0,0,FVector4f(0,0,0,0),false,FVector2f(0,0),FVector2f(1,0),25,0,1,3,0);
    FlushRenderingCommands(); const bool bDark=Res->ReadLinearColorPixels(Dark)&&Dark.Num()==Size.X*Size.Y;
    Runtime.Submit(Res,Size,false,FVector2f(0,0),0,0,FVector4f(0,0,0,0),false,FVector2f(0,0),FVector2f(1,0),25,0,1,3,1);
    FlushRenderingCommands(); const bool bLit=Res->ReadLinearColorPixels(Lit)&&Lit.Num()==Size.X*Size.Y;
    TestTrue(TEXT("Liner and backlight change actual runtime GPU pixels"),bDark&&bLit&&Lit[350*Size.X+420].R>Dark[350*Size.X+420].R+0.05f);
    RT->RemoveFromRoot();
    return !HasAnyErrors();
}
#endif

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruWaveTest,"EbruAtlas.Physics.GPU.IndependentWavesAndLocalTool",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruWaveTest::RunTest(const FString& Parameters)
{
    using namespace EbruSurfaceLab;
    const FIntPoint Size(256,192); const int32 Count=Size.X*Size.Y;
    TArray<FVector2f> Early,Late; TArray<FVector4f> Before,After; bool bRead=false;
    ENQUEUE_RENDER_COMMAND(EbruWaveAndToolTest)([&](FRHICommandListImmediate& Cmd)
    {
        FRDGBuilder Graph(Cmd);
        TArray<FVector2f> ClearWave; ClearWave.Init(FVector2f(0,0),Count);
        TArray<FVector4f> ClearFilm; ClearFilm.Init(FVector4f(0,0,0,0),Count);
        auto* Wave=CreateStructuredBuffer(Graph,TEXT("WaveClear"),ClearWave);
        Wave=WaveStep(Graph,Wave,Size,FVector2f(128,96),7,0.08f);
        for(int32 i=0;i<23;++i) Wave=WaveStep(Graph,Wave,Size,FVector2f(0,0),1,0);
        FRHIGPUBufferReadback A(TEXT("WaveEarly")), B(TEXT("WaveLate")), C(TEXT("ToolBefore")), D(TEXT("ToolAfter"));
        AddEnqueueCopyPass(Graph,&A,Wave,Count*sizeof(FVector2f));
        for(int32 i=0;i<156;++i) Wave=WaveStep(Graph,Wave,Size,FVector2f(0,0),1,0);
        AddEnqueueCopyPass(Graph,&B,Wave,Count*sizeof(FVector2f));
        auto* Film=CreateStructuredBuffer(Graph,TEXT("ToolClear"),ClearFilm);
        Film=Drop(Graph,Film,Size,FVector2f(128,96),35,FVector4f(1,0,0,1),TEXT("ToolSeed"));
        Film=Drop(Graph,Film,Size,FVector2f(46,42),16,FVector4f(0,0,1,1),TEXT("DistantSeed"));
        AddEnqueueCopyPass(Graph,&C,Film,Count*sizeof(FVector4f));
        for(int32 i=0;i<160;++i) Film=SharpTransport(Graph,Film,Size,FVector2f(151,96),FVector2f(0,1),25,1);
        AddEnqueueCopyPass(Graph,&D,Film,Count*sizeof(FVector4f)); Graph.Execute(); Cmd.SubmitAndBlockUntilGPUIdle();
        auto ReadWave=[&](FRHIGPUBufferReadback& Q,TArray<FVector2f>& Out)
        {
            const uint32 Bytes=Count*sizeof(FVector2f);
            if(!Q.IsReady()) return false; const void* P=Q.Lock(Bytes); if(!P) return false;
            Out.SetNumUninitialized(Count); FMemory::Memcpy(Out.GetData(),P,Bytes); Q.Unlock(); return true;
        };
        bRead=ReadWave(A,Early)&&ReadWave(B,Late)&&ReadFilm(C,Before,Count)&&ReadFilm(D,After,Count);
    });
    FlushRenderingCommands();
    if(!TestTrue(TEXT("Independent wave and local tool GPU readbacks"),bRead)) return false;
    double MaxEarly=0,MaxLate=0,Outside=0,HeightSum=0,RedChange=0,BlueChange=0; bool bFinite=true;
    for(int32 i=0;i<Count;++i)
    {
        const auto E=Early[i],L=Late[i];
        const int32 X=i%Size.X,Y=i/Size.X;
        MaxEarly=FMath::Max(MaxEarly,double(FMath::Abs(E.X))); MaxLate=FMath::Max(MaxLate,double(FMath::Abs(L.X)));
        if(FVector2f(X-128,Y-96).Size()>16) Outside=FMath::Max(Outside,double(FMath::Abs(E.X)));
        HeightSum+=E.X; bFinite &= FMath::IsFinite(E.X)&&FMath::IsFinite(L.X)&&After[i].W>=-0.0001f&&After[i].W<=1.0001f;
        RedChange+=FMath::Abs(After[i].X-Before[i].X); BlueChange+=FMath::Abs(After[i].Z-Before[i].Z);
    }
    const auto S=Sum(Before),T=Sum(After);
    const double Drift=FMath::Abs(T.X-S.X)/S.X;
    TestTrue(TEXT("Waves finite and bounded"),bFinite&&MaxEarly>0.01&&MaxEarly<2.0&&MaxLate<MaxEarly);
    TestTrue(TEXT("Wave propagates beyond initial impulse"),Outside>0.001);
    TestTrue(TEXT("Wave nearly zero-mean"),FMath::Abs(HeightSum)<3.0);
    TestTrue(TEXT("Local tool moves red film with little disturbance to far blue"),RedChange>50&&BlueChange<RedChange*0.03);
    TestTrue(TEXT("Local tool conserves red area within 0.1%"),Drift<0.001);
    AddInfo(FString::Printf(TEXT("G2e: wave peak %.5f -> %.5f, outside %.5f, mean sum %.5f; local red change %.3f, distant blue %.3f, red drift %.6f%%"),MaxEarly,MaxLate,Outside,HeightSum,RedChange,BlueChange,100*Drift));
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2e-Lab"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    TestTrue(TEXT("Local tool before"),SavePreview(FPaths::Combine(Dir,TEXT("01-local-before.png")),Size,Before));
    TestTrue(TEXT("Local tool after"),SavePreview(FPaths::Combine(Dir,TEXT("02-local-after.png")),Size,After));
    return !HasAnyErrors();
}
#endif

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruRepeatedDropSharpTest,"EbruAtlas.Physics.GPU.RepeatedDropSharpness",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruRepeatedDropSharpTest::RunTest(const FString& Parameters)
{
    using namespace EbruSurfaceLab;
    const FIntPoint Size(512,384); const int32 Count=Size.X*Size.Y;
    TArray<FVector4f> Bilinear,Sharp; bool bRead=false;
    ENQUEUE_RENDER_COMMAND(EbruRepeatedDropFixture)([&](FRHICommandListImmediate& Cmd)
    {
        FRDGBuilder Graph(Cmd);
        TArray<FVector4f> Empty; Empty.Init(FVector4f(0,0,0,0),Count);
        auto* Start=CreateStructuredBuffer(Graph,TEXT("EbruRepeatClear"),Empty);
        auto* Low=Drop(Graph,Start,Size,FVector2f(215,190),70,FVector4f(1,0,0,1),TEXT("RepeatRedLow"),0,0);
        auto* High=Drop(Graph,Start,Size,FVector2f(215,190),70,FVector4f(1,0,0,1),TEXT("RepeatRedHigh"),0,1);
        for(int i=0;i<12;++i)
        {
            const float Angle=6.2831853f*float(i)/12.0f;
            const FVector2f Center(215+FMath::Cos(Angle)*65,190+FMath::Sin(Angle)*65);
            float Prev=0;
            for(int j=1;j<=4;++j)
            {
                const float Rad=19*FMath::Sqrt(float(j)/4.0f);
                Low=Drop(Graph,Low,Size,Center,Rad,FVector4f(0,0,1,1),TEXT("RepeatLow"),Prev,0);
                High=Drop(Graph,High,Size,Center,Rad,FVector4f(0,0,1,1),TEXT("RepeatSharp"),Prev,1);
                Prev=Rad;
            }
        }
        FRHIGPUBufferReadback A(TEXT("RepeatedBilinear")),B(TEXT("RepeatedSharp"));
        AddEnqueueCopyPass(Graph,&A,Low,Count*sizeof(FVector4f));
        AddEnqueueCopyPass(Graph,&B,High,Count*sizeof(FVector4f));
        Graph.Execute(); Cmd.SubmitAndBlockUntilGPUIdle();
        bRead=ReadFilm(A,Bilinear,Count)&&ReadFilm(B,Sharp,Count);
    });
    FlushRenderingCommands();
    if(!TestTrue(TEXT("Repeated-drop real GPU readback"),bRead)) return false;
    double LowMix=0,HighMix=0; bool bBounds=true;
    for(int i=0;i<Count;++i)
    {
        auto A=Bilinear[i], B=Sharp[i];
        LowMix+=A.W*(1-A.W)+FMath::Min(A.X,A.Z);
        HighMix+=B.W*(1-B.W)+FMath::Min(B.X,B.Z);
        bBounds &= FMath::IsFinite(B.W)&&B.W>=-0.0001f&&B.W<=1.0001f&&B.X>=-0.0001f&&B.Z>=-0.0001f&&FMath::Abs(B.X+B.Z-B.W)<0.0001f;
    }
    const auto L=Sum(Bilinear),H=Sum(Sharp); const double RedError=FMath::Abs(H.X-PI*70*70)/(PI*70*70);
    TestTrue(TEXT("Repeated pigment boundaries improve at least 10%"),HighMix<LowMix*0.90);
    TestTrue(TEXT("Monotone repeated film stays finite and bounded"),bBounds);
    TestTrue(TEXT("Old red area within 5% under repeated contained drops"),RedError<0.05);
    AddInfo(FString::Printf(TEXT("G2g: repeated-drop mixing proxy bilinear %.3f vs limited cubic %.3f (%.2f%% less); red area %.3f -> %.3f; reference drift %.4f%%"),LowMix,HighMix,100*(1-HighMix/LowMix),L.X,H.X,RedError*100));
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2g-Lab"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    TestTrue(TEXT("Bilinear preview"),SavePreview(FPaths::Combine(Dir,TEXT("01-bilinear.png")),Size,Bilinear));
    TestTrue(TEXT("Limited cubic preview"),SavePreview(FPaths::Combine(Dir,TEXT("02-limited-cubic.png")),Size,Sharp));
    return !HasAnyErrors();
}
#endif

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruWaterRawLayersTest,"EbruAtlas.Physics.GPU.RuntimeWallAndWaterLayers",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruWaterRawLayersTest::RunTest(const FString& Parameters)
{
    const FIntPoint Size(256,192);
    auto NewRT=[&](){auto* T=NewObject<UTextureRenderTarget2D>();T->AddToRoot();T->InitCustomFormat(Size.X,Size.Y,PF_FloatRGBA,true);T->UpdateResourceImmediate(true);return T;};
    auto* Composite=NewRT();auto* Pigment=NewRT();auto* Normal=NewRT();
    auto* C=Composite->GameThread_GetRenderTargetResource();auto* P=Pigment->GameThread_GetRenderTargetResource();auto* N=Normal->GameThread_GetRenderTargetResource();
    FEbruFilmRuntime Runtime;
    Runtime.Submit(C,Size,true,FVector2f(3,92),0,22,FVector4f(1,0,0,1),false,FVector2f(0,0),FVector2f(1,0),25,0,1,0,0,P,N);
    FlushRenderingCommands();
    TArray<FLinearColor> Before,After,Normals;
    const bool bFirst=P->ReadLinearColorPixels(Before)&&Before.Num()==Size.X*Size.Y;
    Runtime.Submit(C,Size,false,FVector2f(3,92),0,17,FVector4f(0,0,1,1),false,FVector2f(0,0),FVector2f(1,0),25,0,1,0,0,P,N);
    FlushRenderingCommands();
    const bool bSecond=P->ReadLinearColorPixels(After)&&After.Num()==Size.X*Size.Y;
    const bool bNormals=N->ReadLinearColorPixels(Normals)&&Normals.Num()==Size.X*Size.Y;
    TestTrue(TEXT("Actual raw GPU pigment and normal layer readbacks"),bFirst&&bSecond&&bNormals);
    if(bFirst&&bSecond&&bNormals)
    {
        double Old=0,Remain=0,Blue=0,NormalDelta=0; bool bValid=true;
        for(int i=0;i<Before.Num();++i)
        {
            const auto A=Before[i],B=After[i],V=Normals[i];
            Old+=A.R*A.A;Remain+=B.R*B.A;Blue+=B.B*B.A;
            NormalDelta+=FMath::Abs(V.R-.5f)+FMath::Abs(V.G-.5f);
            bValid&=FMath::IsFinite(B.A)&&B.A>=-0.0001f&&B.A<=1.001f;
        }
        const double Drift=FMath::Abs(Remain-Old)/FMath::Max(Old,1.0);
        TestTrue(TEXT("Raw film remains transparent outside artwork"),After[0].A<0.001);
        TestTrue(TEXT("Actual runtime wall pigment conserves red"),Old>50&&Drift<0.01);
        TestTrue(TEXT("Actual runtime wall deposit admits new blue"),Blue>10);
        TestTrue(TEXT("Wave normal layer really changes"),NormalDelta>0.05);
        TestTrue(TEXT("Raw coverage valid"),bValid);
        AddInfo(FString::Printf(TEXT("G3b raw runtime: red %.3f -> %.3f, drift %.5f%%; blue %.3f; normal delta %.3f"),Old,Remain,Drift*100,Blue,NormalDelta));
    }
    for(auto* X:{Composite,Pigment,Normal})X->RemoveFromRoot();
    return !HasAnyErrors();
}
#endif
