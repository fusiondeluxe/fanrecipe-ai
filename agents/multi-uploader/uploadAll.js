import 'dotenv/config';
import fetch from 'node-fetch';
import { postToPinterest } from '../pinterest/postToPinterest.js';
import { uploadShort } from '../youtube-shorts/uploadShort.js';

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

export async function uploadAll() {
    try {
        console.log('Fetching recently formatted recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?published=eq.true`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch formatted recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        for (const recipe of recipes) {
            console.log(`Processing recipe: ${recipe.title}`);

            const distributionStatus = {
                recipe_id: recipe.id,
                pinterest_status: 'pending',
                youtube_status: 'pending',
                tiktok_status: 'skipped', // Placeholder for future implementation
                instagram_status: 'skipped', // Placeholder for future implementation
                created_at: new Date().toISOString()
            };

            try {
                console.log('Uploading to Pinterest...');
                await postToPinterest();
                distributionStatus.pinterest_status = 'success';
                console.log('✅ Uploaded to Pinterest');
            } catch (error) {
                distributionStatus.pinterest_status = 'fail';
                console.error('⚠️ Pinterest upload failed:', error.message);
            }

            try {
                console.log('Uploading to YouTube Shorts...');
                await uploadShort();
                distributionStatus.youtube_status = 'success';
                console.log('✅ Uploaded to YouTube Shorts');
            } catch (error) {
                distributionStatus.youtube_status = 'fail';
                console.error('⚠️ YouTube Shorts upload failed:', error.message);
            }

            console.log('Saving distribution status to Supabase...');
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/distribution`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(distributionStatus)
            });

            if (!saveResponse.ok) {
                console.error(`Failed to save distribution status: ${saveResponse.statusText}`);
                continue;
            }

            console.log(`Distribution status saved for recipe: ${recipe.title}`);

            // Delay to handle rate limits
            await new Promise(resolve => setTimeout(resolve, 2000));
        }

        console.log('All recipes processed for multi-platform upload.');
    } catch (error) {
        console.error('Error in uploadAll:', error.message);
    }
}