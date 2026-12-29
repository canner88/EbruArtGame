#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "GameFramework/GameModeBase.h"
#include "EbruLabGameMode.generated.h"
class UTextureRenderTarget2D;
class FEbruFilmRuntime;

UCLASS()
class EBRUATLAS_API AEbruLabHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
    UPROPERTY() TObjectPtr<UTextureRenderTarget2D> Surface;
    TSharedPtr<FEbruFilmRuntime> Film;
    FVector2f DropCenter=FVector2f::ZeroVector;
    FVector4f DropColor=FVector4f(0.65f,0.025f,0.02f,1);
    float BrushRadius=58,PreviousRadius=0,TargetRadius=58;
    int32 Step=0,Selected=0,Frame=0,WaveFrames=0;
    FVector2f LastTool=FVector2f(0,0);
    bool bLastTool=false;
    double LastFrameTime=0;
    TArray<double> FrameTimes;
    bool bFlow=false,bSmoke=false;
    int32 LinerMode=0,SelectedTool=1,AutoIndex=0;
    float Backlight=0;
    FString Status;
    void SaveArtwork(bool bAutomatic);
    void BeginDrop(FVector2f Center);
};

UCLASS()
class EBRUATLAS_API AEbruLabGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AEbruLabGameMode();
};
