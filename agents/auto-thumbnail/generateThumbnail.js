import 'dotenv/config';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const minimaxApiKey = process.env.MINIMAX_API_KEY;

if (!supabaseUrl || !supabaseKey || !minimaxApiKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

const thumbnailsDir = path.resolve('./media/thumbnails');
if (!fs.existsSync(thumbnailsDir)) {
    fs.mkdirSync(thumbnailsDir, { recursive: true });
}

export async function generateThumbnail() {
    try {
        console.log('Fetching latest published recipes from Supabase...');
        const recipesResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?published=eq.true&order=created_at.desc`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!recipesResponse.ok) {
            throw new Error(`Failed to fetch recipes: ${recipesResponse.statusText}`);
        }

        const recipes = await recipesResponse.json();

        for (const recipe of recipes) {
            try {
                console.log(`Generating thumbnail for ${recipe.title}...`);
                const imageResponse = await fetch('https://api.minimax.com/generate-image', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${minimaxApiKey}`
                    },
                    body: JSON.stringify({
                        prompt: `Cinematic food thumbnail of ${recipe.title} with luxury text overlay. Font: Playfair Display, white text, shadow, red accent (#C8102E).`,
                        aspect_ratio: '16:9'
                    })
                });

                if (!imageResponse.ok) {
                    throw new Error(`Failed to generate image: ${imageResponse.statusText}`);
                }

                const imageBuffer = await imageResponse.buffer();
                const imagePath = path.join(thumbnailsDir, `${recipe.id}.jpg`);
                fs.writeFileSync(imagePath, imageBuffer);

                console.log(`🖼️ Generated thumbnail for ${recipe.title}`);

                console.log('Uploading thumbnail to Supabase Storage...');
                const uploadResponse = await fetch(`${supabaseUrl}/storage/v1/object/thumbnails/${recipe.id}.jpg`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${supabaseKey}`,
                        'Content-Type': 'image/jpeg'
                    },
                    body: imageBuffer
                });

                if (!uploadResponse.ok) {
                    throw new Error(`Failed to upload thumbnail: ${uploadResponse.statusText}`);
                }

                console.log('✅ Uploaded to Supabase Storage');

                const imageUrl = `${supabaseUrl}/storage/v1/object/public/thumbnails/${recipe.id}.jpg`;

                console.log('Recording thumbnail details in Supabase...');
                const logResponse = await fetch(`${supabaseUrl}/rest/v1/thumbnails`, {
                    method: 'POST',
                    headers: supabaseHeaders,
                    body: JSON.stringify({
                        recipe_id: recipe.id,
                        image_url: imageUrl,
                        title: recipe.title,
                        created_at: new Date().toISOString()
                    })
                });

                if (!logResponse.ok) {
                    throw new Error(`Failed to log thumbnail: ${logResponse.statusText}`);
                }

                console.log(`Thumbnail details recorded for ${recipe.title}`);
            } catch (error) {
                console.error(`Error processing recipe ${recipe.title}:`, error.message);
            }
        }
    } catch (error) {
        console.error('Error in generateThumbnail:', error.message);
    }
}