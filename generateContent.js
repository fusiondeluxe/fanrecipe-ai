import 'dotenv/config';

const gemmaApiKey = process.env.GEMMA_API_KEY;

if (!gemmaApiKey) {
    console.error('Missing GEMMA_API_KEY in environment variables.');
    process.exit(1);
}

const gemmaApiUrl = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Generate long-form culinary content using the Google Gemma 3n 4B API.
 * @param {string} prompt - The prompt for the API.
 * @returns {Promise<object>} - The API response.
 */
export async function generateCulinaryContent(prompt) {
    try {
        const response = await fetch(gemmaApiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${gemmaApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'google-gemma-3n-4b',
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
        console.error('Error generating culinary content:', error.message);
        throw error;
    }
}