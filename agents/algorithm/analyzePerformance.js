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

export async function analyzePerformance() {
    try {
        console.log('Fetching posts from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/posts`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch posts: ${response.statusText}`);
        }

        const posts = await response.json();
        const analytics = posts.map(post => {
            const engagementScore = (post.views * 0.5) + (post.likes * 2) + (post.shares * 3);
            return {
                post_id: post.id,
                title: post.title,
                engagement_score: engagementScore,
                created_at: new Date().toISOString()
            };
        }).sort((a, b) => b.engagement_score - a.engagement_score).slice(0, 10);

        console.log('Saving top 10 posts to analytics...');
        for (const entry of analytics) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/analytics`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(entry)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save analytics: ${saveResponse.statusText}`);
            }
        }

        console.log('Top 10 posts saved successfully.');
    } catch (error) {
        console.error('Error in analyzePerformance:', error.message);
    }
}