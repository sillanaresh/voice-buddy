const axios = require('axios');

const API_KEY = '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';

async function testAPIKey() {
  try {
    console.log('Testing OpenAI API key...');
    const response = await axios.get(
      'https://api.openai.com/v1/models',
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`
        }
      }
    );
    console.log('✅ API key is valid!');
    console.log('Available models:', response.data.data.filter(m => m.id.includes('whisper')).map(m => m.id));
  } catch (error) {
    console.log('❌ API key test failed:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error:', error.response.data);
    } else {
      console.log('Error:', error.message);
    }
  }
}

testAPIKey();
