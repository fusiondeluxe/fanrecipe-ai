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

export async function analyzeHashtags() {
    try {
        console.log('Fetching raw trends from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/raw_trends`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch raw trends: ${response.statusText}`);
        }

        const rawTrends = await response.json();
        const hashtagCounts = {};

        rawTrends.forEach(trend => {
            const hashtags = trend.hashtags.split(', ');
            hashtags.forEach(hashtag => {
                if (!hashtagCounts[hashtag]) {
                    hashtagCounts[hashtag] = { count: 0, sources: new Set() };
                }
                hashtagCounts[hashtag].count++;
                hashtagCounts[hashtag].sources.add(trend.source);
            });
        });

        const topHashtags = Object.entries(hashtagCounts)
            .map(([hashtag, data]) => ({
                hashtag,
                frequency: data.count,
                sources: Array.from(data.sources).join(', '),
                updated_at: new Date().toISOString()
            }))
            .sort((a, b) => b.frequency - a.frequency)
            .slice(0, 10);

        console.log('Saving top hashtags to Supabase...');
        for (const hashtagStat of topHashtags) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/hashtag_stats`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(hashtagStat)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save hashtag stat: ${saveResponse.statusText}`);
            }
        }

        console.log('Top hashtags saved successfully.');
    } catch (error) {
        console.error('Error in analyzeHashtags:', error.message);
    }
}