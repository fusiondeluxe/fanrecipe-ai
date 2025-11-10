import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function analyzeAudience() {
    try {
        console.log('Fetching engagement data from Supabase...');

        const postsResponse = await fetch(`${supabaseUrl}/rest/v1/posts`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const analyticsResponse = await fetch(`${supabaseUrl}/rest/v1/analytics`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const emailStatsResponse = await fetch(`${supabaseUrl}/rest/v1/email_stats`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const distributionResponse = await fetch(`${supabaseUrl}/rest/v1/distribution`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!postsResponse.ok || !analyticsResponse.ok || !emailStatsResponse.ok || !distributionResponse.ok) {
            throw new Error('Failed to fetch engagement data from Supabase.');
        }

        const posts = await postsResponse.json();
        const analytics = await analyticsResponse.json();
        const emailStats = await emailStatsResponse.json();
        const distribution = await distributionResponse.json();

        console.log('Analyzing audience preferences...');

        const categoryMetrics = {};
        const cuisineMetrics = {};
        const ingredientMetrics = {};

        posts.forEach(post => {
            const { category, cuisine, ingredients, views, likes, shares } = post;

            categoryMetrics[category] = (categoryMetrics[category] || 0) + views + likes + shares;
            cuisineMetrics[cuisine] = (cuisineMetrics[cuisine] || 0) + views + likes + shares;

            ingredients.forEach(ingredient => {
                ingredientMetrics[ingredient] = (ingredientMetrics[ingredient] || 0) + views + likes + shares;
            });
        });

        const emailClickRates = emailStats.reduce((sum, stat) => sum + stat.click_rate, 0) / emailStats.length;

        const audienceSegments = {
            desserts_lovers: categoryMetrics['Desserts'] || 0,
            vegan_audience: categoryMetrics['Vegan'] || 0,
            fusion_interest: cuisineMetrics['Fusion'] || 0,
            healthy_eaters: categoryMetrics['Healthy'] || 0,
            experimental_foodies: ingredientMetrics['Truffle'] || 0
        };

        const totalEngagement = Object.values(audienceSegments).reduce((sum, value) => sum + value, 0);

        const audienceInsights = Object.keys(audienceSegments).map(segment => ({
            segment,
            percentage: ((audienceSegments[segment] / totalEngagement) * 100).toFixed(2),
            top_keywords: Object.keys(ingredientMetrics).slice(0, 3),
            updated_at: new Date().toISOString()
        }));

        console.log('👥 Audience insights:', audienceInsights);

        console.log('Saving insights to Supabase...');
        for (const insight of audienceInsights) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/audience_insights`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(insight)
            });

            if (!saveResponse.ok) {
                console.error(`Failed to save insight for segment ${insight.segment}: ${saveResponse.statusText}`);
            }
        }

        console.log('✅ Insights saved to database.');
    } catch (error) {
        console.error('Error in analyzeAudience:', error.message);
    }
}