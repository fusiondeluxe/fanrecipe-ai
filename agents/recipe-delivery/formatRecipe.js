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

export async function formatRecipe() {
    try {
        console.log('Fetching newly approved recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/recommendations`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch recipes: ${response.statusText}`);
        }

        const recipes = await response.json();
        const formattedRecipes = recipes.map(recipe => {
            const htmlContent = `
                <html>
                <head>
                    <style>
                        body { background-color: white; color: black; font-family: Arial, sans-serif; }
                        .button { background-color: #C8102E; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
                    </style>
                </head>
                <body>
                    <h1>${recipe.title}</h1>
                    <h2>Ingredients</h2>
                    <ul>
                        ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
                    </ul>
                    <h2>Method</h2>
                    <p>${recipe.method}</p>
                    <p>Chef: ${recipe.chef_signature}</p>
                    <a href="#" class="button">View Recipe</a>
                </body>
                </html>
            `;

            return {
                id: recipe.id,
                title: recipe.title,
                html_content: htmlContent,
                created_at: new Date().toISOString()
            };
        });

        console.log('Saving formatted recipes to Supabase...');
        for (const formatted of formattedRecipes) {
            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(formatted)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save formatted recipe: ${saveResponse.statusText}`);
            }
        }

        console.log('Formatted recipes saved successfully.');
    } catch (error) {
        console.error('Error in formatRecipe:', error.message);
    }
}