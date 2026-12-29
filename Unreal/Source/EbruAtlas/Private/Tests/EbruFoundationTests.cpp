#include "CoreMinimal.h"
#include "Misc/AutomationTest.h"
#include "Misc/App.h"
#include "Modules/ModuleManager.h"
#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEbruFoundationTest, "EbruAtlas.Foundation.NativeModule", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FEbruFoundationTest::RunTest(const FString& Parameters)
{
    TestEqual(TEXT("Project name"), FString(FApp::GetProjectName()), FString(TEXT("EbruAtlas")));
    TestTrue(TEXT("Native module loaded"), FModuleManager::Get().IsModuleLoaded(TEXT("EbruAtlas")));
    return !HasAnyErrors();
}
#endif
