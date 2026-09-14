@echo off
echo Starting MSPK Cloud Storage Local Docker Environment...
cd /d "%~dp0\.."
docker compose -f docker/docker-compose.local.yml up -d --build
echo.
echo =========================================================================
echo Cloud Storage Stack is running:
echo - Frontend:  http://localhost:4004
echo - Backend:   http://localhost:3001
echo - Database:  localhost:5435 (cloudstorage)
echo =========================================================================
pause

