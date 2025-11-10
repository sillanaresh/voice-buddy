const { ipcRenderer } = require('electron');

console.log('=== VoiceBuddy Renderer Loaded - Sox Recording ===');

let isRecording = false;
let selectedModel = 'whisper-1';
let transcriptScrollInitialized = false;

async function closeWindow() {
  await ipcRenderer.invoke('hide-window');
}

function selectModel(event, model) {
  selectedModel = model;
  document.querySelectorAll('.model-btn').forEach(btn => btn.classList.remove('active'));
  if (event?.currentTarget) {
    event.currentTarget.classList.add('active');
  }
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
    console.log('Renderer: Starting sox recording...');

    // Reset UI
    const transcriptCard = document.getElementById('transcriptCard');
    if (transcriptCard) {
      transcriptCard.classList.remove('visible');
    }
    document.getElementById('error').textContent = '';

    // Start recording in main process using sox
    const result = await ipcRenderer.invoke('start-recording');

    if (!result.success) {
      showError('Failed to start recording: ' + result.error);
      return;
    }

    isRecording = true;
    console.log('Renderer: Recording started');

    // Update UI
    document.getElementById('recordBtn').classList.add('recording');
    document.getElementById('recordBtn').textContent = 'Stop Recording';
    document.getElementById('status').textContent = 'Recording...';
    document.getElementById('status').classList.add('recording');

  } catch (error) {
    console.error('Error starting recording:', error);
    showError('Failed to start recording: ' + error.message);
  }
}

async function stopRecording() {
  if (!isRecording) return;

  try {
    console.log('Renderer: Stopping recording...');
    isRecording = false;

    // Update UI
    document.getElementById('recordBtn').classList.remove('recording');
    document.getElementById('recordBtn').textContent = 'Start Recording';
    document.getElementById('status').textContent = 'Processing...';
    document.getElementById('status').classList.remove('recording');

    // Stop recording in main process
    const result = await ipcRenderer.invoke('stop-recording');

    if (!result.success) {
      showError('Failed to stop recording: ' + result.error);
      document.getElementById('status').textContent = 'Ready to record';
      return;
    }

    console.log('Renderer: Recording stopped, transcribing...');
    document.getElementById('status').textContent = 'Transcribing...';

    // Transcribe the audio file
    const transcribeResult = await ipcRenderer.invoke('transcribe-audio', result.file);

    if (transcribeResult.success) {
      console.log('Renderer: Transcription successful!');
      displayTranscript(transcribeResult.text);
    } else {
      console.error('Renderer: Transcription failed:', transcribeResult.error);
      showError('Transcription failed: ' + transcribeResult.error);
      document.getElementById('status').textContent = 'Ready to record';
    }

  } catch (error) {
    console.error('Renderer: Error:', error);
    showError('Error: ' + error.message);
    document.getElementById('status').textContent = 'Ready to record';
  }
}

function displayTranscript(text) {
  const textEl = document.getElementById('transcriptText');
  const card = document.getElementById('transcriptCard');
  const copyBtn = document.getElementById('copyBtn');
  initializeTranscriptScroll();

  if (!textEl || !card || !copyBtn) return;

  textEl.textContent = text;
  const bodyEl = document.getElementById('transcriptBody');
  if (bodyEl) {
    bodyEl.scrollTop = 0;
  }
  card.classList.add('visible');
  copyBtn.classList.remove('copied');
  copyBtn.setAttribute('aria-label', 'Copy transcript');
  copyBtn.setAttribute('title', 'Copy transcript');
  document.getElementById('status').textContent = 'Transcription complete!';
}

async function copyToClipboard() {
  const text = document.getElementById('transcriptText').textContent;
  if (text) {
    await ipcRenderer.invoke('copy-to-clipboard', text);

    // Update button
    const btn = document.getElementById('copyBtn');
    const originalLabel = btn.getAttribute('aria-label') || 'Copy transcript';
    const originalTitle = btn.getAttribute('title') || 'Copy transcript';
    btn.setAttribute('aria-label', 'Copied!');
    btn.setAttribute('title', 'Copied!');
    btn.classList.add('copied');

    setTimeout(() => {
      btn.setAttribute('aria-label', originalLabel);
      btn.setAttribute('title', originalTitle);
      btn.classList.remove('copied');
    }, 2000);
  }
}

function showError(message) {
  document.getElementById('error').textContent = message;
  document.getElementById('status').textContent = 'Ready to record';
}

function initializeTranscriptScroll() {
  if (transcriptScrollInitialized) return;
  const bodyEl = document.getElementById('transcriptBody');
  if (!bodyEl) return;

  bodyEl.addEventListener('wheel', (event) => {
    bodyEl.scrollTop += event.deltaY;
    event.preventDefault();
  }, { passive: false });

  let touchStartY = null;

  bodyEl.addEventListener('touchstart', (event) => {
    if (event.touches.length === 1) {
      touchStartY = event.touches[0].clientY;
    }
  }, { passive: true });

  bodyEl.addEventListener('touchmove', (event) => {
    if (touchStartY === null) return;
    const currentY = event.touches[0].clientY;
    const deltaY = touchStartY - currentY;
    bodyEl.scrollTop += deltaY;
    touchStartY = currentY;
    event.preventDefault();
  }, { passive: false });

  bodyEl.addEventListener('touchend', () => {
    touchStartY = null;
  });

  transcriptScrollInitialized = true;
}
