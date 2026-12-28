#!/bin/bash
# Start the platform (TypeScript/NestJS, port 3000)
set -e
npm install
npm run build
npm run start
