#!/bin/bash
# Start the platform
npm install
npm run build
npm run start:api
npm run start:payment-provider
