import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const emailApiKey = process.env.EMAIL_API_KEY; // Replace with your Brevo/MailerLite API key

if (!supabaseUrl || !supabaseKey || !emailApiKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function sendWeeklyDigest() {
    try {
        console.log('Fetching subscriber list from Supabase...');
        const subscribersResponse = await fetch(`${supabaseUrl}/rest/v1/subscribers`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!subscribersResponse.ok) {
            throw new Error(`Failed to fetch subscribers: ${subscribersResponse.statusText}`);
        }

        const subscribers = await subscribersResponse.json();

        console.log('Fetching top recipes from Supabase...');
        const recipesResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?order=engagement.desc&limit=5`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!recipesResponse.ok) {
            throw new Error(`Failed to fetch recipes: ${recipesResponse.statusText}`);
        }

        const recipes = await recipesResponse.json();

        const emailBody = `
            <html>
            <body style="font-family: Arial, sans-serif; background-color: #ffffff; color: #333;">
                <div style="text-align: center; padding: 20px;">
                    <img src="https://fanrecipe.com/logo.png" alt="FanRecipe Logo" style="width: 150px;" />
                    <h1>FanRecipe Weekly Digest</h1>
                </div>
                <div>
                    ${recipes.map(recipe => `
                        <div style="margin-bottom: 20px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">
                            <img src="${recipe.image_url}" alt="${recipe.title}" style="width: 100%; max-width: 600px; border-radius: 5px;" />
                            <h2>${recipe.title}</h2>
                            <a href="https://fanrecipe.com/recipes/${recipe.id}" style="background-color: #C8102E; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Recipe</a>
                        </div>
                    `).join('')}
                </div>
            </body>
            </html>
        `;

        console.log('Sending emails to subscribers...');
        let successCount = 0;
        let failureCount = 0;

        for (const subscriber of subscribers) {
            try {
                const emailResponse = await fetch('https://api.emailservice.com/send', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${emailApiKey}`
                    },
                    body: JSON.stringify({
                        to: subscriber.email,
                        subject: 'FanRecipe Weekly Digest',
                        html: emailBody
                    })
                });

                if (!emailResponse.ok) {
                    throw new Error(`Failed to send email to ${subscriber.email}: ${emailResponse.statusText}`);
                }

                successCount++;

                const logResponse = await fetch(`${supabaseUrl}/rest/v1/email_stats`, {
                    method: 'POST',
                    headers: supabaseHeaders,
                    body: JSON.stringify({
                        subscriber_email: subscriber.email,
                        recipes_sent: recipes.map(r => r.id),
                        status: 'success',
                        sent_at: new Date().toISOString()
                    })
                });

                if (!logResponse.ok) {
                    console.error(`Failed to log email for ${subscriber.email}: ${logResponse.statusText}`);
                }
            } catch (error) {
                failureCount++;
                console.error(`Error sending email to ${subscriber.email}:`, error.message);
            }
        }

        console.log(`✅ Sent to ${successCount} subscribers`);
        console.log(`⚠️ ${failureCount} failed emails`);
    } catch (error) {
        console.error('Error in sendWeeklyDigest:', error.message);
    }
}