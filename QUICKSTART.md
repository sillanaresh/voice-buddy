# Quick Start Guide

Get VoiceBuddy running in 5 minutes!

## For You (Developer/Testing)

```bash
# 1. Install dependencies
npm install

# 2. Add your OpenAI API key
./scripts/setup-api-key.sh
# (paste your key when prompted)

# 3. Start the app
npm start

# 4. Press Cmd+Shift+V to test!
```

## For End Users (When Ready to Share)

### Option 1: Homebrew (Recommended)
```bash
brew tap sillanaresh/voice-buddy
brew install voice-buddy
voice-buddy
```

### Option 2: Download DMG
1. Download VoiceBuddy.dmg from releases
2. Drag to Applications folder
3. Launch VoiceBuddy
4. Press Cmd+Shift+V to use

## Important Notes

### OpenAI vs OpenRouter
- This app uses **OpenAI Whisper API** (not OpenRouter)
- If you only have OpenRouter credits, you'll need to:
  1. Sign up at https://platform.openai.com/
  2. Add credits (Whisper is very cheap: $0.006/min)
  3. Generate an API key

### Cost
- Whisper API: $0.006 per minute
- Your $6 = ~1000 minutes of audio
- Perfect for testing and initial users

### Privacy
- Audio is sent to OpenAI for transcription
- No data is stored locally or on any server
- Only the transcribed text is copied to clipboard

## What Works Now

✅ Global hotkey (Cmd+Shift+V)
✅ Overlay UI
✅ Audio recording
✅ Whisper/Turbo model selection
✅ Transcription via OpenAI
✅ Auto-copy to clipboard
✅ Beautiful UI

## What's Next (Phase 2)

- [ ] Usage tracking and limits
- [ ] "Use your own API key" option
- [ ] Analytics dashboard
- [ ] Auto-updates
- [ ] Windows/Linux support

## Need Help?

Check TESTING.md for detailed troubleshooting guide.
