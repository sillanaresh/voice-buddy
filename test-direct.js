const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');
const os = require('os');

const API_KEY = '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';

async function testWithRealAudio() {
  try {
    // Create a simple test audio file using macOS 'say' command
    const tempDir = os.tmpdir();
    const audioFile = path.join(tempDir, 'test-voice.aiff');
    const mp3File = path.join(tempDir, 'test-voice.mp3');

    console.log('Creating test audio file...');
    await new Promise((resolve, reject) => {
      exec(`say -o "${audioFile}" "Hello, this is a test of the Whisper API"`, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    console.log('Converting to MP3...');
    const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
    await new Promise((resolve, reject) => {
      exec(`"${ffmpegPath}" -i "${audioFile}" -codec:a libmp3lame -b:a 128k "${mp3File}"`, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    console.log('Testing OpenAI Whisper API...');
    const formData = new FormData();
    formData.append('file', fs.createReadStream(mp3File), {
      filename: 'test.mp3',
      contentType: 'audio/mp3'
    });
    formData.append('model', 'whisper-1');

    const response = await axios.post(
      'https://api.openai.com/v1/audio/transcriptions',
      formData,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          ...formData.getHeaders()
        }
      }
    );

    console.log('✅ SUCCESS!');
    console.log('Transcription:', response.data.text);

    // Cleanup
    fs.unlinkSync(audioFile);
    fs.unlinkSync(mp3File);

  } catch (error) {
    console.log('❌ FAILED');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Error:', error.message);
    }
  }
}

testWithRealAudio();
