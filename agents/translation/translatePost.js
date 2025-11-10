import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const openRouterApiKey = process.env.OPENROUTER_API_KEY;

if (!supabaseUrl || !supabaseKey || !openRouterApiKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

const languages = [
    { code: 'fr', label: 'French', flag: '🇫🇷' },
    { code: 'ar', label: 'Arabic', flag: '🇦🇷' },
    { code: 'es', label: 'Spanish', flag: '🇪🇸' },
    { code: 'en', label: 'English', flag: '🇬🇧' }
];

export async function translatePost() {
    try {
        console.log('Fetching latest approved recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?approved=eq.true`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch approved recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        for (const recipe of recipes) {
            for (const language of languages) {
                try {
                    console.log(`Translating recipe to ${language.label}: ${recipe.title}`);

                    const prompt = `Translate the following recipe into ${language.label} while maintaining a luxury fine-dining tone and formatting:

Title: ${recipe.title}

Description: ${recipe.description}

Body: ${recipe.html_content}`;

                    const translationResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${openRouterApiKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'meta-llama/llama-3.2-3b-instruct',
                            messages: [
                                { role: 'user', content: prompt }
                            ]
                        })
                    });

                    if (!translationResponse.ok) {
                        throw new Error(`Failed to translate to ${language.label}: ${translationResponse.statusText}`);
                    }

                    const translationData = await translationResponse.json();
                    const translatedText = translationData.choices[0].message.content;

                    const translation = {
                        recipe_id: recipe.id,
                        language: language.code,
                        title: recipe.title, // Assuming title remains the same
                        body: translatedText,
                        created_at: new Date().toISOString()
                    };

                    console.log(`${language.flag} Translated: ${recipe.title} (${language.label})`);

                    const saveResponse = await fetch(`${supabaseUrl}/rest/v1/translations`, {
                        method: 'POST',
                        headers: supabaseHeaders,
                        body: JSON.stringify(translation)
                    });

                    if (!saveResponse.ok) {
                        throw new Error(`Failed to save translation for ${language.label}: ${saveResponse.statusText}`);
                    }
                } catch (error) {
                    console.error(`Error translating to ${language.label}:`, error.message);
                }
            }
        }

        console.log('Translation process completed for all recipes.');
    } catch (error) {
        console.error('Error in translatePost:', error.message);
    }
}