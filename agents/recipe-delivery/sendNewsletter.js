import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const emailApiKey = process.env.EMAIL_API_KEY; // Replace with your email API key

if (!supabaseUrl || !supabaseKey || !emailApiKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function sendNewsletter() {
    try {
        console.log('Fetching top 3 formatted recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?limit=3`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch formatted recipes: ${response.statusText}`);
        }

        const recipes = await response.json();
        const emailContent = recipes.map(recipe => `
            <div>
                <h2>${recipe.title}</h2>
                <a href="#" style="color: #C8102E;">View Recipe</a>
            </div>
        `).join('');

        const emailBody = `
            <html>
            <body>
                <h1>FanRecipe Weekly Newsletter</h1>
                ${emailContent}
            </body>
            </html>
        `;

        console.log('Sending newsletter via email API...');
        const emailResponse = await fetch('https://api.emailservice.com/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${emailApiKey}`
            },
            body: JSON.stringify({
                subject: 'FanRecipe Weekly Newsletter',
                html: emailBody,
                to: ['subscriber1@example.com', 'subscriber2@example.com'] // Replace with actual recipients
            })
        });

        if (!emailResponse.ok) {
            throw new Error(`Failed to send newsletter: ${emailResponse.statusText}`);
        }

        console.log('Newsletter sent successfully.');
    } catch (error) {
        console.error('Error in sendNewsletter:', error.message);
    }
}