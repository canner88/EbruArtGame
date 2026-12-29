#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "GameFramework/GameModeBase.h"
#include "EbruWorkshopGameMode.generated.h"
class UTextureRenderTarget2D;
class FEbruFilmRuntime;
class ACameraActor;
class APointLight;
class UMaterialInstanceDynamic;
class UStaticMeshComponent;
class UMaterialInterface;

UCLASS()
class EBRUATLAS_API AEbruWorkshopHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
    UPROPERTY() TObjectPtr<UTextureRenderTarget2D> Composite;
    UPROPERTY() TObjectPtr<UTextureRenderTarget2D> FilmLayer;
    UPROPERTY() TObjectPtr<UTextureRenderTarget2D> WaveLayer;
    UPROPERTY() TObjectPtr<ACameraActor> Camera;
    UPROPERTY() TObjectPtr<APointLight> FillLight;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> LinerMesh;
    UPROPERTY() TObjectPtr<UMaterialInterface> WoodMaterial;
    UPROPERTY() TObjectPtr<UMaterialInterface> SolidMaterial;
    TSharedPtr<FEbruFilmRuntime> Film;
    FVector2f DropCenter=FVector2f(0,0),LastTool=FVector2f(0,0);
    FVector4f DropColor=FVector4f(0.65f,0.025f,0.02f,1);
    float Radius=62,Previous=0,TargetRadius=62;
    int32 Step=0,WaveFrames=0,Selected=0,SelectedTool=1,Frame=0,LinerMode=0;
    float Zoom=1.0f;
    int32 AutoIndex=0,AutoComb=0;
    double LastFrameTime=0;
    TArray<double> FrameTimes;
    bool bTop=true,bFlow=false,bLastTool=false,bSmoke=false,bBright=false,bReady=false;
    void BuildScene();
    void SetCamera();
    void BeginDrop(FVector2f Center);
    bool HitTray(FVector2f& Texel) const;
    bool RayAtZ(float Z,FVector& Point) const;
    void SetLiner();
    void ExportPaper(bool bTest);
    void Submit(bool bReset,bool bLocal,FVector2f ToolCenter,FVector2f Direction,int32 Mode,int32 Steps);
};

UCLASS()
class EBRUATLAS_API AEbruWorkshopGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AEbruWorkshopGameMode();
};
