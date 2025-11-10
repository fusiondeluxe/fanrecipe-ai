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

export async function generateSchedule() {
    try {
        console.log('Fetching dish recommendations from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/recommendations`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch recommendations: ${response.statusText}`);
        }

        const recommendations = await response.json();
        const schedule = recommendations.slice(0, 7).map((dish, index) => {
            const date = new Date();
            date.setDate(date.getDate() + index);

            const timeSlots = ['morning', 'afternoon', 'evening'];
            const randomTime = timeSlots[Math.floor(Math.random() * timeSlots.length)];

            return {
                date: date.toISOString().split('T')[0],
                time: randomTime,
                dish_title: dish.title,
                created_at: new Date().toISOString()
            };
        });

        console.log('Saving schedule to Supabase...');
        for (const entry of schedule) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/schedule`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(entry)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save schedule: ${saveResponse.statusText}`);
            }
        }

        console.log('Weekly schedule generated and saved successfully.');
    } catch (error) {
        console.error('Error in generateSchedule:', error.message);
    }
}