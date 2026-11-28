@echo off
setlocal
cd /d "%~dp0"
echo ============================================================
echo FOR ESHU - clean Windows dependency installation
echo ============================================================
echo This removes only node_modules and package-lock.json.
echo Your source code, photographs and saved data are not deleted.
echo.
if exist node_modules (
  echo Removing incomplete node_modules folder...
  rmdir /s /q node_modules
)
if exist node_modules (
  echo.
  echo ERROR: Windows could not remove node_modules.
  echo Close any editor, terminal, or Node server using this folder.
  echo Then run this file again. If it remains locked, restart Windows.
  pause
  exit /b 1
)
if exist package-lock.json del /f /q package-lock.json
if exist package-lock.json (
  echo ERROR: Could not remove the old package-lock.json.
  pause
  exit /b 1
)
echo Verifying npm cache...
call npm cache verify
if errorlevel 1 (
  echo WARNING: npm cache verification reported a problem. Continuing with install.
)
echo.
echo Installing compatible dependencies for Node.js 22, 24 or 26...
call npm install
if errorlevel 1 (
  echo.
  echo ERROR: npm install did not complete.
  echo Read the npm error above and share it for diagnosis.
  pause
  exit /b 1
)
echo.
echo Running project checks...
call npm run check
if errorlevel 1 (
  echo ERROR: project checks failed.
  pause
  exit /b 1
)
echo.
echo SUCCESS: dependencies installed and project checks passed.
echo Next command: npm run create-user -- eshu
pause
exit /b 0
