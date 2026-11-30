@echo off
cd /d "%~dp0"

echo.
echo  ComicsKido AIStudio — starting...
echo  Server: http://localhost:3000
echo  Close this window to stop the server.
echo.

REM Open the browser once the server has a few seconds to boot
start /b cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"

call npm run dev

pause
