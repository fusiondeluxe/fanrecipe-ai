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

export async function explainContentStrategy() {
    try {
        console.log('Fetching top 10 analytics from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/analytics`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch analytics: ${response.statusText}`);
        }

        const analytics = await response.json();
        for (const entry of analytics) {
            const prompt = `Analyze the following post and explain why it performed well: ${entry.title}`;
            const llmResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${openRouterApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'google-gemma-3n-4b',
                    messages: [
                        { role: 'user', content: prompt }
                    ]
                })
            });

            if (!llmResponse.ok) {
                throw new Error(`Failed to generate explanation: ${llmResponse.statusText}`);
            }

            const llmData = await llmResponse.json();
            const explanation = llmData.choices[0].message.content;

            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/strategy_explanations`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify({
                    post_id: entry.post_id,
                    explanation,
                    keywords: 'example, keywords', // Replace with actual keyword extraction logic
                    created_at: new Date().toISOString()
                })
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save strategy explanation: ${saveResponse.statusText}`);
            }
        }

        console.log('Strategy explanations saved successfully.');
    } catch (error) {
        console.error('Error in explainContentStrategy:', error.message);
    }
}