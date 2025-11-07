# Testing Guide for VoiceBuddy

This guide will walk you through testing VoiceBuddy before sharing with others.

## Prerequisites Check

1. **Check if Node.js is installed:**
```bash
node --version
npm --version
```

If not installed:
```bash
brew install node
```

2. **Check if you have your OpenAI API key ready**
   - You mentioned you have $6 in OpenRouter
   - Note: This app uses OpenAI Whisper API (not OpenRouter)
   - Get your OpenAI API key from: https://platform.openai.com/api-keys

## Setup Steps

### Step 1: Install Dependencies

From this directory, run:
```bash
npm install
```

This will download all required packages. It might take 2-3 minutes.

### Step 2: Configure API Key

**Option A: Using the script**
```bash
./scripts/setup-api-key.sh
```
Then paste your API key when prompted.

**Option B: Manual**
1. Open `src/renderer.js` in a text editor
2. Find the line: `const OPENAI_API_KEY = 'YOUR_API_KEY_HERE';`
3. Replace `YOUR_API_KEY_HERE` with your actual API key
4. Save the file

### Step 3: Run the App

```bash
npm start
```

The app should launch. You won't see it immediately because it's hidden by default.

### Step 4: Test the Global Hotkey

1. Press `Cmd+Shift+V` on your keyboard
2. The VoiceBuddy overlay should appear
3. If it doesn't appear, check the terminal for error messages

### Step 5: Grant Permissions

When you first try to record, macOS will ask for permissions:

**Microphone Permission:**
- Click "OK" when prompted
- If you accidentally clicked "Don't Allow", go to:
  - System Preferences → Security & Privacy → Privacy → Microphone
  - Check the box next to "Electron" or "VoiceBuddy"

**Accessibility Permission** (for global hotkey):
- Go to: System Preferences → Security & Privacy → Privacy → Accessibility
- Click the lock icon to make changes
- Add the app to the list (you may need to drag it from Applications)

### Step 6: Test Recording

1. Press `Cmd+Shift+V` to open the overlay
2. Click "Start Recording"
3. Say something like "Hello, this is a test"
4. Click "Stop Recording"
5. Wait a few seconds for transcription
6. The text should appear and be automatically copied to clipboard
7. Open any text editor and press `Cmd+V` to paste

### Step 7: Test Model Selection

1. Open the overlay again
2. Try selecting "Whisper Turbo" instead of "Whisper"
3. Record another test
4. Note: Whisper Turbo is faster but may be slightly less accurate

## Troubleshooting

### App doesn't start
- Check terminal for errors
- Make sure `npm install` completed without errors
- Try: `rm -rf node_modules && npm install`

### Hotkey doesn't work
- Check if another app is using `Cmd+Shift+V`
- Try restarting the app
- Check Accessibility permissions

### Recording doesn't work
- Check Microphone permissions
- Make sure your Mac has a microphone (built-in or external)
- Check terminal for error messages

### Transcription fails
- Check your API key is correct
- Verify you have OpenAI API credits (not OpenRouter)
- Check internet connection
- Look at terminal for specific error messages

### API Key Issues
If you only have OpenRouter credits (not OpenAI), you'll need to:
1. Sign up for OpenAI: https://platform.openai.com/
2. Add billing and credits
3. Generate an API key

Note: OpenAI Whisper API pricing is very cheap (~$0.006 per minute)

## Cost Estimation

With $6 in OpenAI credits:
- Whisper API costs $0.006 per minute
- $6 = ~1000 minutes of transcription
- More than enough for testing and initial user adoption

## Next Steps After Testing

Once you've verified everything works:

1. **Prepare for distribution:**
   - Your API key will be embedded in the app
   - Users won't need their own key (for free tier)
   - Track usage to know when to add limits

2. **Share with colleagues:**
   - Package the app: `npm run build`
   - Share the .dmg file from `dist/` folder
   - Or set up Homebrew distribution

3. **Monitor usage:**
   - Check OpenAI dashboard for API usage
   - When approaching limits, implement the "5-minute free tier" feature

## Questions?

If you encounter any issues during testing:
1. Check the terminal output for errors
2. Share the error message and I can help debug
3. Make sure all permissions are granted

Ready to test? Start with Step 1!
