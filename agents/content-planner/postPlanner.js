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

export async function postPlanner() {
    try {
        console.log('Fetching full schedule from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/schedule`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch schedule: ${response.statusText}`);
        }

        const schedule = await response.json();
        const queue = schedule.map(entry => ({
            schedule_id: entry.id,
            status: 'pending',
            created_at: new Date().toISOString()
        }));

        console.log('Saving publishing queue to Supabase...');
        for (const entry of queue) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/queue`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(entry)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save queue: ${saveResponse.statusText}`);
            }
        }

        console.log('Publishing queue created and saved successfully.');
    } catch (error) {
        console.error('Error in postPlanner:', error.message);
    }
}