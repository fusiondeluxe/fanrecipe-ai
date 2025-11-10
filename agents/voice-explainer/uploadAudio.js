import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const platformApiUrl = process.env.PLATFORM_API_URL; // Replace with actual platform API URL

if (!supabaseUrl || !supabaseKey || !platformApiUrl) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function uploadAudio() {
    try {
        console.log('Fetching audio entries from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/audio_files`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch audio files: ${response.statusText}`);
        }

        const audioFiles = await response.json();

        for (const audio of audioFiles) {
            console.log(`Uploading audio for recipe: ${audio.title}`);

            const uploadResponse = await fetch(`${platformApiUrl}/upload`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    title: audio.title,
                    audio_url: audio.audio_url
                })
            });

            if (!uploadResponse.ok) {
                throw new Error(`Failed to upload audio: ${uploadResponse.statusText}`);
            }

            const updateResponse = await fetch(`${supabaseUrl}/rest/v1/audio_files?id=eq.${audio.recipe_id}`, {
                method: 'PATCH',
                headers: supabaseHeaders,
                body: JSON.stringify({ upload_status: 'completed' })
            });

            if (!updateResponse.ok) {
                throw new Error(`Failed to update upload status: ${updateResponse.statusText}`);
            }

            console.log(`Audio upload completed for recipe: ${audio.title}`);
        }

        console.log('All audio files uploaded successfully.');
    } catch (error) {
        console.error('Error in uploadAudio:', error.message);
    }
}