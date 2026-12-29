#include "EbruWorkshopGameMode.h"
#include "EbruFilmRuntime.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/RectLightComponent.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/DirectionalLight.h"
#include "Engine/PointLight.h"
#include "Engine/RectLight.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "Materials/Material.h"
#include "MaterialShared.h"
#include "MaterialShaderPrecompileMode.h"
#include "AssetCompilingManager.h"
#include "RHI.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "UnrealClient.h"
#include "RenderingThread.h"
#include "ImageUtils.h"
#include "Misc/FileHelper.h"
#include "Math/RotationMatrix.h"

namespace
{
    const FIntPoint FilmSize(1024,768);
    const float WaterZ=81.0f;
    const FVector4f Palette[]={
        FVector4f(0.60f,0.022f,0.015f,1),FVector4f(0.012f,0.055f,0.58f,1),
        FVector4f(0.015f,0.30f,0.12f,1),FVector4f(0.80f,0.49f,0.025f,1),
        FVector4f(0.045f,0.025f,0.015f,1),FVector4f(0.50f,0.018f,0.27f,1),
        FVector4f(0.025f,0.37f,0.43f,1),FVector4f(0.88f,0.82f,0.62f,1)
    };
    static bool WorldToFilm(FVector P,FVector2f& Texel)
    {
        if(FMath::Abs(P.X)>40||FMath::Abs(P.Y)>30)return false;
        // Verified against actual BasicShapes Plane textures: increasing texture Y corresponds to increasing world Y.
        Texel=FVector2f((P.X+40)/80*FilmSize.X,(P.Y+30)/60*FilmSize.Y);
        Texel.X=FMath::Clamp(Texel.X,0.0f,float(FilmSize.X-1));Texel.Y=FMath::Clamp(Texel.Y,0.0f,float(FilmSize.Y-1));
        return true;
    }

    static AStaticMeshActor* Shape(UWorld* W,UStaticMesh* Mesh,UMaterialInterface* Material,FVector P,FVector S,FLinearColor Tint,float Roughness,float Metallic=0,FRotator R=FRotator::ZeroRotator)
    {
        if(!W||!Mesh||!Material)return nullptr;
        AStaticMeshActor* A=W->SpawnActor<AStaticMeshActor>(P,R);
        if(!A)return nullptr;
        auto* C=A->GetStaticMeshComponent();
        C->SetMobility(EComponentMobility::Movable);C->SetStaticMesh(Mesh);C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        A->SetActorScale3D(S/100);
        if(auto* M=C->CreateDynamicMaterialInstance(0,Material))
        { M->SetVectorParameterValue(TEXT("Tint"),Tint);M->SetScalarParameterValue(TEXT("Roughness"),Roughness);M->SetScalarParameterValue(TEXT("Metallic"),Metallic); }
        return A;
    }
}
AEbruWorkshopGameMode::AEbruWorkshopGameMode()
{
    DefaultPawnClass=nullptr;HUDClass=AEbruWorkshopHUD::StaticClass();PlayerControllerClass=APlayerController::StaticClass();
}
void AEbruWorkshopHUD::BeginPlay()
{
    Super::BeginPlay();
    bSmoke=FParse::Param(FCommandLine::Get(),TEXT("EbruWorkshopSmoke"));
    Composite=NewObject<UTextureRenderTarget2D>(this);Composite->InitCustomFormat(FilmSize.X,FilmSize.Y,PF_FloatRGBA,true);Composite->UpdateResourceImmediate(true);
    FilmLayer=NewObject<UTextureRenderTarget2D>(this);FilmLayer->InitCustomFormat(FilmSize.X,FilmSize.Y,PF_FloatRGBA,true);FilmLayer->UpdateResourceImmediate(true);
    WaveLayer=NewObject<UTextureRenderTarget2D>(this);WaveLayer->InitCustomFormat(FilmSize.X,FilmSize.Y,PF_FloatRGBA,true);WaveLayer->UpdateResourceImmediate(true);
    Film=MakeShared<FEbruFilmRuntime>();
    BuildScene();
    if(PlayerOwner)
    {
        PlayerOwner->bShowMouseCursor=true; FInputModeGameAndUI Mode;Mode.SetHideCursorDuringCapture(false);PlayerOwner->SetInputMode(Mode);
    }
    Film->Submit(Composite->GameThread_GetRenderTargetResource(),FilmSize,true,FVector2f(0,0),0,0,DropColor,false,FVector2f(0,0),FVector2f(1,0),25,0,1,0,0,FilmLayer->GameThread_GetRenderTargetResource(),WaveLayer->GameThread_GetRenderTargetResource());
}
void AEbruWorkshopHUD::BuildScene()
{
    UWorld* W=GetWorld();
    auto* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
    auto* Cylinder=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    auto* Plane=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Plane.Plane"));
    auto* Wood=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Ebru/Materials/PhotoWood/M_EbruPhotoTable.M_EbruPhotoTable"));
    auto* Trim=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Ebru/Materials/PhotoWood/M_EbruPhotoDark.M_EbruPhotoDark"));
    auto* Solid=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Ebru/Materials/M_EbruSolid.M_EbruSolid"));
    auto* Water=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Ebru/Materials/M_EbruSingleLayerWater.M_EbruSingleLayerWater"));
    if(!W||!Cube||!Plane||!Cylinder||!Wood||!Trim||!Solid||!Water)
    {
        UE_LOG(LogTemp,Error,TEXT("Ebru 3D workshop missing actual mesh/material assets"));
        if(bSmoke)FPlatformMisc::RequestExitWithStatus(false,1);
        return;
    }
#if WITH_EDITOR
    // Never silently show the engine checkerboard in the 3D quality lab. Cache the actual
    // project's material shader maps before drawing; first launch may take time.
    for(auto* Interface:{Water,Wood,Trim,Solid})
    {
        auto* Mat=Interface->GetMaterial();
        if(!Mat)continue;
        auto* Res=Mat->GetMaterialResource(GMaxRHIShaderPlatform);
        if(!Res||!Res->GetGameThreadShaderMap()||!Res->IsGameThreadShaderMapComplete())
        {
            Mat->CacheShaders(EMaterialShaderPrecompileMode::Synchronous);
            FAssetCompilingManager::Get().FinishAllCompilation();
        }
        Res=Mat->GetMaterialResource(GMaxRHIShaderPlatform);
        const bool Ready=Res&&Res->GetGameThreadShaderMap()&&Res->IsGameThreadShaderMapComplete();
        UE_LOG(LogTemp,Display,TEXT("Ebru actual 3D shader %s %s"),*Mat->GetName(),Ready?TEXT("READY"):TEXT("MISSING"));
        if(!Ready)
        {
            if(Res)for(const auto& Err:Res->GetCompileErrors())UE_LOG(LogTemp,Error,TEXT("Ebru material compile: %s"),*Err);
            if(bSmoke)FPlatformMisc::RequestExitWithStatus(false,4);
            return;
        }
    }
#endif

    FLinearColor table(0.19f,0.083f,0.034f),dark(0.075f,0.026f,0.009f),liner(0.46f,0.26f,0.113f),brass(0.28f,0.15f,0.055f),floor(0.13f,0.082f,0.044f);
    Shape(W,Cube,Wood,FVector(0,0,-2),FVector(400,400,4),floor,0.75f);
    // A warm plaster wall and timber wainscot remove the void behind the workbench.
    Shape(W,Cube,Solid,FVector(0,145,105),FVector(360,8,210),FLinearColor(0.31f,0.24f,0.16f),0.78f);
    Shape(W,Cube,Trim,FVector(0,140.4f,29),FVector(360,1.2f,58),dark,0.58f);
    Shape(W,Cube,Wood,FVector(0,139.7f,58),FVector(360,1.4f,3),table,0.43f);
    for(int32 i=-4;i<=4;++i)Shape(W,Cube,Wood,FVector(i*38.0f,139.2f,29),FVector(2,2,58),table,0.48f);

    Shape(W,Cube,Wood,FVector(0,0,74),FVector(134,100,4),table,0.43f);
    for(float X:{-59.0f,59.0f})for(float Y:{-42.0f,42.0f})Shape(W,Cube,Trim,FVector(X,Y,36),FVector(8,8,72),dark,0.5f);
    Shape(W,Cube,Trim,FVector(0,0,77.4f),FVector(88,68,2.8f),dark,0.48f);
    auto* Liner=Shape(W,Cube,Wood,FVector(0,0,79),FVector(80,60,0.3f),liner,0.53f);
    WoodMaterial=Wood;SolidMaterial=Solid;if(Liner){LinerMesh=Liner->GetStaticMeshComponent();SetLiner();}
    for(float X:{-41.5f,41.5f})
    {
        Shape(W,Cube,Trim,FVector(X,0,80.5f),FVector(3,66,4),dark,0.36f);
        Shape(W,Cube,Solid,FVector(X,0,82.55f),FVector(3.1f,66.1f,0.16f),brass,0.26f,0.85f);
    }
    for(float Y:{-31.5f,31.5f})
    {
        Shape(W,Cube,Trim,FVector(0,Y,80.5f),FVector(80,3,4),dark,0.36f);
        Shape(W,Cube,Solid,FVector(0,Y,82.55f),FVector(80.1f,3.1f,0.16f),brass,0.26f,0.85f);
    }
    auto* Surface=Shape(W,Plane,Water,FVector(0,0,WaterZ),FVector(80,60,100),FLinearColor::White,0.1f);
    if(!Surface){if(bSmoke)FPlatformMisc::RequestExitWithStatus(false,2);return;}
    Surface->GetStaticMeshComponent()->SetCastShadow(false);
    auto* MID=Cast<UMaterialInstanceDynamic>(Surface->GetStaticMeshComponent()->GetMaterial(0));
    if(!MID){if(bSmoke)FPlatformMisc::RequestExitWithStatus(false,3);return;}
    MID->SetTextureParameterValue(TEXT("FilmLayer"),FilmLayer);
    MID->SetTextureParameterValue(TEXT("WaveNormal"),WaveLayer);
    for(int32 i=0;i<8;++i)
    {
        const float X=-34+9.7f*i;const float Y=40;
        Shape(W,Cylinder,Solid,FVector(X,Y,78.2f),FVector(6.3f,6.3f,4.4f),FLinearColor(0.31f,0.17f,0.08f),0.38f,0.12f);
        Shape(W,Cylinder,Solid,FVector(X,Y,80.45f),FVector(5.4f,5.4f,0.1f),FLinearColor(Palette[i].X,Palette[i].Y,Palette[i].Z),0.24f);
    }
    // Three instrument meshes sit on the actual table. The cylinder's local Z axis is aligned to the tool shaft.
    const FRotator Shaft=FRotationMatrix::MakeFromZ(FVector(0,1,0)).Rotator();
    Shape(W,Cylinder,Wood,FVector(49,-7,76.6f),FVector(0.95f,0.95f,13),liner,0.45f,0,Shaft);
    Shape(W,Cylinder,Solid,FVector(49,1,76.6f),FVector(0.32f,0.32f,3),brass,0.24f,0.9f,Shaft);
    Shape(W,Cylinder,Wood,FVector(54,-8,76.7f),FVector(1.15f,1.15f,14),liner,0.42f,0,Shaft);
    Shape(W,Cylinder,Solid,FVector(54,0,76.7f),FVector(1.2f,1.2f,2),brass,0.27f,0.75f,Shaft);
    Shape(W,Cylinder,Solid,FVector(54,2.3f,76.7f),FVector(1.45f,1.45f,2.6f),FLinearColor(0.048f,0.028f,0.015f),0.92f,0,Shaft);
    Shape(W,Cube,Wood,FVector(59,4,76.7f),FVector(10,1.2f,1.3f),liner,0.43f);
    for(int32 i=-2;i<=2;++i)Shape(W,Cylinder,Solid,FVector(59+i*1.8f,6.3f,76.7f),FVector(0.22f,0.22f,4),brass,0.24f,0.8f,Shaft);
    auto* Sun=W->SpawnActor<ADirectionalLight>(FVector(0,0,250),FRotator(-58,-32,0));
    if(Sun){Sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);Sun->GetLightComponent()->SetIntensity(6.0f);Sun->GetLightComponent()->SetLightColor(FLinearColor(1.0f,0.91f,0.77f));}
    auto* Area=W->SpawnActor<ARectLight>(FVector(-45,-36,175),FRotator(-75,35,0));
    if(Area){auto* C=Cast<URectLightComponent>(Area->GetLightComponent());if(C){C->SetMobility(EComponentMobility::Movable);C->SetIntensity(1200);C->SetSourceWidth(60);C->SetSourceHeight(40);C->SetLightColor(FLinearColor(1.0f,0.94f,0.85f));C->SetAttenuationRadius(450);}}
    FillLight=W->SpawnActor<APointLight>(FVector(50,40,130),FRotator::ZeroRotator);
    if(FillLight){auto* C=Cast<UPointLightComponent>(FillLight->GetLightComponent());if(C){C->SetMobility(EComponentMobility::Movable);C->SetIntensity(400);C->SetAttenuationRadius(350);C->SetLightColor(FLinearColor(0.82f,0.91f,1.0f));}}
    Camera=W->SpawnActor<ACameraActor>();SetCamera();
    if(PlayerOwner&&Camera)PlayerOwner->SetViewTarget(Camera);
    bReady=true;
    UE_LOG(LogTemp,Display,TEXT("Ebru 3D workshop actual Single Layer Water material bound to two GPU render targets; real mesh liner and tray"));
}
void AEbruWorkshopHUD::SetCamera()
{
    if(!Camera)return;
    auto* C=Camera->GetCameraComponent();
    if(bTop)
    {
        Camera->SetActorLocationAndRotation(FVector(0,0,215),FRotator(-90,90,0));
        C->SetProjectionMode(ECameraProjectionMode::Orthographic);C->SetOrthoWidth(112/Zoom);
    }
    else
    {
        FVector Pos=FVector(0,0,80)+FVector(0,-120,97)/Zoom;
        Camera->SetActorLocationAndRotation(Pos,(FVector(0,0,80)-Pos).Rotation());
        C->SetProjectionMode(ECameraProjectionMode::Perspective);C->SetFieldOfView(55);
    }
    C->bConstrainAspectRatio=false;C->PostProcessBlendWeight=1.0f;C->PostProcessSettings.bOverride_AutoExposureBias=true;C->PostProcessSettings.AutoExposureBias=0.3f;
}
void AEbruWorkshopHUD::SetLiner()
{
    if(!LinerMesh||!WoodMaterial||!SolidMaterial)return;
    const int32 Mode=bBright?4:LinerMode;
    auto* M=LinerMesh->CreateDynamicMaterialInstance(0,Mode==0?WoodMaterial.Get():SolidMaterial.Get());
    if(!M)return;
    const FLinearColor Tints[]={FLinearColor(0.46f,0.26f,0.113f),FLinearColor(0.50f,0.20f,0.075f),FLinearColor(0.73f,0.67f,0.51f),FLinearColor(0.04f,0.055f,0.06f),FLinearColor(0.61f,0.70f,0.69f)};
    M->SetVectorParameterValue(TEXT("Tint"),Tints[Mode]);
    M->SetScalarParameterValue(TEXT("Roughness"),Mode==1?0.34f:0.48f);
    M->SetScalarParameterValue(TEXT("Metallic"),Mode==1?0.8f:0.0f);
    M->SetScalarParameterValue(TEXT("Glow"),bBright?0.65f:0.0f);
}
bool AEbruWorkshopHUD::RayAtZ(float Z,FVector& Point) const
{
    if(!PlayerOwner)return false;float MX=0,MY=0;if(!PlayerOwner->GetMousePosition(MX,MY))return false;
    FVector Origin,Dir;if(!PlayerOwner->DeprojectScreenPositionToWorld(MX,MY,Origin,Dir)||FMath::Abs(Dir.Z)<1e-5)return false;
    const double T=(Z-Origin.Z)/Dir.Z;if(T<0)return false; Point=Origin+Dir*T;return true;
}
bool AEbruWorkshopHUD::HitTray(FVector2f& Texel) const
{
    FVector P;if(!RayAtZ(WaterZ,P))return false;return WorldToFilm(P,Texel);
}
void AEbruWorkshopHUD::ExportPaper(bool bTest)
{
    if(!FilmLayer)return;FlushRenderingCommands();
    TArray<FLinearColor> Raw;
    if(!FilmLayer->GameThread_GetRenderTargetResource()->ReadLinearColorPixels(Raw)||Raw.Num()!=FilmSize.X*FilmSize.Y){UE_LOG(LogTemp,Error,TEXT("Ebru 3D export failed"));return;}
    TArray<FColor> Pixels;Pixels.Reserve(Raw.Num());
    const FLinearColor Paper(0.92f,0.86f,0.72f);
    for(const auto& V:Raw)
    {
        const float A=FMath::Clamp(V.A,0.0f,1.0f);
        FLinearColor Color=Paper*(1-A)+FLinearColor(V.R,V.G,V.B)*A;Color.A=1;Pixels.Add(Color.ToFColorSRGB());
    }
    TArray64<uint8> Png;FImageUtils::PNGCompressImageArray(FilmSize.X,FilmSize.Y,TArrayView64<const FColor>(Pixels.GetData(),Pixels.Num()),Png);
    const FString Folder=FPaths::Combine(FPaths::ProjectSavedDir(),bTest?TEXT("Automation/G3d-Lab"):TEXT("Artworks"));
    IFileManager::Get().MakeDirectory(*Folder,true);
    const FString Name=bTest?TEXT("workshop-paper.png"):FString::Printf(TEXT("Ebru3D-%s.png"),*FDateTime::Now().ToString(TEXT("%Y%m%d-%H%M%S")));
    const bool OK=Png.Num()>0&&FFileHelper::SaveArrayToFile(Png,*FPaths::Combine(Folder,Name));
    UE_LOG(LogTemp,Display,TEXT("Ebru 3D paper export %s %s"),*Name,OK?TEXT("OK"):TEXT("FAILED"));
    if(bTest&&!OK)FPlatformMisc::RequestExitWithStatus(false,7);
}
void AEbruWorkshopHUD::BeginDrop(FVector2f Center)
{
    DropCenter=Center;DropColor=Palette[Selected];TargetRadius=Radius;Previous=0;Step=1;WaveFrames=100;
}
void AEbruWorkshopHUD::Submit(bool bReset,bool bLocal,FVector2f ToolCenter,FVector2f Direction,int32 Mode,int32 Steps)
{
    float Rad=Step>0?TargetRadius*FMath::Sqrt(float(Step)/4):0;
    Film->Submit(Composite->GameThread_GetRenderTargetResource(),FilmSize,bReset,DropCenter,Step>0?Previous:0,Rad,DropColor,bFlow||bLocal,ToolCenter,Direction,Radius*0.65f,Mode,Steps,0,0,FilmLayer->GameThread_GetRenderTargetResource(),WaveLayer->GameThread_GetRenderTargetResource());
    if(Step>0){Previous=Rad;Step=Step>=4?0:Step+1;}
}
void AEbruWorkshopHUD::DrawHUD()
{
    Super::DrawHUD();
    if(!Canvas||!bReady||!Film||!PlayerOwner)return;
    ++Frame;
    const double Now=FPlatformTime::Seconds();
    if(bSmoke&&Frame>12&&LastFrameTime>0)FrameTimes.Add((Now-LastFrameTime)*1000);
    LastFrameTime=Now;
    const float W=Canvas->SizeX,H=Canvas->SizeY;
    DrawText(TEXT("EBRU ATLASI   /   3D SU ATOLYESI"),FLinearColor(0.95f,0.83f,0.58f),24,18,GEngine->GetMediumFont(),1,false);
    DrawText(TEXT("Sol: boya/kap sec | Sag: alet | Z/X/C | V kamera | Ctrl+tekerlek zoom | T taban | L alt isik | A ornek | P PNG | R"),FLinearColor::White,24,H-28,GEngine->GetSmallFont(),1,false);
    const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six,EKeys::Seven,EKeys::Eight};
    float MX=0,MY=0;const bool bMouse=PlayerOwner->GetMousePosition(MX,MY);
    bool bPalette=false;
    for(int i=0;i<8;++i)
    {
        const float X=24+i*35;
        if(i==Selected)DrawRect(FLinearColor(1,.8f,.4f),X-2,44-2,29,26);
        DrawRect(FLinearColor(Palette[i].X,Palette[i].Y,Palette[i].Z),X,44,25,22);
        if(PlayerOwner->WasInputKeyJustPressed(Keys[i])||(bMouse&&PlayerOwner->WasInputKeyJustPressed(EKeys::LeftMouseButton)&&MX>=X&&MX<X+25&&MY>=44&&MY<66)){Selected=i;bPalette=true;}
    }
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::V)){bTop=!bTop;SetCamera();}
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::SpaceBar))bFlow=!bFlow;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::Z))SelectedTool=1;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::X))SelectedTool=3;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::C))SelectedTool=2;
    const bool bZoom=PlayerOwner->IsInputKeyDown(EKeys::LeftControl)||PlayerOwner->IsInputKeyDown(EKeys::RightControl);
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::MouseScrollUp)){if(bZoom){Zoom=FMath::Min(1.8f,Zoom+0.12f);SetCamera();}else Radius=FMath::Min(120.0f,Radius+8);}
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::MouseScrollDown)){if(bZoom){Zoom=FMath::Max(0.65f,Zoom-0.12f);SetCamera();}else Radius=FMath::Max(12.0f,Radius-8);}
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::L)){bBright=!bBright;SetLiner();}
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::T)){LinerMode=(LinerMode+1)%5;bBright=false;SetLiner();}
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::P))ExportPaper(false);
    bool bReset=PlayerOwner->WasInputKeyJustPressed(EKeys::R);if(bReset){Step=0;WaveFrames=0;}
    FVector2f Hit(0,0),Dir(1,0);bool bHit=HitTray(Hit);
    if(Step==0&&!bPalette&&PlayerOwner->WasInputKeyJustPressed(EKeys::LeftMouseButton))
    {
        FVector Pot;
        if(RayAtZ(80.5f,Pot)&&FMath::Abs(Pot.Y-40)<3.3f)
        {
            int32 Index=FMath::RoundToInt((Pot.X+34)/9.7f);
            if(Index>=0&&Index<8&&FMath::Abs(Pot.X-(-34+9.7f*Index))<3.2f){Selected=Index;bPalette=true;}
        }
        if(!bPalette&&bHit)BeginDrop(Hit);
        else if(!bPalette&&RayAtZ(76.7f,Pot)&&Pot.X>45&&Pot.X<64&&Pot.Y>-17&&Pot.Y<12)
        {SelectedTool=Pot.X>57?3:(Pot.X>52?2:1);}
    }
    const bool bTool=bHit&&PlayerOwner->IsInputKeyDown(EKeys::RightMouseButton);
    int32 Mode=0,Steps=1;
    if(bTool)
    {
        const auto Delta=bLastTool?Hit-LastTool:FVector2f(0,0);
        if(Delta.Size()>0.5f){Dir=Delta.GetSafeNormal();Mode=SelectedTool;Steps=FMath::Clamp(FMath::CeilToInt(Delta.Size()*0.4f),1,6);}
        if(PlayerOwner->IsInputKeyDown(EKeys::LeftShift)){Mode=2;Steps=3;}
        LastTool=Hit;
    }
    bLastTool=bTool;
    // Same deterministic artist-workflow sample in normal A-key play and automated smoke.
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::A)&&Step==0){AutoIndex=1;AutoComb=0;}
    if(bReset){AutoIndex=0;AutoComb=0;}
    if(bSmoke&&Frame==12){AutoIndex=1;AutoComb=0;}
    if(AutoIndex>0&&Step==0)
    {
        struct FD{float X,Y,R;int C;};
        static const FD Items[]={
            {190,178,91,0},{410,158,102,1},{638,178,98,2},{810,209,88,3},
            {175,360,93,4},{380,338,87,2},{605,370,97,0},{809,399,96,1},
            {220,589,94,3},{430,570,97,0},{643,587,92,6},{804,566,83,4},
            {220,190,56,3},{427,169,54,6},{620,196,52,5},{817,230,49,0},
            {175,372,50,7},{396,352,57,1},{610,390,56,3},{803,414,50,5},
            {235,600,58,2},{419,580,52,1},{652,597,48,3},{810,574,49,6},
            {310,267,61,6},{534,264,67,4},{713,308,56,7},{294,492,63,0},
            {528,489,62,2},{714,511,55,6},{510,208,25,3},{8,360,26,2}
        };
        const int32 I=AutoIndex-1;
        if(I<UE_ARRAY_COUNT(Items)){const auto D=Items[I];Selected=D.C;Radius=D.R;BeginDrop(FVector2f(D.X,D.Y));++AutoIndex;}
        else{AutoIndex=0;AutoComb=1;Radius=88;}
    }
    if(AutoComb>0&&Step==0)
    {
        Mode=3;Steps=6;
        if(AutoComb<=48){Hit=FVector2f(170+AutoComb*14.0f,355);Dir=FVector2f(1,0);}
        else {Hit=FVector2f(530,140+(AutoComb-48)*10.5f);Dir=FVector2f(0,1);}
        AutoComb=AutoComb>=96?0:AutoComb+1;
    }

    if(bSmoke)
    {
        if(Frame==260||Frame==288||Frame==330)
        {
            const FString Folder=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G3d-Lab"));IFileManager::Get().MakeDirectory(*Folder,true);
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(Folder,Frame==260?TEXT("workshop-top.png"):(Frame==288?TEXT("workshop-angle.png"):TEXT("workshop-backlit.png"))),false,false);
            UE_LOG(LogTemp,Display,TEXT("Ebru 3D workshop screenshot %d"),Frame);
        }
        if(Frame==270){bTop=false;SetCamera();}
        if(Frame==302)ExportPaper(true);
        if(Frame==310){bBright=true;SetLiner();}
                if(Frame==349)
        {
            if(FrameTimes.Num()>0)
            {
                double Sum=0;for(double V:FrameTimes)Sum+=V;FrameTimes.Sort();
                UE_LOG(LogTemp,Display,TEXT("G3d real 3D offscreen frame timing: n=%d mean=%.2fms p50=%.2fms p95=%.2fms (~%.1f FPS)"),FrameTimes.Num(),Sum/FrameTimes.Num(),FrameTimes[FrameTimes.Num()/2],FrameTimes[FMath::Min(FrameTimes.Num()-1,FMath::FloorToInt(FrameTimes.Num()*0.95))],1000.0*FrameTimes.Num()/Sum);
            }
            FPlatformMisc::RequestExit(false);
        }

    }
    if(WaveFrames>0)--WaveFrames;
    if(Step>0||bReset||bFlow||Mode!=0||WaveFrames>0)Submit(bReset,Mode!=0,Hit,Dir,Mode,Steps);
}
void AEbruWorkshopHUD::EndPlay(const EEndPlayReason::Type Reason)
{
    FlushRenderingCommands();Film.Reset();Super::EndPlay(Reason);
}

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruWorkshopCoordinatesTest,"EbruAtlas.Foundation.WorkshopCoordinates",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruWorkshopCoordinatesTest::RunTest(const FString& Parameters)
{
    FVector2f A,B,C;
    TestTrue(TEXT("World center maps to GPU midpoint"),WorldToFilm(FVector(0,0,81),A)&&A.Equals(FVector2f(512,384),0.1f));
    TestTrue(TEXT("Opposite corners map to the corresponding texture corners"),WorldToFilm(FVector(-40,-30,81),B)&&WorldToFilm(FVector(40,30,81),C)&&B.Equals(FVector2f(0,0),0.1f)&&C.Equals(FVector2f(1023,767),0.1f));
    TestTrue(TEXT("No ink input outside the physical tray"),!WorldToFilm(FVector(41,0,81),A));
    return !HasAnyErrors();
}
#endif
