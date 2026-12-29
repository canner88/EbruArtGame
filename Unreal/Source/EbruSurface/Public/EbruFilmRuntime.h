#pragma once
#include "CoreMinimal.h"
class FTextureRenderTargetResource;
struct FEbruFilmRenderState;

// Native GPU surface lab. Render commands own persistent RDG pigment state.
// Samples are in texel coordinates; no synchronous readback in normal play.
class EBRUSURFACE_API FEbruFilmRuntime
{
public:
    FEbruFilmRuntime();
    ~FEbruFilmRuntime();
    void Submit(FTextureRenderTargetResource* Target,FIntPoint Size,bool bReset,
        FVector2f Center,float PreviousRadius,float Radius,FVector4f Pigment,bool bFlow,FVector2f ToolCenter=FVector2f(0,0),FVector2f ToolDirection=FVector2f(1,0),float ToolRadius=25,int32 ToolMode=0,int32 FlowSteps=1,int32 LinerMode=0,float Backlight=0.0f,FTextureRenderTargetResource* PigmentTarget=nullptr,FTextureRenderTargetResource* NormalTarget=nullptr);
private:
    TSharedPtr<FEbruFilmRenderState,ESPMode::ThreadSafe> State;
};
