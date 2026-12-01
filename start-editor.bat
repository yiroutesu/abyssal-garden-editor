@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if not exist "source\node_modules\esbuild" (
  echo Installing dependencies...
  call npm --prefix source install
  if errorlevel 1 goto noinstall
)

echo.
echo   Editor URL is printed on the line below (port 8765, or the next free one).
echo   Saves rebuild abyssal-garden\index.html automatically.
echo   Closing this window stops the server.
echo.

rem Run node directly, not through npm: an orphaned npm child keeps the server
rem alive after this window is closed.
node editor/serve.mjs
echo.
echo Server stopped.
pause
exit /b 0

:nonode
echo.
echo Node.js not found. Install it from https://nodejs.org/ and run this file again.
pause
exit /b 1

:noinstall
echo.
echo Dependency install failed.
pause
exit /b 1
