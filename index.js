import 'dotenv/config';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get the current file's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Validate environment variables
const requiredEnvVars = ['OPENROUTER_API_KEY', 'MODEL_NAME', 'CLAUDE_SONNET_ENABLED'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
    console.error('Missing required environment variables:', missingEnvVars.join(', '));
    process.exit(1);
}

const apiKey = process.env.OPENROUTER_API_KEY;
const modelName = process.env.MODEL_NAME;
const claudeSonnetEnabled = process.env.CLAUDE_SONNET_ENABLED === 'true';

// Example function to make API request (you can customize this based on your needs)
async function makeAPIRequest(prompt) {
    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: modelName,
                messages: [
                    { role: 'user', content: prompt }
                ],
                claude_sonnet_enabled: claudeSonnetEnabled
            })
        });

        if (!response.ok) {
            throw new Error(`API request failed with status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error making API request:', error.message);
        throw error;
    }
}

// Example usage
async function main() {
    try {
        const result = await makeAPIRequest('Hello, how are you?');
        console.log('API Response:', result);
    } catch (error) {
        console.error('Main error:', error);
    }
}

main();