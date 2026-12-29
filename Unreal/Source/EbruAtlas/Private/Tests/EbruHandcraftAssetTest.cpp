#include "CoreMinimal.h"
#include "Misc/AutomationTest.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimSequence.h"
#include "Animation/Skeleton.h"

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruHandcraftAssetTest,"EbruAtlas.Foundation.HandcraftStylusAssets",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FEbruHandcraftAssetTest::RunTest(const FString& Parameters)
{
    auto* Mesh=LoadObject<USkeletalMesh>(nullptr,TEXT("/Handcraft/Interactions/InteractionHands.InteractionHands"));
    auto* Right=LoadObject<UAnimSequence>(nullptr,TEXT("/Handcraft/Interactions/Manipulation/HC_Stylus_r.HC_Stylus_r"));
    auto* Left=LoadObject<UAnimSequence>(nullptr,TEXT("/Handcraft/Interactions/Manipulation/HC_Stylus_l.HC_Stylus_l"));
    TestTrue(TEXT("Handcraft skeletal mesh loads"),Mesh!=nullptr);
    TestTrue(TEXT("Right and left stylus animations load"),Right!=nullptr&&Left!=nullptr);
    if(Mesh&&Right&&Left)
    {
        TestTrue(TEXT("Both reference animations use the included skeleton"),Right->GetSkeleton()==Mesh->GetSkeleton()&&Left->GetSkeleton()==Mesh->GetSkeleton());
        TestTrue(TEXT("Both sequences have positive duration"),Right->GetPlayLength()>0&&Left->GetPlayLength()>0);
        AddInfo(FString::Printf(TEXT("Handcraft actual asset load: left %.3fs, right %.3fs, %d bones"),Left->GetPlayLength(),Right->GetPlayLength(),Mesh->GetRefSkeleton().GetNum()));
    }
    return !HasAnyErrors();
}
#endif
