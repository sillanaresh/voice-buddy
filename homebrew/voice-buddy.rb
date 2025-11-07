class VoiceBuddy < Formula
  desc "Simple voice-to-text overlay for Mac with global hotkey support"
  homepage "https://github.com/sillanaresh/voice-buddy"
  url "https://github.com/sillanaresh/voice-buddy/releases/download/v1.0.0/voice-buddy-1.0.0.zip"
  sha256 "" # Will be generated when we create the release
  version "1.0.0"

  depends_on "node"

  def install
    # Install the app
    prefix.install Dir["*"]

    # Create a bin script to launch the app
    (bin/"voice-buddy").write <<~EOS
      #!/bin/bash
      cd #{prefix}
      npm start
    EOS
  end

  def caveats
    <<~EOS
      VoiceBuddy has been installed!

      To start VoiceBuddy, run:
        voice-buddy

      First time setup:
      1. Grant microphone permissions when prompted
      2. Grant accessibility permissions in System Preferences

      Usage:
      - Press Cmd+Shift+V from anywhere to activate
      - Record your voice and get instant transcription

      Note: The app uses an embedded OpenAI API key for the free tier.
      For unlimited usage, you can configure your own API key in:
        #{prefix}/src/renderer.js
    EOS
  end

  test do
    assert_match "voice-buddy", shell_output("#{bin}/voice-buddy --version 2>&1", 1)
  end
end
