@echo off
echo ========================================
echo   SmartCrop Karnataka - Starting Server
echo ========================================
echo.
echo Installing/Checking dependencies...
pip install -r requirements.txt --quiet
echo.
echo Starting Flask server...
echo.
echo Server will be available at:
echo   - Main App: http://localhost:5000
echo   - Login: http://localhost:5000/login
echo   - Signup: http://localhost:5000/signup
echo.
echo Press Ctrl+C to stop the server
echo.
python app.py
pause


