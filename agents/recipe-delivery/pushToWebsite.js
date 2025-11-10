import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const websiteApiUrl = process.env.WEBSITE_API_URL; // Replace with your website API URL

if (!supabaseUrl || !supabaseKey || !websiteApiUrl) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function pushToWebsite() {
    try {
        console.log('Fetching formatted recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch formatted recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        console.log('Publishing recipes to the website...');
        for (const recipe of recipes) {
            const publishResponse = await fetch(`${websiteApiUrl}/recipes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    title: recipe.title,
                    content: recipe.html_content
                })
            });

            if (!publishResponse.ok) {
                throw new Error(`Failed to publish recipe: ${publishResponse.statusText}`);
            }

            const updateResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?id=eq.${recipe.id}`, {
                method: 'PATCH',
                headers: supabaseHeaders,
                body: JSON.stringify({ published: true })
            });

            if (!updateResponse.ok) {
                throw new Error(`Failed to update recipe status: ${updateResponse.statusText}`);
            }
        }

        console.log('Recipes published and marked as published successfully.');
    } catch (error) {
        console.error('Error in pushToWebsite:', error.message);
    }
}