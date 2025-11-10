import 'dotenv/config';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const youtubeClientId = process.env.YOUTUBE_CLIENT_ID;
const youtubeClientSecret = process.env.YOUTUBE_CLIENT_SECRET;
const youtubeRefreshToken = process.env.YOUTUBE_REFRESH_TOKEN;

if (!supabaseUrl || !supabaseKey || !youtubeClientId || !youtubeClientSecret || !youtubeRefreshToken) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

const videoDir = path.resolve('./media/videos');

async function getAccessToken() {
    try {
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_id: youtubeClientId,
                client_secret: youtubeClientSecret,
                refresh_token: youtubeRefreshToken,
                grant_type: 'refresh_token'
            })
        });

        if (!response.ok) {
            throw new Error(`Failed to get access token: ${response.statusText}`);
        }

        const data = await response.json();
        return data.access_token;
    } catch (error) {
        console.error('Error fetching YouTube access token:', error.message);
        throw error;
    }
}

export async function uploadShort() {
    try {
        console.log('Fetching latest video clips from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/video_ready`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch video clips: ${response.statusText}`);
        }

        const videos = await response.json();
        const accessToken = await getAccessToken();

        for (const video of videos) {
            console.log(`Uploading video: ${video.title}`);

            const videoPath = path.join(videoDir, video.file_name);
            if (!fs.existsSync(videoPath)) {
                console.error(`Video file not found: ${videoPath}`);
                continue;
            }

            const videoStream = fs.createReadStream(videoPath);
            const metadata = {
                snippet: {
                    title: video.title,
                    description: `${video.description}\n\n#FanRecipe\nhttps://fanrecipe.com/recipes/${video.recipe_id}`,
                    tags: video.tags.split(', '),
                    categoryId: '26' // Food category
                },
                status: {
                    privacyStatus: 'public'
                }
            };

            const formData = new FormData();
            formData.append('snippet', JSON.stringify(metadata.snippet));
            formData.append('status', JSON.stringify(metadata.status));
            formData.append('video', videoStream);

            const uploadResponse = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                },
                body: formData
            });

            if (!uploadResponse.ok) {
                console.error(`Failed to upload video: ${uploadResponse.statusText}`);
                continue;
            }

            const uploadResult = await uploadResponse.json();

            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/youtube_posts`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify({
                    recipe_id: video.recipe_id,
                    video_id: uploadResult.id,
                    title: video.title,
                    youtube_url: `https://www.youtube.com/watch?v=${uploadResult.id}`,
                    status: 'Uploaded',
                    created_at: new Date().toISOString()
                })
            });

            if (!saveResponse.ok) {
                console.error(`Failed to save YouTube post: ${saveResponse.statusText}`);
                continue;
            }

            console.log(`Uploaded video to YouTube: ${video.title}`);

            // Delay to handle API rate limits
            await new Promise(resolve => setTimeout(resolve, 2000));
        }

        console.log('All videos processed for YouTube Shorts.');
    } catch (error) {
        console.error('Error in uploadShort:', error.message);
    }
}