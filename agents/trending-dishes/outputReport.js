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

export async function outputReport() {
    try {
        console.log('Fetching raw trends and hashtag stats from Supabase...');

        const [rawTrendsResponse, hashtagStatsResponse] = await Promise.all([
            fetch(`${supabaseUrl}/rest/v1/raw_trends`, { method: 'GET', headers: supabaseHeaders }),
            fetch(`${supabaseUrl}/rest/v1/hashtag_stats`, { method: 'GET', headers: supabaseHeaders })
        ]);

        if (!rawTrendsResponse.ok || !hashtagStatsResponse.ok) {
            throw new Error('Failed to fetch data from Supabase.');
        }

        const rawTrends = await rawTrendsResponse.json();
        const hashtagStats = await hashtagStatsResponse.json();

        const trendSummary = {
            top_dishes: rawTrends.slice(0, 10),
            top_hashtags: hashtagStats.slice(0, 10),
            trend_summary: 'Desserts and seafood are trending globally.' // Example summary
        };

        console.log('Saving trend report to Supabase...');
        const saveResponse = await fetch(`${supabaseUrl}/rest/v1/trends`, {
            method: 'POST',
            headers: supabaseHeaders,
            body: JSON.stringify({
                report: trendSummary,
                created_at: new Date().toISOString()
            })
        });

        if (!saveResponse.ok) {
            throw new Error(`Failed to save trend report: ${saveResponse.statusText}`);
        }

        console.log('Trend report saved successfully.');
    } catch (error) {
        console.error('Error in outputReport:', error.message);
    }
}