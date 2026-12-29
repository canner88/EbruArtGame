#include "CoreMinimal.h"
#include "Misc/AutomationTest.h"
#include "Materials/Material.h"
#include "Engine/Texture.h"
#include "MaterialShared.h"
#include "MaterialShaderPrecompileMode.h"
#include "AssetCompilingManager.h"
#include "RHI.h"
#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbru3DMaterialsTest,"EbruAtlas.Foundation.WorkshopWaterMaterial",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbru3DMaterialsTest::RunTest(const FString& Parameters)
{
    auto* Water=LoadObject<UMaterial>(nullptr,TEXT("/Game/Ebru/Materials/M_EbruSingleLayerWater.M_EbruSingleLayerWater"));
    auto* Wood=LoadObject<UMaterial>(nullptr,TEXT("/Game/Ebru/Materials/M_EbruWood.M_EbruWood"));
    auto* Solid=LoadObject<UMaterial>(nullptr,TEXT("/Game/Ebru/Materials/M_EbruSolid.M_EbruSolid"));
    TestTrue(TEXT("Actual native workshop materials load"),Water&&Wood&&Solid);
    if(Water)
    {
        TestTrue(TEXT("Actual Single Layer Water shading model"),Water->GetShadingModels().HasShadingModel(MSM_SingleLayerWater));
        UTexture* Film=nullptr;UTexture* Wave=nullptr;
        TestTrue(TEXT("Real film and wave texture parameters"),Water->GetTextureParameterValue(FMaterialParameterInfo(TEXT("FilmLayer")),Film)&&Film&&Water->GetTextureParameterValue(FMaterialParameterInfo(TEXT("WaveNormal")),Wave)&&Wave);
    }
    auto* PhotoTable=LoadObject<UMaterial>(nullptr,TEXT("/Game/Ebru/Materials/PhotoWood/M_EbruPhotoTable.M_EbruPhotoTable"));
    auto* PhotoDark=LoadObject<UMaterial>(nullptr,TEXT("/Game/Ebru/Materials/PhotoWood/M_EbruPhotoDark.M_EbruPhotoDark"));
    TestTrue(TEXT("Both CC0 photoscan materials load"),PhotoTable&&PhotoDark);
    for(auto* PM:{PhotoTable,PhotoDark})if(PM){for(const TCHAR* Name:{TEXT("PhotoAlbedo"),TEXT("PhotoNormal"),TEXT("PhotoRoughness")}){UTexture* T=nullptr;TestTrue(FString::Printf(TEXT("PBR texture %s/%s"),*PM->GetName(),Name),PM->GetTextureParameterValue(FMaterialParameterInfo(Name),T)&&T);}}
    if(Solid){float Glow=0;TestTrue(TEXT("Physical liner has emissive backlight parameter"),Solid->GetScalarParameterValue(FMaterialParameterInfo(TEXT("Glow")),Glow));}
    for(auto* Mat:{Water,Wood,Solid,PhotoTable,PhotoDark})
    {
        if(!Mat)continue;
        Mat->CacheShaders(EMaterialShaderPrecompileMode::Synchronous);
        FAssetCompilingManager::Get().FinishAllCompilation();
        auto* Res=Mat->GetMaterialResource(GMaxRHIShaderPlatform);
        const bool bShader=Res&&Res->GetGameThreadShaderMap()!=nullptr&&Res->IsGameThreadShaderMapComplete();
        if(Res)for(const auto& E:Res->GetCompileErrors()) AddError(E);
        TestTrue(FString::Printf(TEXT("Real compiled SM6 shader map: %s"),*Mat->GetName()),bShader);
        AddInfo(FString::Printf(TEXT("G3b material %s shader map %s"),*Mat->GetName(),bShader?TEXT("ready"):TEXT("MISSING")));
    }

    return !HasAnyErrors();
}
#endif
