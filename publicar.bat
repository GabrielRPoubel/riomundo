@echo off
REM Rio Mundo - publicar tudo com duplo clique.
REM Registra as alteracoes e envia ao GitHub. O deploy no Pages
REM acontece sozinho pelo workflow .github/workflows/deploy.yml
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 goto SEMGIT

set SUJO=0
for /f "delims=" %%L in ('git status --porcelain 2^>nul') do set SUJO=1
if "%SUJO%"=="0" goto NADA

echo.
echo === 1 de 2 - Registrando alteracoes ===
git add -A
git diff --cached --quiet
if errorlevel 1 goto COMMIT
echo Nenhuma alteracao para registrar.
goto PUSH

:COMMIT
for /f "delims=" %%D in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm'"') do set QUANDO=%%D
git commit -m "Publicar site - %QUANDO%" >nul
echo Commit criado: %QUANDO%
goto PUSH

:PUSH
echo.
echo === 2 de 2 - Enviando ao GitHub ===
git push origin main
if errorlevel 1 goto FALHOU_PUSH

echo.
echo Pronto - site publicado.
echo https://gabrielrpoubel.github.io/riomundo/
pause
exit /b 0

:SEMGIT
echo ERRO - Git nao encontrado. Reinstale o Git e tente de novo.
pause
exit /b 1

:NADA
echo.
echo Nada para publicar - tudo ja esta no ar.
pause
exit /b 0

:FALHOU_PUSH
echo.
echo ERRO - Falhou o envio. As alteracoes ficaram salvas aqui. Rode de novo.
pause
exit /b 1
