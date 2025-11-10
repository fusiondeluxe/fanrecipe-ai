import 'dotenv/config';

const arliAiApiKey = process.env.ARLIAI_API_KEY;

if (!arliAiApiKey) {
    console.error('Missing ARLIAI_API_KEY in environment variables.');
    process.exit(1);
}

const arliAiApiUrl = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Generate creative, engaging short-form content using the ArliAI QwQ 32B RpR v1 API.
 * @param {string} prompt - The prompt for the API.
 * @returns {Promise<object>} - The API response.
 */
export async function generateShortContent(prompt) {
    try {
        const response = await fetch(arliAiApiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${arliAiApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'arliai/qwq-32b-rpr-v1',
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
        console.error('Error generating short content:', error.message);
        throw error;
    }
}