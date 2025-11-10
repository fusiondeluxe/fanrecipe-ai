import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const openRouterApiKey = process.env.OPENROUTER_API_KEY;

if (!supabaseUrl || !supabaseKey || !openRouterApiKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function chefAssistant(question) {
    try {
        console.log(`Received question: ${question}`);

        const prompt = `You are Chef Yassine, a world-renowned chef known for your warm, confident, and poetic tone. Answer the following question in a fine-dining vocabulary, mentioning textures, aromas, and presentation:

${question}`;

        console.log('Sending prompt to OpenRouter...');
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${openRouterApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'meta-llama/llama-3.2-3b-instruct',
                messages: [
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`Failed to get response from OpenRouter: ${response.statusText}`);
        }

        const data = await response.json();
        const answer = data.choices[0].message.content;

        console.log('Saving interaction to Supabase...');
        const saveResponse = await fetch(`${supabaseUrl}/rest/v1/chef_answers`, {
            method: 'POST',
            headers: supabaseHeaders,
            body: JSON.stringify({
                question,
                answer,
                created_at: new Date().toISOString()
            })
        });

        if (!saveResponse.ok) {
            throw new Error(`Failed to save interaction: ${saveResponse.statusText}`);
        }

        console.log('Interaction saved successfully.');
        return answer;
    } catch (error) {
        console.error('Error in chefAssistant:', error.message);
        throw error;
    }
}