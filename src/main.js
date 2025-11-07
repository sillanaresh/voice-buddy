const { app, BrowserWindow, globalShortcut, ipcMain, clipboard } = require('electron');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const { exec } = require('child_process');
const { promisify } = require('util');
const os = require('os');
const execPromise = promisify(exec);
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

const OPENAI_API_KEY = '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';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    show: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('src/index.html');

  // Open DevTools for debugging - disabled for now
  // mainWindow.webContents.openDevTools({ mode: 'detach' });

  // Center the window on screen
  mainWindow.center();
}

app.whenReady().then(() => {
  createWindow();

  // Register global hotkey (Cmd+Shift+V)
  const ret = globalShortcut.register('CommandOrControl+Shift+V', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  if (!ret) {
    console.log('Global shortcut registration failed');
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// IPC handlers
ipcMain.handle('hide-window', () => {
  mainWindow.hide();
});

ipcMain.handle('copy-to-clipboard', (event, text) => {
  clipboard.writeText(text);
  return true;
});

// Convert audio to MP3
async function convertToMp3(inputFile, outputFile) {
  const command = `"${ffmpegPath}" -i "${inputFile}" -codec:a libmp3lame -b:a 128k "${outputFile}"`;
  console.log('Main process: Converting to MP3...');
  await execPromise(command);
  console.log('Main process: Conversion complete');
  return outputFile;
}

// Handle transcription in main process (more reliable than renderer)
ipcMain.handle('transcribe-audio', async (event, audioData, mimeType) => {
  let tempFile;
  let mp3File;

  try {
    console.log('Main process: Received audio data, size:', audioData.length, 'bytes');

    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const tempDir = os.tmpdir();

    // Save WebM file
    tempFile = path.join(tempDir, `voice-buddy-${Date.now()}.${extension}`);
    fs.writeFileSync(tempFile, Buffer.from(audioData));
    console.log('Main process: Saved temp file:', tempFile);

    // Convert to MP3
    mp3File = path.join(tempDir, `voice-buddy-${Date.now()}.mp3`);
    await convertToMp3(tempFile, mp3File);

    const mp3Buffer = fs.readFileSync(mp3File);
    console.log('Main process: MP3 size:', mp3Buffer.length, 'bytes');

    // Send to OpenAI
    const formData = new FormData();
    formData.append('file', mp3Buffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mpeg'
    });
    formData.append('model', 'whisper-1');

    console.log('Main process: Sending to OpenAI...');
    const response = await axios.post(
      'https://api.openai.com/v1/audio/transcriptions',
      formData,
      {
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          ...formData.getHeaders()
        }
      }
    );

    console.log('Main process: Success! Transcription:', response.data.text);

    // Cleanup
    try {
      if (tempFile && fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      if (mp3File && fs.existsSync(mp3File)) fs.unlinkSync(mp3File);
    } catch (e) {
      console.log('Cleanup error:', e.message);
    }

    return { success: true, text: response.data.text };

  } catch (error) {
    console.error('Main process: Transcription error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }

    // Cleanup on error
    try {
      if (tempFile && fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      if (mp3File && fs.existsSync(mp3File)) fs.unlinkSync(mp3File);
    } catch (e) {}

    return {
      success: false,
      error: error.response?.data?.error?.message || error.message
    };
  }
});
