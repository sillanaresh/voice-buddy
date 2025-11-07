const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const API_KEY = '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';

async function testActualFile() {
  try {
    // Test with the actual MP3 file from the app
    const mp3File = '/var/folders/l2/_2wtgt4j4lx_g_nddfmfpdtc0000gp/T/voice-buddy-1762496885680.mp3';

    console.log('Testing with actual app-generated MP3 file...');
    console.log('File:', mp3File);
    console.log('File exists:', fs.existsSync(mp3File));
    console.log('File size:', fs.statSync(mp3File).size, 'bytes');

    const formData = new FormData();
    formData.append('file', fs.createReadStream(mp3File), {
      filename: 'audio.mp3',
      contentType: 'audio/mp3'
    });
    formData.append('model', 'whisper-1');

    console.log('Sending request to OpenAI...');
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

testActualFile();
