@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  Subiendo el portfolio a GitHub...
echo.
git add -A
set "MSG="
set /p MSG=Mensaje del cambio (Enter = Actualizar portfolio): 
if "%MSG%"=="" set "MSG=Actualizar portfolio"
git commit -m "%MSG%"
git push || (git pull --rebase && git push)
echo.
echo  Listo. En 1-2 minutos se vera en https://campayoo.github.io
pause
