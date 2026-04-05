@echo off
echo Starting ExpenseTracker Server...
echo.
echo Server will start on http://localhost:8080
echo Opening browser...
echo.
start http://localhost:8080/auth.html
python -m http.server 8080
