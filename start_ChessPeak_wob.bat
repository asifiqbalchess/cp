@echo off
echo Starting ChessPeak...
d:
cd backend
echo pause..
start start_mongoDB.bat
timeout /t 05 /nobreak >nul
start start_server.bat
cd..
cd frontend
start start_frondend.bat
timeout /t 05 /nobreak >nul
