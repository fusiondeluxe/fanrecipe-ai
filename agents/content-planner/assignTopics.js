import 'dotenv/config';
import fetch from 'node-fetch';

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

export async function assignTopics() {
    try {
        console.log('Fetching schedule from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/schedule`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch schedule: ${response.statusText}`);
        }

        const schedule = await response.json();
        const categories = ['starter', 'main', 'dessert', 'drink', 'special'];

        const updatedSchedule = schedule.map(entry => {
            const randomCategory = categories[Math.floor(Math.random() * categories.length)];
            return {
                ...entry,
                category: randomCategory
            };
        });

        console.log('Updating schedule with categories...');
        for (const entry of updatedSchedule) {
            const updateResponse = await fetch(`${supabaseUrl}/rest/v1/schedule?id=eq.${entry.id}`, {
                method: 'PATCH',
                headers: supabaseHeaders,
                body: JSON.stringify({ category: entry.category })
            });

            if (!updateResponse.ok) {
                throw new Error(`Failed to update schedule: ${updateResponse.statusText}`);
            }
        }

        console.log('Schedule updated with categories successfully.');
    } catch (error) {
        console.error('Error in assignTopics:', error.message);
    }
}