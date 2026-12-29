#include "Modules/ModuleManager.h"
#include "ShaderCore.h"
#include "Misc/Paths.h"
class FEbruSurfaceModule : public IModuleInterface
{
public:
    virtual void StartupModule() override
    {
        AddShaderSourceDirectoryMapping(TEXT("/EbruSurface"), FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(), TEXT("Shaders"))));
    }
};
IMPLEMENT_MODULE(FEbruSurfaceModule, EbruSurface);
