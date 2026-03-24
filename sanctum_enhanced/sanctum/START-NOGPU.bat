@echo off
title SANCTUM - Starting (CPU Mode)...
color 0B

echo.
echo  SANCTUM - CPU Mode (No GPU)
echo  ════════════════════════════
echo.

where docker >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker not found. Install from https://docker.com
    pause & exit /b 1
)

docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker Desktop is not running. Please start it first.
    pause & exit /b 1
)

echo Stopping old containers...
docker-compose -f docker-compose.nogpu.yml down --remove-orphans 2>nul

echo.
echo Starting all services in CPU mode...
echo NOTE: AI responses are slower without GPU, but fully functional.
echo.
docker-compose -f docker-compose.nogpu.yml up --build -d

timeout /t 15 /nobreak >nul

echo.
echo ════════════════════════════════════════
echo  App       : http://localhost:3000
echo  pgAdmin   : http://localhost:5050
echo  API Docs  : http://localhost:8080/swagger-ui.html
echo ════════════════════════════════════════
echo.
echo  AI models downloading in background (~10-20 min first time)
echo  Watch: docker logs -f sanctum-ollama-init
echo  Stop:  docker-compose -f docker-compose.nogpu.yml down
echo.

start http://localhost:3000
pause
