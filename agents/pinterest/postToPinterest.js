import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const pinterestAccessToken = process.env.PINTEREST_ACCESS_TOKEN;

if (!supabaseUrl || !supabaseKey || !pinterestAccessToken) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function postToPinterest() {
    try {
        console.log('Fetching latest published recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?published=eq.true`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch published recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        for (const recipe of recipes) {
            console.log(`Uploading recipe to Pinterest: ${recipe.title}`);

            const hashtagsResponse = await fetch(`${supabaseUrl}/rest/v1/hashtag_stats`, {
                method: 'GET',
                headers: supabaseHeaders
            });

            if (!hashtagsResponse.ok) {
                throw new Error(`Failed to fetch hashtags: ${hashtagsResponse.statusText}`);
            }

            const hashtagsData = await hashtagsResponse.json();
            const hashtags = hashtagsData.map(tag => `#${tag.hashtag}`).join(' ');

            const pinData = {
                board: 'FanRecipe Dishes', // Replace with actual board name
                note: recipe.title,
                link: `https://fanrecipe.com/recipes/${recipe.id}`,
                image_url: recipe.image_url,
                hashtags
            };

            const pinterestResponse = await fetch('https://api.pinterest.com/v1/pins/', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${pinterestAccessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(pinData)
            });

            if (!pinterestResponse.ok) {
                console.error(`Failed to upload to Pinterest: ${pinterestResponse.statusText}`);
                continue;
            }

            const pinResult = await pinterestResponse.json();

            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/pinterest_posts`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify({
                    recipe_id: recipe.id,
                    pin_id: pinResult.id,
                    title: recipe.title,
                    hashtags,
                    url: pinData.link,
                    status: 'Uploaded',
                    created_at: new Date().toISOString()
                })
            });

            if (!saveResponse.ok) {
                console.error(`Failed to save Pinterest post: ${saveResponse.statusText}`);
                continue;
            }

            console.log(`Uploaded recipe to Pinterest: ${recipe.title}`);

            // Delay to handle API rate limits
            await new Promise(resolve => setTimeout(resolve, 2000));
        }

        console.log('All recipes processed for Pinterest.');
    } catch (error) {
        console.error('Error in postToPinterest:', error.message);
    }
}