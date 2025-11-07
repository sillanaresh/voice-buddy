# VoiceBuddy

Simple voice-to-text overlay app for Mac with global hotkey support. Press `Cmd+Shift+V` from anywhere to record and transcribe audio using OpenAI Whisper.

## Features

- Global hotkey activation (Cmd+Shift+V)
- Overlay UI that appears on top of all apps
- Choose between Whisper or Whisper Turbo models
- Auto-copy transcription to clipboard
- Beautiful, minimal interface
- No sign-up required (uses embedded API key for free tier)

## Installation

### Prerequisites

You need Node.js and npm installed on your Mac:

```bash
# Check if you have Node.js
node --version

# If not installed, install via Homebrew:
brew install node
```

### Setup for Development/Testing

1. Clone or navigate to this directory
2. Install dependencies:
```bash
npm install
```

3. Add your OpenAI API key:
   - Open `src/renderer.js`
   - Replace `YOUR_API_KEY_HERE` with your actual OpenAI API key

4. Run the app:
```bash
npm start
```

5. Grant permissions when prompted:
   - Microphone access
   - Accessibility access (for global hotkey)

## Usage

1. Press `Cmd+Shift+V` to open VoiceBuddy overlay
2. Choose your model (Whisper or Whisper Turbo)
3. Click "Start Recording"
4. Speak your message
5. Click "Stop Recording"
6. Transcription automatically copies to clipboard
7. Paste anywhere with `Cmd+V`

## Building for Distribution

To create a distributable app:

```bash
npm run build
```

This will create a DMG file in the `dist/` folder.

## Homebrew Distribution (Coming Soon)

Will be installable via:
```bash
brew install voice-buddy
```

## Troubleshooting

**Microphone not working:**
- Go to System Preferences → Security & Privacy → Privacy → Microphone
- Enable access for VoiceBuddy

**Global hotkey not working:**
- Go to System Preferences → Security & Privacy → Privacy → Accessibility
- Enable access for VoiceBuddy

**API errors:**
- Check that your OpenAI API key is valid
- Verify you have credits remaining

## Tech Stack

- Electron (cross-platform app framework)
- Node.js (backend logic)
- OpenAI Whisper API (speech-to-text)

## License

MIT
