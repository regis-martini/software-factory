#!/bin/bash

# Start the mocked payment provider
node ./platform/payment-provider.js &

# Start the main application
NODE_OPTIONS=--require ./platform/jest.config.ts
node --experimental-specifier-resolution=node ./dist/main.js
