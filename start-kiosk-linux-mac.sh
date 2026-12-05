#!/bin/sh
# KONSTITUTSIYA 2026 - BY AYMANOV. Запуск в режиме киоска.
DIR="$(cd "$(dirname "$0")" && pwd)"
URL="file://$DIR/index.html"
for B in google-chrome chromium chromium-browser; do
  if command -v "$B" >/dev/null 2>&1; then exec "$B" --kiosk --start-fullscreen --no-first-run --disable-infobars --noerrdialogs "$URL"; fi
done
if [ -d "/Applications/Google Chrome.app" ]; then exec open -na "Google Chrome" --args --kiosk "$URL"; fi
echo "Chrome не найден. Откройте index.html и нажмите F11."
