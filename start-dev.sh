#!/bin/bash
# Startup script for Cartly (PriceMatchr) - Grocery Price Comparison App

echo "Starting Cartly (PriceMatchr) development server..."
echo "Current directory: $(pwd)"

# Check if node_modules exists, if not install dependencies
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install --legacy-peer-deps
fi

# Start the development server
echo "Starting development server on http://localhost:3000..."
npm run dev