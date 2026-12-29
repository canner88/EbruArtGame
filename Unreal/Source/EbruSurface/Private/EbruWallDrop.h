#pragma once
#include "CoreMinimal.h"
#include "RenderGraphResources.h"
class FRDGBuilder;
namespace EbruWallDrop
{
    // Pressure potential is solved on a coarse no-through grid.
    // Conservative fine-grid capacity transfer precedes insertion into empty surface.
    FRDGBufferRef Apply(FRDGBuilder& Graph,FRDGBufferRef Film,FIntPoint Size,FVector2f Center,float Radius,FVector4f Pigment,int32 TransferSteps=16);
}
