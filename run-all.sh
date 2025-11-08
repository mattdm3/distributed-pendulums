#!/bin/bash

# Make sure to exit on error
set -e

echo "Starting MQTT broker..."
npm run start:broker &

sleep 1 

echo "Starting pendulums..."

for port in 3001 3002 3003 3004 3005
do
    echo "Starting pendulum on port $port..."
    PORT=$port npm run dev:pendulum &
    sleep 0.5
done

sleep 1

echo "✅ All pendulum nodes and MQTT broker started."
wait