#include "EbruWallDrop.h"
#include "GlobalShader.h"
#include "ShaderParameterStruct.h"
#include "RenderGraphBuilder.h"
#include "RenderGraphUtils.h"
#include "RHIGPUReadback.h"
#include "RenderingThread.h"
#include "Misc/AutomationTest.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "ImageUtils.h"

class FEbruWallPressureCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWallPressureCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWallPressureCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,PressureSize)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float>,RHS)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float>,Pressure)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float>,NextPressure)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P){return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5);}
};
IMPLEMENT_GLOBAL_SHADER(FEbruWallPressureCS,"/EbruSurface/Private/EbruWallDrop.usf","PressureCS",SF_Compute);

class FEbruWallCapacityCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWallCapacityCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWallCapacityCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(FIntPoint,PressureSize)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float>,Pressure)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float2>,NextBudget)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P){return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5);}
};
IMPLEMENT_GLOBAL_SHADER(FEbruWallCapacityCS,"/EbruSurface/Private/EbruWallDrop.usf","CapacityCS",SF_Compute);

class FEbruWallTransferCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWallTransferCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWallTransferCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(FIntPoint,PressureSize)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float>,Pressure)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float2>,Budget)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>,OutputFilm)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P){return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5);}
};
IMPLEMENT_GLOBAL_SHADER(FEbruWallTransferCS,"/EbruSurface/Private/EbruWallDrop.usf","TransferCS",SF_Compute);

class FEbruWallDepositCS : public FGlobalShader
{
    DECLARE_GLOBAL_SHADER(FEbruWallDepositCS);
    SHADER_USE_PARAMETER_STRUCT(FEbruWallDepositCS,FGlobalShader);
    BEGIN_SHADER_PARAMETER_STRUCT(FParameters,)
        SHADER_PARAMETER(FIntPoint,GridSize)
        SHADER_PARAMETER(FVector2f,Center)
        SHADER_PARAMETER(float,Radius)
        SHADER_PARAMETER(FVector4f,Pigment)
        SHADER_PARAMETER_RDG_BUFFER_SRV(StructuredBuffer<float4>,InputFilm)
        SHADER_PARAMETER_RDG_BUFFER_UAV(RWStructuredBuffer<float4>,OutputFilm)
    END_SHADER_PARAMETER_STRUCT()
    static bool ShouldCompilePermutation(const FGlobalShaderPermutationParameters& P){return IsFeatureLevelSupported(P.Platform,ERHIFeatureLevel::SM5);}
};
IMPLEMENT_GLOBAL_SHADER(FEbruWallDepositCS,"/EbruSurface/Private/EbruWallDrop.usf","DepositCS",SF_Compute);

namespace EbruWallDrop
{
    struct FPressureField
    {
        FRDGBufferRef Value=nullptr;
        FIntPoint Size;
        TArray<float> RHSData;
    };
    static FPressureField Solve(FRDGBuilder& Graph,FIntPoint Size,FVector2f Center,float Radius)
    {
        FPressureField Field;
        Field.Size=FIntPoint(FMath::Clamp(Size.X/4,24,64),FMath::Clamp(Size.Y/4,18,48));
        const int32 Count=Field.Size.X*Field.Size.Y;
        Field.RHSData.SetNumUninitialized(Count);
        TArray<float> Sink,Zero; Sink.SetNumUninitialized(Count); Zero.Init(0,Count);
        const double Sigma=FMath::Max(double(Radius)*0.55,double(Size.X)/Field.Size.X*0.65);
        double SrcSum=0,SinkSum=0;
        for(int32 y=0;y<Field.Size.Y;++y)
            for(int32 x=0;x<Field.Size.X;++x)
            {
                int32 i=y*Field.Size.X+x;
                const double dx=(x+0.5)*Size.X/Field.Size.X-Center.X;
                const double dy=(y+0.5)*Size.Y/Field.Size.Y-Center.Y;
                const double q=(dx*dx+dy*dy)/(Sigma*Sigma);
                Field.RHSData[i]=float(FMath::Exp(-0.5*q));
                Sink[i]=float(FMath::Exp(-0.5*q/9.0));
                SrcSum+=Field.RHSData[i]; SinkSum+=Sink[i];
            }
        double Mean=0;
        for(int i=0;i<Count;++i){Field.RHSData[i]-=float(SrcSum/FMath::Max(SinkSum,1e-12))*Sink[i];Mean+=Field.RHSData[i];}
        for(float& Q:Field.RHSData) Q-=float(Mean/Count);
        auto* RHS=CreateStructuredBuffer(Graph,TEXT("EbruWallRHS"),Field.RHSData);
        Field.Value=CreateStructuredBuffer(Graph,TEXT("EbruWallPressureInitial"),Zero);
        auto Groups=FComputeShaderUtils::GetGroupCount(Field.Size,8);
        TShaderMapRef<FEbruWallPressureCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        for(int32 i=0;i<96;++i)
        {
            auto* Out=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(float),Count),TEXT("EbruWallPressureNext"));
            auto* P=Graph.AllocParameters<FEbruWallPressureCS::FParameters>();
            P->PressureSize=Field.Size; P->RHS=Graph.CreateSRV(RHS); P->Pressure=Graph.CreateSRV(Field.Value); P->NextPressure=Graph.CreateUAV(Out);
            FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWallPressure"),CS,P,Groups); Field.Value=Out;
        }
        return Field;
    }
    static FRDGBufferRef Transfer(FRDGBuilder& Graph,FRDGBufferRef Film,FIntPoint Size,const FPressureField& Field)
    {
        const int32 Count=Size.X*Size.Y;
        auto* Budget=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector2f),Count),TEXT("EbruWallCapacity"));
        auto* Out=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector4f),Count),TEXT("EbruWallTransfer"));
        auto* B=Graph.AllocParameters<FEbruWallCapacityCS::FParameters>();
        B->GridSize=Size; B->PressureSize=Field.Size; B->Pressure=Graph.CreateSRV(Field.Value); B->InputFilm=Graph.CreateSRV(Film); B->NextBudget=Graph.CreateUAV(Budget);
        auto Groups=FComputeShaderUtils::GetGroupCount(Size,8);
        TShaderMapRef<FEbruWallCapacityCS> BudgetCS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWallCapacity"),BudgetCS,B,Groups);
        auto* T=Graph.AllocParameters<FEbruWallTransferCS::FParameters>();
        T->GridSize=Size; T->PressureSize=Field.Size; T->Pressure=Graph.CreateSRV(Field.Value); T->InputFilm=Graph.CreateSRV(Film); T->Budget=Graph.CreateSRV(Budget); T->OutputFilm=Graph.CreateUAV(Out);
        TShaderMapRef<FEbruWallTransferCS> TransferCS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWallTransfer"),TransferCS,T,Groups);
        return Out;
    }
    static FRDGBufferRef Deposit(FRDGBuilder& Graph,FRDGBufferRef Film,FIntPoint Size,FVector2f Center,float Radius,FVector4f Pigment)
    {
        auto* Out=Graph.CreateBuffer(FRDGBufferDesc::CreateStructuredDesc(sizeof(FVector4f),Size.X*Size.Y),TEXT("EbruWallDeposit"));
        auto* P=Graph.AllocParameters<FEbruWallDepositCS::FParameters>();
        P->GridSize=Size; P->Center=Center; P->Radius=Radius; P->Pigment=Pigment; P->InputFilm=Graph.CreateSRV(Film); P->OutputFilm=Graph.CreateUAV(Out);
        TShaderMapRef<FEbruWallDepositCS> CS(GetGlobalShaderMap(GMaxRHIFeatureLevel));
        FComputeShaderUtils::AddPass(Graph,RDG_EVENT_NAME("EbruWallDeposit"),CS,P,FComputeShaderUtils::GetGroupCount(Size,8));
        return Out;
    }
    FRDGBufferRef Apply(FRDGBuilder& Graph,FRDGBufferRef Film,FIntPoint Size,FVector2f Center,float Radius,FVector4f Pigment,int32 TransferSteps)
    {
        const auto Field=Solve(Graph,Size,Center,Radius);
        for(int32 i=0;i<FMath::Clamp(TransferSteps,1,144);++i) Film=Transfer(Graph,Film,Size,Field);
        return Deposit(Graph,Film,Size,Center,Radius,Pigment);
    }

#if WITH_DEV_AUTOMATION_TESTS
    struct FFixture
    {
        FIntPoint PSize;
        TArray<FVector4f> Before,After;
        TArray<float> RHS,Pressure;
        bool bRead=false;
    };
    static bool Read(FRHIGPUBufferReadback& R,void* Out,uint32 Bytes)
    {
        if(!R.IsReady())return false; const void* P=R.Lock(Bytes);if(!P)return false;
        FMemory::Memcpy(Out,P,Bytes);R.Unlock();return true;
    }
    static void Run(FRHICommandListImmediate& Cmd,FIntPoint Size,FVector2f Center,FFixture& R)
    {
        int32 Count=Size.X*Size.Y;
        R.Before.Init(FVector4f(0,0,0,0),Count);
        for(int32 y=0;y<Size.Y;++y)
            for(int32 x=0;x<Size.X;++x)
            {
                // Fully covered source + vacant exterior; a clipped disk already touches the walls.
                float a=FMath::Clamp(23.5f-FVector2f(float(x)-Center.X,float(y)-Center.Y).Size(),0.0f,1.0f);
                R.Before[y*Size.X+x]=FVector4f(a,0,0,a);
            }
        FRDGBuilder Graph(Cmd);
        auto* Film=CreateStructuredBuffer(Graph,TEXT("EbruWallFixtureFilm"),R.Before);
        FPressureField Field=Solve(Graph,Size,Center,16);
        R.PSize=Field.Size; R.RHS=Field.RHSData;
        auto* After=Film;
        for(int i=0;i<100;++i) After=Transfer(Graph,After,Size,Field);
        After=Deposit(Graph,After,Size,Center,16,FVector4f(0,0,1,1));
        FRHIGPUBufferReadback A(TEXT("EbruWallPressureRead")),B(TEXT("EbruWallFilmRead"));
        AddEnqueueCopyPass(Graph,&A,Field.Value,R.RHS.Num()*sizeof(float)); AddEnqueueCopyPass(Graph,&B,After,Count*sizeof(FVector4f));
        Graph.Execute();Cmd.SubmitAndBlockUntilGPUIdle();
        R.Pressure.SetNumUninitialized(R.RHS.Num()); R.After.SetNumUninitialized(Count);
        R.bRead=Read(A,R.Pressure.GetData(),R.Pressure.Num()*sizeof(float))&&Read(B,R.After.GetData(),Count*sizeof(FVector4f));
    }
    static bool Preview(const FString& Path,FIntPoint Size,const TArray<FVector4f>& Film)
    {
        TArray<FColor> Pixels;Pixels.Reserve(Film.Num());
        for(const auto& V:Film) Pixels.Add((FLinearColor(0.7f,0.65f,0.53f)*(1-V.W)+FLinearColor(0.65f,0.03f,0.02f)*V.X+FLinearColor(0.02f,0.08f,0.6f)*V.Z).ToFColorSRGB());
        TArray64<uint8> Png;FImageUtils::PNGCompressImageArray(Size.X,Size.Y,TArrayView64<const FColor>(Pixels.GetData(),Pixels.Num()),Png);
        return FFileHelper::SaveArrayToFile(Png,*Path);
    }
#endif
}
#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruWallPressureTest,"EbruAtlas.Physics.GPU.ClosedWallPressureDrop",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruWallPressureTest::RunTest(const FString& Parameters)
{
    using namespace EbruWallDrop;
    const FIntPoint Size(256,192);
    const FVector2f Centers[]={FVector2f(3,92),FVector2f(5,5)};
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G3a-Lab"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    for(int32 k=0;k<2;++k)
    {
        FFixture R;
        ENQUEUE_RENDER_COMMAND(EbruWallPressureFixture)([&R,Size,Center=Centers[k]](FRHICommandListImmediate& Cmd){Run(Cmd,Size,Center,R);});
        FlushRenderingCommands();
        if(!TestTrue(TEXT("Pressure and film GPU readbacks"),R.bRead))return false;
        double Src=0,Err=0,Old=0,Remain=0,New=0,DirectVacancy=0,Change=0;
        bool bFinite=true;
        for(int y=0;y<R.PSize.Y;++y)
            for(int x=0;x<R.PSize.X;++x)
            {
                int i=y*R.PSize.X+x; float v=R.Pressure[i],lap=0;
                if(x>0)lap+=R.Pressure[i-1]-v;
                if(x<R.PSize.X-1)lap+=R.Pressure[i+1]-v;
                if(y>0)lap+=R.Pressure[i-R.PSize.X]-v;
                if(y<R.PSize.Y-1)lap+=R.Pressure[i+R.PSize.X]-v;
                Src+=FMath::Square(double(R.RHS[i]));Err+=FMath::Square(double(lap+R.RHS[i]));
                bFinite &= FMath::IsFinite(v);
            }
        for(int i=0;i<R.After.Num();++i)
        {
            const auto A=R.Before[i],B=R.After[i];Old+=A.X;Remain+=B.X;New+=B.Z;
            const float mask=FMath::Clamp(16.5f-(FVector2f(float(i%Size.X),float(i/Size.X))-Centers[k]).Size(),0.0f,1.0f);
            DirectVacancy+=mask*(1-A.W);Change+=FMath::Abs(B.X-A.X);
            bFinite &= FMath::IsFinite(B.W)&&B.W>=-0.0001f&&B.W<=1.0001f&&B.X>=-0.0001f&&B.Z>=-0.0001f&&FMath::Abs(B.W-B.X-B.Z)<0.0001f;
        }
        const double Ratio=FMath::Sqrt(Err/FMath::Max(Src,1e-20));
        const double Drift=FMath::Abs(Remain-Old)/Old;
        TestTrue(TEXT("Pressure residual reduced compared to zero pressure"),Ratio<0.75);
        TestTrue(TEXT("Old red remains conserved"),Drift<0.001);
        TestTrue(TEXT("Pigment film is bounded and finite"),bFinite);
        TestTrue(TEXT("Pressure-created space admits new pigment beyond initial vacancy"),New>DirectVacancy+10);
        TestTrue(TEXT("Old pigment really moved"),Change>20);
        AddInfo(FString::Printf(TEXT("G3a %s: pressure residual ratio %.5f, red area %.3f -> %.3f, drift %.6f%%, new blue %.3f (initial free %.3f), red displacement %.3f"),k==0?TEXT("edge"):TEXT("corner"),Ratio,Old,Remain,100*Drift,New,DirectVacancy,Change));
        TestTrue(TEXT("Before PNG"),Preview(FPaths::Combine(Dir,FString::Printf(TEXT("%d-before.png"),k)),Size,R.Before));
        TestTrue(TEXT("After PNG"),Preview(FPaths::Combine(Dir,FString::Printf(TEXT("%d-after.png"),k)),Size,R.After));
    }
    return !HasAnyErrors();
}
#endif
