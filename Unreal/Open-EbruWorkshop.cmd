@echo off
setlocal
if not defined UE_EDITOR set "UE_EDITOR=%USERPROFILE%\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe"
if not exist "%UE_EDITOR%" set "UE_EDITOR=%ProgramFiles%\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe"
if not exist "%UE_EDITOR%" (
 echo Unreal Engine 5.9 bulunamadi. UE_EDITOR yolunu belirtin.
 exit /b 1
)
start "" "%UE_EDITOR%" "%~dp0EbruAtlas.uproject" "/Engine/Maps/Entry?game=/Script/EbruAtlas.EbruWorkshopGameMode" -game -d3d12 -windowed -ResX=1600 -ResY=1000 -NoSplash
