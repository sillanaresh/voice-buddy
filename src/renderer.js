const { ipcRenderer } = require('electron');

console.log('=== VoiceBuddy Renderer Loaded - Main Process Transcription ===');

let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let selectedModel = 'whisper-1';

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
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        sampleRate: 44100
      }
    });

    console.log('Microphone stream obtained');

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
    mediaRecorder = new MediaRecorder(stream, {
      mimeType: mimeType,
      audioBitsPerSecond: 128000
    });

    mediaRecorder.ondataavailable = (event) => {
      console.log('Audio data chunk received, size:', event.data.size);
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      console.log('Recording stopped. Total chunks:', audioChunks.length);
      const audioBlob = new Blob(audioChunks, { type: mimeType });
      console.log('Audio blob size:', audioBlob.size, 'bytes');
      await transcribeAudio(audioBlob, mimeType);

      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };

    // Start recording with timeslice to ensure data is captured
    mediaRecorder.start(100); // Capture data every 100ms
    isRecording = true;
    console.log('Recording started');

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

async function transcribeAudio(audioBlob, mimeType) {
  try {
    console.log('Renderer: Preparing audio for transcription');

    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioData = Array.from(new Uint8Array(arrayBuffer));

    console.log('Renderer: Audio size:', audioData.length, 'bytes');
    console.log('Renderer: Calling main process for transcription...');

    // Call main process to handle transcription (more reliable)
    const result = await ipcRenderer.invoke('transcribe-audio', audioData, mimeType);

    if (result.success) {
      console.log('Renderer: Transcription successful!');
      displayTranscript(result.text);
    } else {
      console.error('Renderer: Transcription failed:', result.error);
      showError('Transcription failed: ' + result.error);
      document.getElementById('status').textContent = 'Ready to record';
    }

  } catch (error) {
    console.error('Renderer: Error:', error);
    showError('Error: ' + error.message);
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
