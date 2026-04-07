@echo off
echo Starting AI Smart Traffic Control System...

:: Start Backend
start "Traffic Backend" cmd /k "cd backend && python main.py"

:: Start Frontend
start "Traffic Frontend" cmd /k "cd frontend && npm install && npm run dev"

echo System starting... Access the dashboard at http://localhost:5173
echo Backend API at http://localhost:8000
