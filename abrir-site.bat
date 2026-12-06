@echo off
rem Abre o site no navegador com um servidor local (feche esta janela para parar).
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\server.ps1"
pause
