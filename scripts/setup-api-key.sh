#!/bin/bash

# Script to help setup the OpenAI API key

echo "VoiceBuddy - API Key Setup"
echo "============================"
echo ""
echo "This script will help you configure your OpenAI API key."
echo ""
read -p "Enter your OpenAI API key: " api_key

if [ -z "$api_key" ]; then
    echo "Error: API key cannot be empty"
    exit 1
fi

# Update the renderer.js file
sed -i.bak "s/YOUR_API_KEY_HERE/$api_key/" src/renderer.js

echo ""
echo "Success! API key has been configured."
echo "You can now run: npm start"
echo ""
echo "Note: A backup of the original file was saved as src/renderer.js.bak"
