const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const API_KEY = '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';

async function testFormData() {
  try {
    // Use the MP3 file we created earlier
    const mp3File = '/var/folders/l2/_2wtgt4j4lx_g_nddfmfpdtc0000gp/T/test-voice.mp3';

    if (!fs.existsSync(mp3File)) {
      console.log('Test file does not exist. Run test-direct.js first.');
      return;
    }

    console.log('Testing with FormData (mimicking app behavior)...');

    const formData = new FormData();
    formData.append('file', fs.createReadStream(mp3File), {
      filename: 'audio.mp3',
      contentType: 'audio/mp3'
    });
    formData.append('model', 'whisper-1');

    console.log('Sending request...');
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

testFormData();
