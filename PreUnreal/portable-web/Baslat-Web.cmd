@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)

node server.mjs --open
pause