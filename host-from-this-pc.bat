@echo off
title Dial In - public link
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Install the LTS version from https://nodejs.org then run this again. & pause & exit /b 1)
echo Installing (first run only takes a moment)...
call npm install --no-fund --no-audit
start "Dial In server - close to stop the game" cmd /k node server.js
timeout /t 2 >nul
echo.
echo ============================================================
echo  Starting a public link. In a few seconds a line appears with
echo  an address like  https://something.trycloudflare.com
echo  Send that address to your friends. Close BOTH windows to stop.
echo ============================================================
echo.
call npx --yes cloudflared tunnel --url http://localhost:3000
pause
