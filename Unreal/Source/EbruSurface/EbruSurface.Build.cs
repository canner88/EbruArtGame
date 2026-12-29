using UnrealBuildTool;
public class EbruSurface : ModuleRules
{
    public EbruSurface(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[] {"Core","CoreUObject","Engine","RenderCore","RHI"});
    }
}
