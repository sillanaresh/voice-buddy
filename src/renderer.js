const { ipcRenderer } = require('electron');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const os = require('os');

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

    mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
      await transcribeAudio(audioBlob);

      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();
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

async function transcribeAudio(audioBlob) {
  try {
    // Convert webm to a format OpenAI accepts
    const arrayBuffer = await audioBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Save temporary file
    const tempDir = os.tmpdir();
    const tempFile = path.join(tempDir, `voice-buddy-${Date.now()}.webm`);
    fs.writeFileSync(tempFile, buffer);

    // Create form data
    const formData = new FormData();
    formData.append('file', fs.createReadStream(tempFile));
    formData.append('model', selectedModel);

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

    // Clean up temp file
    fs.unlinkSync(tempFile);

    // Display transcript
    const transcript = response.data.text;
    displayTranscript(transcript);

  } catch (error) {
    console.error('Transcription error:', error);
    let errorMsg = 'Failed to transcribe audio.';

    if (error.response) {
      if (error.response.status === 401) {
        errorMsg = 'API key invalid. Please check configuration.';
      } else if (error.response.status === 429) {
        errorMsg = 'API rate limit reached. Please try again later.';
      }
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
