import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function fetchTrends() {
    try {
        console.log('Fetching trending food ideas from mock APIs...');

        const mockApis = [
            'https://api.mocktiktok.com/trending',
            'https://api.mockyoutube.com/trending',
            'https://api.mockpinterest.com/trending'
        ];

        const trends = [];

        for (const api of mockApis) {
            const response = await fetch(api);

            if (!response.ok) {
                throw new Error(`Failed to fetch from ${api}: ${response.statusText}`);
            }

            const data = await response.json();
            trends.push(...data.map(item => ({
                title: item.title,
                hashtags: item.hashtags,
                source: api,
                engagement: item.engagement,
                created_at: new Date().toISOString()
            })));
        }

        const topTrends = trends.slice(0, 20);

        console.log('Saving top 20 trends to Supabase...');
        for (const trend of topTrends) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/raw_trends`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(trend)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save trend: ${saveResponse.statusText}`);
            }
        }

        console.log('Top 20 trends saved successfully.');
    } catch (error) {
        console.error('Error in fetchTrends:', error.message);
    }
}