@echo off
rem Le o hardware do PC e as horas da Steam e gera data\specs.json e data\steam-hours.json.
rem So le informacoes, nao altera nada no sistema.
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0specs.ps1"
echo.
pause
