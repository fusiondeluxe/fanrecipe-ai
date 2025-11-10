import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const frontendApiUrl = process.env.FRONTEND_API_URL;

if (!supabaseUrl || !supabaseKey || !frontendApiUrl) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function updateWebsite() {
    try {
        console.log('Fetching new or updated content from Supabase...');

        const recipesResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?synced=eq.false`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const translationsResponse = await fetch(`${supabaseUrl}/rest/v1/translations?synced=eq.false`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const thumbnailsResponse = await fetch(`${supabaseUrl}/rest/v1/thumbnails?synced=eq.false`, {
            method: 'GET',
            headers: supabaseHeaders
        });
        const audioFilesResponse = await fetch(`${supabaseUrl}/rest/v1/audio_files?synced=eq.false`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!recipesResponse.ok || !translationsResponse.ok || !thumbnailsResponse.ok || !audioFilesResponse.ok) {
            throw new Error('Failed to fetch content from Supabase.');
        }

        const recipes = await recipesResponse.json();
        const translations = await translationsResponse.json();
        const thumbnails = await thumbnailsResponse.json();
        const audioFiles = await audioFilesResponse.json();

        const posts = recipes.map(recipe => {
            const translation = translations.find(t => t.recipe_id === recipe.id) || {};
            const thumbnail = thumbnails.find(t => t.recipe_id === recipe.id) || {};
            const audio = audioFiles.find(a => a.recipe_id === recipe.id) || {};

            return {
                title: translation.title || recipe.title,
                html: translation.html || recipe.html,
                thumbnail: thumbnail.image_url || '',
                audio_url: audio.audio_url || '',
                language: translation.language || 'en',
                published_at: recipe.published_at
            };
        });

        console.log(`Preparing to sync ${posts.length} posts to the website...`);

        const syncResponse = await fetch(`${frontendApiUrl}/api/sync`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(posts)
        });

        if (!syncResponse.ok) {
            throw new Error(`Failed to sync posts to the website: ${syncResponse.statusText}`);
        }

        console.log('💻 Synced posts to FanRecipe.com');

        console.log('Marking entries as synced in Supabase...');
        for (const recipe of recipes) {
            const logResponse = await fetch(`${supabaseUrl}/rest/v1/website_logs`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify({
                    recipe_id: recipe.id,
                    synced: true,
                    synced_at: new Date().toISOString()
                })
            });

            if (!logResponse.ok) {
                console.error(`Failed to log sync for recipe ID ${recipe.id}: ${logResponse.statusText}`);
            }
        }

        console.log('✅ Website updated successfully.');
    } catch (error) {
        console.error('Error in updateWebsite:', error.message);
    }
}