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

const audioDir = path.resolve('./media/audio');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
}

export async function generateAudio() {
    try {
        console.log('Fetching latest 5 formatted recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?limit=5`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch formatted recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        for (const recipe of recipes) {
            console.log(`Generating audio for recipe: ${recipe.title}`);
            const narrationText = `${recipe.title}. ${recipe.method}`;

            const audioResponse = await fetch('https://api.minimax.com/generate-audio', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${minimaxApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: narrationText,
                    voice: 'warm_cinematic',
                    format: 'mp3'
                })
            });

            if (!audioResponse.ok) {
                throw new Error(`Failed to generate audio: ${audioResponse.statusText}`);
            }

            const audioData = await audioResponse.buffer();
            const audioFileName = `${recipe.id}.mp3`;
            const audioFilePath = path.join(audioDir, audioFileName);

            fs.writeFileSync(audioFilePath, audioData);

            console.log(`Audio file saved: ${audioFilePath}`);

            const audioMetadata = {
                recipe_id: recipe.id,
                title: recipe.title,
                audio_url: `/media/audio/${audioFileName}`,
                duration: 0, // Replace with actual duration if available
                created_at: new Date().toISOString()
            };

            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/audio_files`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(audioMetadata)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save audio metadata: ${saveResponse.statusText}`);
            }

            console.log(`Audio metadata saved for recipe: ${recipe.title}`);
        }

        console.log('Audio generation completed for all recipes.');
    } catch (error) {
        console.error('Error in generateAudio:', error.message);
    }
}