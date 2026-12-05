@echo off
rem KONSTITUTSIYA 2026 - BY AYMANOV
rem Запуск без вкладок, адресной строки и панелей браузера (kiosk).
set "SITE=%~dp0index.html"
set "URL=file:///%SITE:\=/%"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --kiosk --start-fullscreen --no-first-run --disable-infobars --noerrdialogs --disable-session-crashed-bubble --disable-features=TranslateUI "%URL%"
  goto :eof
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --kiosk --start-fullscreen --no-first-run --disable-infobars --noerrdialogs "%URL%"
  goto :eof
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --kiosk "%URL%" --edge-kiosk-type=fullscreen --no-first-run
  goto :eof
)
echo Chrome или Edge не найдены. Откройте index.html и нажмите F11.
pause
