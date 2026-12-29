#include "EbruLabGameMode.h"
#include "EbruFilmRuntime.h"
#include "Engine/Canvas.h"
#include "CanvasItem.h"
#include "Engine/Engine.h"
#include "Engine/TextureRenderTarget2D.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "RenderingThread.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "UnrealClient.h"
#include "ImageUtils.h"
#include "Misc/FileHelper.h"

namespace
{
    const FIntPoint FilmSize(1024,768);
    const FVector4f Palette[]={
        FVector4f(0.65f,0.025f,0.02f,1), FVector4f(0.015f,0.08f,0.63f,1),
        FVector4f(0.015f,0.35f,0.14f,1), FVector4f(0.86f,0.57f,0.025f,1), FVector4f(0.05f,0.035f,0.027f,1),FVector4f(0.53f,0.022f,0.29f,1),FVector4f(0.03f,0.40f,0.45f,1),FVector4f(0.89f,0.87f,0.75f,1)
    };
}
AEbruLabGameMode::AEbruLabGameMode()
{
    DefaultPawnClass=nullptr;
    HUDClass=AEbruLabHUD::StaticClass();
    PlayerControllerClass=APlayerController::StaticClass();
}
void AEbruLabHUD::BeginPlay()
{
    Super::BeginPlay();
    Surface=NewObject<UTextureRenderTarget2D>(this);
    Surface->InitCustomFormat(FilmSize.X,FilmSize.Y,PF_FloatRGBA,true);
    Surface->UpdateResourceImmediate(true);
    Film=MakeShared<FEbruFilmRuntime>();
    Film->Submit(Surface->GameThread_GetRenderTargetResource(),FilmSize,true,FVector2f(0,0),0,0,DropColor,false);
    if(PlayerOwner)
    {
        PlayerOwner->bShowMouseCursor=true;
        FInputModeGameAndUI Mode;
        Mode.SetHideCursorDuringCapture(false);
        PlayerOwner->SetInputMode(Mode);
    }
    bSmoke=FParse::Param(FCommandLine::Get(),TEXT("EbruLabSmoke"));
    UE_LOG(LogTemp,Display,TEXT("Ebru native GPU lab HUD started (1024x768)"));
}
void AEbruLabHUD::BeginDrop(FVector2f Center)
{
    // Limit radius to the interior while the closed-wall injection solver is unfinished.
    const float Edge=FMath::Min(FMath::Min(Center.X,Center.Y),FMath::Min(FilmSize.X-1.0f-Center.X,FilmSize.Y-1.0f-Center.Y));
    TargetRadius=BrushRadius;
    if(Edge<0) return;
    DropCenter=Center; DropColor=Palette[Selected]; PreviousRadius=0; Step=1; WaveFrames=100;
}
void AEbruLabHUD::SaveArtwork(bool bAutomatic)
{
    if(!Surface) return;
    // A deliberate export is the only normal-workflow CPU readback.
    FlushRenderingCommands();
    TArray<FLinearColor> Raw;
    if(!Surface->GameThread_GetRenderTargetResource()->ReadLinearColorPixels(Raw)||Raw.Num()!=FilmSize.X*FilmSize.Y){Status=TEXT("PNG export failed");return;}
    TArray<FColor> Pixels; Pixels.Reserve(Raw.Num());
    for(const auto& C:Raw) Pixels.Add(C.ToFColorSRGB());
    TArray64<uint8> Png;
    FImageUtils::PNGCompressImageArray(FilmSize.X,FilmSize.Y,TArrayView64<const FColor>(Pixels.GetData(),Pixels.Num()),Png);
    const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),bAutomatic?TEXT("Automation/G2f-Lab"):TEXT("Artworks"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    const FString Name=bAutomatic?TEXT("smoke-art.png"):FString::Printf(TEXT("Ebru-%s.png"),*FDateTime::Now().ToString(TEXT("%Y%m%d-%H%M%S")));
    const bool bOK=Png.Num()>0&&FFileHelper::SaveArrayToFile(Png,*FPaths::Combine(Dir,Name));
    Status=bOK?TEXT("PNG saved"):TEXT("PNG export failed");
    UE_LOG(LogTemp,Display,TEXT("Ebru native artwork export: %s (%s)"),*Name,bOK?TEXT("OK"):TEXT("FAILED"));
}

void AEbruLabHUD::DrawHUD()
{
    Super::DrawHUD();
    if(!Canvas||!Surface||!Film||!PlayerOwner) return;
    ++Frame;
    const double Now=FPlatformTime::Seconds();
    if(bSmoke&&Frame>12&&LastFrameTime>0) FrameTimes.Add((Now-LastFrameTime)*1000.0);
    LastFrameTime=Now;
    const float W=Canvas->SizeX,H=Canvas->SizeY;
    const float TW=FMath::Max(1.0f,FMath::Min(W*0.90f,(H-126.0f)*4.0f/3.0f));
    const float TH=TW*0.75f, X=(W-TW)*0.5f,Y=(H-TH)*0.5f+8.0f;
    DrawRect(FLinearColor(0.025f,0.018f,0.014f),0,0,W,H);
    DrawRect(FLinearColor(0.07f,0.035f,0.018f),X-16,Y-16,TW+32,TH+32);
    DrawRect(FLinearColor(0.20f,0.11f,0.048f),X-10,Y-10,TW+20,TH+20);
    DrawRect(FLinearColor(0.025f,0.013f,0.008f),X-3,Y-3,TW+6,TH+6);
    FCanvasTileItem Tile(FVector2D(X,Y),Surface->GetResource(),FVector2D(TW,TH),FLinearColor::White);
    Tile.BlendMode=SE_BLEND_Opaque; Canvas->DrawItem(Tile);
    DrawText(TEXT("EBRU ATLASI  /  NATIVE SURFACE LAB"),FLinearColor(0.84f,0.70f,0.45f),X,12,GEngine->GetMediumFont(),1.0f,false);
    DrawText(TEXT("1-8 renk | Sol tik: boya | Sag surukle: alet | Z/X/C: biz/tarak/girdap | T: taban | L: isik | A: ornek | P: PNG | R: temizle"),FLinearColor(0.75f,0.72f,0.65f),X,H-29,GEngine->GetSmallFont(),1.0f,false);
    float MX=0,MY=0; const bool bMouse=PlayerOwner->GetMousePosition(MX,MY);
    const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six,EKeys::Seven,EKeys::Eight};
    for(int32 i=0;i<8;++i)
    {
        const float SX=X+i*34.0f,SY=39.0f;
        if(i==Selected) DrawRect(FLinearColor(0.97f,0.78f,0.40f),SX-2,SY-2,30,25);
        DrawRect(FLinearColor(Palette[i].X,Palette[i].Y,Palette[i].Z),SX,SY,26,21);
        if(PlayerOwner->WasInputKeyJustPressed(Keys[i])||(bMouse&&PlayerOwner->WasInputKeyJustPressed(EKeys::LeftMouseButton)&&MX>=SX&&MX<SX+26&&MY>=SY&&MY<SY+21)) Selected=i;
    }
    DrawText(FString::Printf(TEXT("R %.0f  |  Akis %s"),BrushRadius,bFlow?TEXT("ON"):TEXT("OFF")),FLinearColor::White,X+285,40,GEngine->GetSmallFont(),1.0f,false);
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::MouseScrollUp)) BrushRadius=FMath::Min(120.0f,BrushRadius+8);
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::MouseScrollDown)) BrushRadius=FMath::Max(12.0f,BrushRadius-8);
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::SpaceBar)) bFlow=!bFlow;
    bool bReset=PlayerOwner->WasInputKeyJustPressed(EKeys::R);
    if(bReset){Step=0;WaveFrames=0;}
    if(Step==0 && bMouse&&PlayerOwner->WasInputKeyJustPressed(EKeys::LeftMouseButton)&&MX>=X&&MX<X+TW&&MY>=Y&&MY<Y+TH)
        BeginDrop(FVector2f((MX-X)/TW*FilmSize.X,(MY-Y)/TH*FilmSize.Y));
    bool bOptics=false;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::Z)) SelectedTool=1;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::X)) SelectedTool=3;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::C)) SelectedTool=2;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::T)){ LinerMode=(LinerMode+1)%5; bOptics=true; }
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::L)){ Backlight=Backlight>0?0.0f:1.0f; bOptics=true; }
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::A)) AutoIndex=1;
    if(PlayerOwner->WasInputKeyJustPressed(EKeys::P)) SaveArtwork(false);
    if(bReset) AutoIndex=0;
    if(bSmoke&&Frame==12){AutoIndex=1;LinerMode=2;Backlight=1.0f;bOptics=true;}
    if(AutoIndex>0&&Step==0)
    {
        struct FD{float X,Y,R;int32 Color;};
        static const FD Drops[]={
            {340,280,84,0},{515,280,88,1},{690,280,86,2},
            {340,470,83,3},{515,470,88,0},{690,470,84,4},
            {340,280,49,3},{515,280,51,2},{690,280,48,5},
            {340,470,48,1},{515,470,48,6},{690,470,49,3},
            {340,280,25,1},{515,470,23,2},{690,470,23,6}
        };
        const int32 I=AutoIndex-1;
        if(I<UE_ARRAY_COUNT(Drops))
        {
            const auto& D=Drops[I]; Selected=D.Color; BrushRadius=D.R; BeginDrop(FVector2f(D.X,D.Y)); ++AutoIndex;
        }
        else AutoIndex=0;
    }

    if(bSmoke)
    {
        // Scripted same deterministic sample and comb stroke.
        if(Frame==125)
        {
            const FString Dir=FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("Automation/G2f-Lab"));
            IFileManager::Get().MakeDirectory(*Dir,true);
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(Dir,TEXT("native-lab-viewport.png")),false,false);
            UE_LOG(LogTemp,Display,TEXT("Ebru native lab screenshot requested"));
        }
        if(Frame==155)
        {
            if(FrameTimes.Num()>0)
            {
                double Total=0; for(double x:FrameTimes) Total+=x;
                FrameTimes.Sort();
                UE_LOG(LogTemp,Display,TEXT("Ebru lab offscreen frame timing: n=%d mean=%.2fms p50=%.2fms p95=%.2fms (~%.1f FPS over this scripted run)"),FrameTimes.Num(),Total/FrameTimes.Num(),FrameTimes[FrameTimes.Num()/2],FrameTimes[FMath::Min(FrameTimes.Num()-1,FMath::FloorToInt(FrameTimes.Num()*0.95))],1000.0*FrameTimes.Num()/Total);
            }
            FPlatformMisc::RequestExit(false);
        }
    }
    const bool bTool=bMouse&&PlayerOwner->IsInputKeyDown(EKeys::RightMouseButton)&&MX>=X&&MX<X+TW&&MY>=Y&&MY<Y+TH;
    FVector2f ToolPos(0,0),ToolDir(1,0);
    int32 ToolSteps=1,ToolMode=0;
    if(bTool)
    {
        ToolPos=FVector2f((MX-X)/TW*FilmSize.X,(MY-Y)/TH*FilmSize.Y);
        FVector2f Delta=bLastTool?ToolPos-LastTool:FVector2f(0,0);
        if(Delta.Size()>0.5f)
        {
            ToolDir=Delta.GetSafeNormal(); ToolMode=SelectedTool;
            ToolSteps=FMath::Clamp(FMath::CeilToInt(Delta.Size()*0.4f),1,6);
        }
        if(PlayerOwner->IsInputKeyDown(EKeys::LeftShift)){ToolMode=2;ToolSteps=3;}
        LastTool=ToolPos;
    }
    bLastTool=bTool;
    if(bSmoke && Frame>=78&&Frame<112)
    {
        ToolPos=FVector2f(515,240+float(Frame-78)*8.0f); ToolDir=FVector2f(0,1); ToolMode=3; ToolSteps=6; bFlow=false;
    }
    if(bSmoke&&Frame==132) SaveArtwork(true);
    const bool bLocal=ToolMode!=0;
    if(WaveFrames>0) --WaveFrames;
    if(Step>0)
    {
        const float Radius=TargetRadius*FMath::Sqrt(float(Step)/4.0f);
        Film->Submit(Surface->GameThread_GetRenderTargetResource(),FilmSize,bReset,DropCenter,PreviousRadius,Radius,DropColor,bFlow||bLocal,ToolPos,ToolDir,BrushRadius*0.75f,ToolMode,ToolSteps,LinerMode,Backlight);
        PreviousRadius=Radius;
        Step=(Step>=4)?0:Step+1;
    }
    else if(bReset||bFlow||bLocal||WaveFrames>0||bOptics)
        Film->Submit(Surface->GameThread_GetRenderTargetResource(),FilmSize,bReset,FVector2f(0,0),0,0,DropColor,bFlow||bLocal,ToolPos,ToolDir,BrushRadius*0.75f,ToolMode,ToolSteps,LinerMode,Backlight);
}
void AEbruLabHUD::EndPlay(const EEndPlayReason::Type Reason)
{
    FlushRenderingCommands(); Film.Reset();
    Super::EndPlay(Reason);
}
