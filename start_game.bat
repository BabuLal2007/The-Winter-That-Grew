@echo off
echo Starting The Winter That Grew at http://127.0.0.1:4173/
start "" "http://127.0.0.1:4173/"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\serve_dist.ps1" -Port 4173 -Root "%~dp0dist"
