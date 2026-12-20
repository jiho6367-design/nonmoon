@echo off
setlocal
cd /d "%~dp0"
if errorlevel 1 goto error
where node >nul 2>&1 || goto node_required
node -e "if(Number(process.versions.node.split('.')[0])!==24)process.exit(1)"
if errorlevel 1 goto node_required
if not exist "package-lock.json" goto wrong_folder
if not exist "api\index.js" goto wrong_folder
if not exist "client\index.html" goto wrong_folder
if not exist "shared\library.js" goto wrong_folder

echo [1/3] Checking dependencies...
if not exist "node_modules\.bin\vite.cmd" goto install
if not exist "node_modules\.nonmoon-lock" goto install
fc /b package-lock.json "node_modules\.nonmoon-lock" >nul 2>&1
if errorlevel 1 goto install
call npm ls --depth=0 --silent >nul 2>&1
if not errorlevel 1 goto build

:install
echo Installing the versions in package-lock.json...
call npm ci --no-fund --no-audit
if errorlevel 1 goto error
copy /y package-lock.json "node_modules\.nonmoon-lock" >nul
if errorlevel 1 goto error

:build
echo [2/3] Building the application...
call npm run build
if errorlevel 1 goto error

echo [3/3] Starting Nonmoon...
echo Open the address printed below in your browser.
echo Keep this window open. Press Ctrl+C to stop.
call npm start
if errorlevel 1 goto error
exit /b 0

:node_required
echo Install Node.js 24.x from https://nodejs.org/ and try again.
goto error

:wrong_folder
echo Extract the whole project, then open START_Windows.bat inside the project folder.
goto error

:error
echo.
echo Startup failed. Look for the first error above.
pause
exit /b 1
