@echo off
title SANCTUM - Stopping...
color 0C

echo.
echo  Stopping SANCTUM...
docker-compose down
echo.
echo  All services stopped.
echo  Your data is preserved in Docker volumes.
echo  Run START.bat to start again.
echo.
pause
