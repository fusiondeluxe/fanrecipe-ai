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

export async function generatePrompt() {
    try {
        console.log('Fetching upcoming dishes from Supabase...');

        const recommendationsResponse = await fetch(`${supabaseUrl}/rest/v1/recommendations`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        const scheduleResponse = await fetch(`${supabaseUrl}/rest/v1/schedule`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!recommendationsResponse.ok || !scheduleResponse.ok) {
            throw new Error('Failed to fetch upcoming dishes from Supabase.');
        }

        const recommendations = await recommendationsResponse.json();
        const schedule = await scheduleResponse.json();

        const upcomingDishes = [...recommendations, ...schedule];

        console.log('Generating AI prompts for upcoming dishes...');

        const prompts = upcomingDishes.map(dish => {
            return {
                dish_name: dish.name,
                prompt: `Generate a haute gastronomy style content for the dish "${dish.name}". Focus on luxury presentation, vibrant colors, and intricate details. Include the following ingredients: ${dish.ingredients.join(', ')}. Highlight the cuisine: ${dish.cuisine}.`,
                created_at: new Date().toISOString()
            };
        });

        console.log('Saving prompts to Supabase...');
        for (const prompt of prompts) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/prompts`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(prompt)
            });

            if (!saveResponse.ok) {
                console.error(`Failed to save prompt for dish ${prompt.dish_name}: ${saveResponse.statusText}`);
            }
        }

        console.log('✅ Prompts saved to database.');
    } catch (error) {
        console.error('Error in generatePrompt:', error.message);
    }
}