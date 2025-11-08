const { app, BrowserWindow, globalShortcut, ipcMain, clipboard } = require('electron');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const { exec, spawn } = require('child_process');
const { promisify } = require('util');
const os = require('os');
const execPromise = promisify(exec);
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

const OPENAI_API_KEY = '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';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 560,
    height: 460,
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

  // Open DevTools for debugging
  mainWindow.webContents.openDevTools({ mode: 'detach' });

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

// Recording state
let recordingProcess = null;
let recordingFile = null;
let recordingFinished = null;

// Start recording with sox
ipcMain.handle('start-recording', async () => {
  try {
    const tempDir = os.tmpdir();
    recordingFile = path.join(tempDir, `voice-buddy-${Date.now()}.wav`);

    console.log('Main process: Starting sox recording...');
    console.log('Main process: Output file:', recordingFile);

    const soxCommand = process.env.SOX_PATH || 'rec';
    const soxArgs = ['-q', recordingFile, 'rate', '16k', 'channels', '1'];

    recordingProcess = spawn(soxCommand, soxArgs, {
      stdio: 'ignore',
      env: process.env
    });

    recordingFinished = new Promise((resolve, reject) => {
      recordingProcess.once('error', (error) => {
        console.error('Recording error:', error);
        resolve({ success: false, error: error.message });
      });

      recordingProcess.once('close', (code, signal) => {
        console.log('Main process: Recording process exited', { code, signal });
        resolve({ success: true });
      });
    });

    return { success: true, message: 'Recording started' };
  } catch (error) {
    console.error('Main process: Failed to start recording:', error);
    return { success: false, error: error.message };
  }
});

// Stop recording
ipcMain.handle('stop-recording', async () => {
  try {
    if (!recordingProcess) {
      return { success: false, error: 'No active recording' };
    }

    console.log('Main process: Stopping recording...');

    const wasKilled = recordingProcess.kill('SIGINT');
    if (!wasKilled) {
      console.warn('Main process: Recording process already stopped');
    }

    let recordingResult = { success: true };
    if (recordingFinished) {
      recordingResult = await recordingFinished;
    }

    if (!recordingResult.success) {
      recordingProcess = null;
      recordingFinished = null;
      return { success: false, error: recordingResult.error || 'Recording failed' };
    }

    // Give filesystem a brief moment to flush metadata
    await new Promise(resolve => setTimeout(resolve, 200));

    // Check if file exists and has content
    if (!fs.existsSync(recordingFile)) {
      return { success: false, error: 'Recording file not created' };
    }

    const stats = fs.statSync(recordingFile);
    console.log('Main process: Recording file size:', stats.size, 'bytes');

    if (stats.size < 1000) {
      return { success: false, error: 'Recording too short' };
    }

    recordingProcess = null;
    recordingFinished = null;
    return { success: true, file: recordingFile };

  } catch (error) {
    console.error('Main process: Failed to stop recording:', error);
    return { success: false, error: error.message };
  }
});

// Convert audio to MP3
async function convertToMp3(inputFile, outputFile) {
  const command = `"${ffmpegPath}" -i "${inputFile}" -codec:a libmp3lame -b:a 128k "${outputFile}"`;
  console.log('Main process: Converting to MP3...');
  await execPromise(command);
  console.log('Main process: Conversion complete');
  return outputFile;
}

// Handle transcription in main process
ipcMain.handle('transcribe-audio', async (event, wavFile) => {
  let mp3File;

  try {
    console.log('Main process: Transcribing file:', wavFile);

    const stats = fs.statSync(wavFile);
    console.log('Main process: WAV file size:', stats.size, 'bytes');

    // Convert to MP3
    const tempDir = os.tmpdir();
    mp3File = path.join(tempDir, `voice-buddy-${Date.now()}.mp3`);
    await convertToMp3(wavFile, mp3File);

    const mp3Buffer = fs.readFileSync(mp3File);
    console.log('Main process: MP3 size:', mp3Buffer.length, 'bytes');

    // Send to OpenAI
    const formData = new FormData();
    formData.append('file', mp3Buffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mpeg'
    });
    formData.append('model', 'whisper-1');
    formData.append('language', 'en');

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
      if (wavFile && fs.existsSync(wavFile)) fs.unlinkSync(wavFile);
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
      if (wavFile && fs.existsSync(wavFile)) fs.unlinkSync(wavFile);
      if (mp3File && fs.existsSync(mp3File)) fs.unlinkSync(mp3File);
    } catch (e) {}

    return {
      success: false,
      error: error.response?.data?.error?.message || error.message
    };
  }
});
