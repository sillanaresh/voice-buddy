const { ipcRenderer } = require('electron');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const { promisify } = require('util');
const execPromise = promisify(exec);
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

console.log('=== VoiceBuddy Renderer Loaded - Version with Buffer Fix ===');
console.log('FFmpeg path:', ffmpegPath);

let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let selectedModel = 'whisper-1';

// OpenAI API configuration
const OPENAI_API_KEY = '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';

async function closeWindow() {
  await ipcRenderer.invoke('hide-window');
}

function selectModel(model) {
  selectedModel = model;
  document.querySelectorAll('.model-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
}

async function toggleRecording() {
  if (!isRecording) {
    await startRecording();
  } else {
    await stopRecording();
  }
}

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    // Reset UI
    document.getElementById('transcriptArea').classList.remove('visible');
    document.getElementById('error').textContent = '';
    audioChunks = [];

    // Try to use the best available audio format
    let mimeType = 'audio/webm';
    if (MediaRecorder.isTypeSupported('audio/mp4')) {
      mimeType = 'audio/mp4';
    } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      mimeType = 'audio/webm;codecs=opus';
    }

    console.log('Using audio format:', mimeType);
    mediaRecorder = new MediaRecorder(stream, { mimeType: mimeType });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: mimeType });
      await transcribeAudio(audioBlob, mimeType);

      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };

    // Start recording with timeslice to ensure data is captured
    mediaRecorder.start(100); // Capture data every 100ms
    isRecording = true;

    // Update UI
    document.getElementById('recordBtn').classList.add('recording');
    document.getElementById('recordBtn').textContent = 'Stop Recording';
    document.getElementById('status').textContent = 'Recording...';
    document.getElementById('status').classList.add('recording');

  } catch (error) {
    console.error('Error starting recording:', error);
    showError('Microphone access denied. Please enable in System Preferences.');
  }
}

async function stopRecording() {
  if (mediaRecorder && isRecording) {
    mediaRecorder.stop();
    isRecording = false;

    // Update UI
    document.getElementById('recordBtn').classList.remove('recording');
    document.getElementById('recordBtn').textContent = 'Start Recording';
    document.getElementById('status').textContent = 'Transcribing...';
    document.getElementById('status').classList.remove('recording');
  }
}

async function convertToMp3(inputFile, outputFile) {
  try {
    const command = `"${ffmpegPath}" -i "${inputFile}" -codec:a libmp3lame -b:a 128k "${outputFile}"`;
    console.log('Running ffmpeg conversion...');
    await execPromise(command);
    console.log('Audio conversion complete');
    return outputFile;
  } catch (error) {
    console.error('Conversion error:', error);
    throw new Error('Failed to convert audio to MP3: ' + error.message);
  }
}

async function transcribeAudio(audioBlob, mimeType) {
  let tempFile;
  let mp3File;

  try {
    // Get file extension from mime type
    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const arrayBuffer = await audioBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Save temporary file
    const tempDir = os.tmpdir();
    tempFile = path.join(tempDir, `voice-buddy-${Date.now()}.${extension}`);
    fs.writeFileSync(tempFile, buffer);

    console.log('Audio file saved:', tempFile);
    console.log('File size:', buffer.length, 'bytes');
    console.log('Mime type:', mimeType);
    console.log('Selected model:', selectedModel);

    // Check if audio file is too small (likely empty or corrupted)
    if (buffer.length < 2000) {
      throw new Error('Recording too short or empty. Please record for at least 1-2 seconds.');
    }

    // Convert to MP3 for better OpenAI compatibility
    mp3File = path.join(tempDir, `voice-buddy-${Date.now()}.mp3`);
    console.log('Converting audio to MP3...');
    await convertToMp3(tempFile, mp3File);

    // Check converted file size
    const mp3Stats = fs.statSync(mp3File);
    console.log('MP3 file size:', mp3Stats.size, 'bytes');

    // Read MP3 file into buffer (fs.createReadStream doesn't work well in Electron)
    const mp3Buffer = fs.readFileSync(mp3File);
    console.log('MP3 buffer size:', mp3Buffer.length, 'bytes');

    // Create form data with MP3 buffer
    const formData = new FormData();
    formData.append('file', mp3Buffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mpeg'
    });
    formData.append('model', 'whisper-1');

    console.log('Sending request to OpenAI...');

    // Call OpenAI Whisper API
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

    console.log('Transcription successful!');

    // Clean up temp files
    try {
      if (tempFile && fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      if (mp3File && fs.existsSync(mp3File)) fs.unlinkSync(mp3File);
    } catch (e) {
      console.log('Could not delete temp files:', e.message);
    }

    // Display transcript
    const transcript = response.data.text;
    displayTranscript(transcript);

  } catch (error) {
    console.error('Transcription error details:', error);
    let errorMsg = 'Failed to transcribe audio.';

    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);

      if (error.response.status === 401) {
        errorMsg = 'API key invalid. Please check configuration.';
      } else if (error.response.status === 429) {
        errorMsg = 'API rate limit reached. Please try again later.';
      } else if (error.response.status === 400) {
        errorMsg = 'Invalid audio format. ' + (error.response.data?.error?.message || '');
      } else {
        errorMsg = `Error ${error.response.status}: ` + (error.response.data?.error?.message || 'Unknown error');
      }
    } else if (error.request) {
      console.error('No response received');
      errorMsg = 'Network error. Check your internet connection.';
    } else {
      console.error('Error message:', error.message);
      errorMsg = 'Error: ' + error.message;
    }

    showError(errorMsg);
    document.getElementById('status').textContent = 'Ready to record';
  }
}

function displayTranscript(text) {
  document.getElementById('transcriptText').textContent = text;
  document.getElementById('transcriptArea').classList.add('visible');
  document.getElementById('status').textContent = 'Transcription complete!';

  // Auto-copy to clipboard
  copyToClipboard();
}

async function copyToClipboard() {
  const text = document.getElementById('transcriptText').textContent;
  if (text) {
    await ipcRenderer.invoke('copy-to-clipboard', text);

    // Update button
    const btn = document.getElementById('copyBtn');
    const originalText = btn.textContent;
    btn.textContent = 'Copied!';
    btn.classList.add('copied');

    setTimeout(() => {
      btn.textContent = originalText;
      btn.classList.remove('copied');
    }, 2000);
  }
}

function showError(message) {
  document.getElementById('error').textContent = message;
  document.getElementById('status').textContent = 'Ready to record';
}
