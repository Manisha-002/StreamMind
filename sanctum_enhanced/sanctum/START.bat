@echo off
title SANCTUM — Starting

echo.
echo ==========================================
echo   SANCTUM — On-Device AI Assistant
echo ==========================================
echo.

:: Check Ollama
where ollama >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Ollama not found. Download from https://ollama.ai
    pause & exit /b 1
)

:: Check Java
where java >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Java 17+ not found. Download from https://adoptium.net
    pause & exit /b 1
)

:: Check Maven
where mvn >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Maven not found. Download from https://maven.apache.org
    pause & exit /b 1
)

:: Check Node
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Download from https://nodejs.org
    pause & exit /b 1
)

set SCRIPT_DIR=%~dp0

:: 1. Start Ollama
echo [1/4] Starting Ollama...
start "Ollama" /min cmd /c "ollama serve"
timeout /t 3 /nobreak >nul

:: Pull model if needed
echo [2/4] Checking AI model ^(llama3.2:3b^)...
ollama list | findstr "llama3.2:3b" >nul 2>&1
if errorlevel 1 (
    echo       Pulling llama3.2:3b - first time only ~2GB...
    ollama pull llama3.2:3b
)
echo       Model ready!

:: 2. Build + start Spring Boot
echo [3/4] Building and starting backend...
cd /d "%SCRIPT_DIR%backend"
call mvn clean package -q -DskipTests
start "SANCTUM Backend" /min cmd /c "java -jar target\sanctum-backend-1.0.0.jar"
echo       Backend starting on port 8080...
timeout /t 8 /nobreak >nul

:: 3. Start frontend
echo [4/4] Starting frontend...
cd /d "%SCRIPT_DIR%frontend"
if not exist node_modules (
    echo       Installing npm packages...
    call npm install
)
start "SANCTUM Frontend" /min cmd /c "npm run dev"
timeout /t 4 /nobreak >nul

echo.
echo ==========================================
echo   SANCTUM is running!
echo   Open: http://localhost:5173
echo   API:  http://localhost:8080/api/health
echo ==========================================
echo.
start http://localhost:5173
pause
