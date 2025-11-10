import 'dotenv/config';

const gemma2bApiKey = process.env.GEMMA_2B_API_KEY;

if (!gemma2bApiKey) {
    console.error('Missing GEMMA_2B_API_KEY in environment variables.');
    process.exit(1);
}

const gemma2bApiUrl = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Generate light, fast, multilingual content using the Google Gemma 3n 2B API.
 * @param {string} prompt - The prompt for the API.
 * @returns {Promise<object>} - The API response.
 */
export async function generateLightContent(prompt) {
    try {
        const response = await fetch(gemma2bApiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${gemma2bApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'google-gemma-3n-2b',
                messages: [
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`API request failed with status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error generating light content:', error.message);
        throw error;
    }
}