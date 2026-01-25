@echo off
REM ═══════════════════════════════════════════════════════════════
REM WhatsApp Bot - Upload to Oracle Cloud Script (Windows)
REM ═══════════════════════════════════════════════════════════════

echo.
echo ════════════════════════════════════════════════════════════
echo  WhatsApp Bot - Upload to Oracle Cloud
echo ════════════════════════════════════════════════════════════
echo.

REM Get user inputs
set /p SERVER_IP="Enter your Oracle Server IP: "
set /p KEY_PATH="Enter path to SSH key (e.g., C:\Users\YourName\Downloads\ssh-key.key): "

echo.
echo 📤 Uploading project files to server...
echo.

REM Create project directory on server
ssh -i "%KEY_PATH%" ubuntu@%SERVER_IP% "mkdir -p /home/ubuntu/whatsapp-bot"

REM Upload files (excluding node_modules and auth_info)
echo Uploading project files...
scp -i "%KEY_PATH%" -r ^
    "config" ^
    "src" ^
    "admin" ^
    "deploy" ^
    "logs" ^
    "bot.js" ^
    "admin-server.js" ^
    "package.json" ^
    "package-lock.json" ^
    ".env" ^
    ".env.example" ^
    "README.md" ^
    ubuntu@%SERVER_IP%:/home/ubuntu/whatsapp-bot/

echo.
echo ✅ Upload complete!
echo.
echo 📌 Next Steps:
echo    1. Connect to your server:
echo       ssh -i "%KEY_PATH%" ubuntu@%SERVER_IP%
echo.
echo    2. Navigate to project and run setup:
echo       cd whatsapp-bot
echo       chmod +x deploy/setup-oracle.sh
echo       ./deploy/setup-oracle.sh
echo.
echo    3. Scan the QR code when it appears!
echo.
pause
