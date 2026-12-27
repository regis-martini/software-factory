#!/bin/bash

# Start API server
echo "Starting API server..."
node dist/main.js &

# Start mocked payment provider
echo "Starting mocked payment provider..."
node mocks/payment-provider.js &

# Wait for both services to start
sleep 5

# Output success message
echo "API and payment provider are running."
