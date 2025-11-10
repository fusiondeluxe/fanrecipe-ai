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

export async function suggestNextMoves() {
    try {
        console.log('Fetching strategy explanations from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/strategy_explanations`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch strategy explanations: ${response.statusText}`);
        }

        const explanations = await response.json();
        const keywordCounts = {};

        explanations.forEach(entry => {
            const keywords = entry.keywords.split(', ');
            keywords.forEach(keyword => {
                keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
            });
        });

        const sortedKeywords = Object.entries(keywordCounts).sort((a, b) => b[1] - a[1]);
        const topKeywords = sortedKeywords.slice(0, 3).map(([keyword]) => keyword);

        const recommendations = topKeywords.map(keyword => ({
            title: `Create a new dish related to ${keyword}`,
            reason: `This keyword appeared frequently in high-performing posts.`,
            timestamp: new Date().toISOString()
        }));

        console.log('Saving recommendations to Supabase...');
        for (const recommendation of recommendations) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/recommendations`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(recommendation)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save recommendation: ${saveResponse.statusText}`);
            }
        }

        console.log('Recommendations saved successfully.');
    } catch (error) {
        console.error('Error in suggestNextMoves:', error.message);
    }
}