#!/bin/bash

# Убедимся, что предыдущие процессы остановлены
pkill cloudflared

# Запустим cloudflared с явным указанием конфигурации
cloudflared tunnel --config /Users/admin/Documents/GitHub/Traction-Eye/cloudflared.yml run

# Если туннель не запустился, выведем логи
if [ $? -ne 0 ]; then
    echo "Tunnel failed to start. Checking logs..."
    tail -n 50 /Users/admin/.cloudflared/logs/cloudflared.log
fi 