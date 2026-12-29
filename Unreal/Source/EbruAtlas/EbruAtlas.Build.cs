using UnrealBuildTool;
public class EbruAtlas : ModuleRules
{
    public EbruAtlas(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] {"Core","CoreUObject","Engine","InputCore","EnhancedInput","EbruSurface","RenderCore","RHI"});
    }
}
