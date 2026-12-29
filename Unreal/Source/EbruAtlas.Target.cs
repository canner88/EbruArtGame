using UnrealBuildTool;
public class EbruAtlasTarget : TargetRules
{
    public EbruAtlasTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
        ExtraModuleNames.Add("EbruAtlas");
        ExtraModuleNames.Add("EbruSurface");
    }
}
