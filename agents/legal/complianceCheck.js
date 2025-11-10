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

const riskyKeywords = [
    /alcohol/i,
    /violence/i,
    /adult/i,
    /trademarked_brand/i
];

export async function complianceCheck() {
    try {
        console.log('Fetching new or updated recipes from Supabase...');
        const response = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?checked=eq.false`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch recipes: ${response.statusText}`);
        }

        const recipes = await response.json();

        for (const recipe of recipes) {
            console.log(`Checking compliance for recipe: ${recipe.title}`);

            const issues = [];

            // Check for risky keywords
            riskyKeywords.forEach(regex => {
                if (regex.test(recipe.html_content)) {
                    issues.push(regex.source);
                }
            });

            // Semantic compliance check
            const prompt = `Check if this recipe violates AdSense or copyright rules:

${recipe.html_content}`;

            const complianceResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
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

            if (!complianceResponse.ok) {
                throw new Error(`Failed to check compliance: ${complianceResponse.statusText}`);
            }

            const complianceData = await complianceResponse.json();
            const semanticIssues = complianceData.choices[0].message.content.match(/issues:\s*(.*)/i);

            if (semanticIssues && semanticIssues[1]) {
                issues.push(...semanticIssues[1].split(',').map(issue => issue.trim()));
            }

            const complianceResult = {
                recipe_id: recipe.id,
                safe: issues.length === 0,
                issues,
                checked_at: new Date().toISOString()
            };

            console.log(`Compliance result for recipe ${recipe.title}:`, complianceResult);

            const saveResponse = await fetch(`${supabaseUrl}/rest/v1/compliance`, {
                method: 'POST',
                headers: supabaseHeaders,
                body: JSON.stringify(complianceResult)
            });

            if (!saveResponse.ok) {
                throw new Error(`Failed to save compliance result: ${saveResponse.statusText}`);
            }

            console.log(`Compliance result saved for recipe: ${recipe.title}`);
        }

        console.log('Compliance check completed for all recipes.');
    } catch (error) {
        console.error('Error in complianceCheck:', error.message);
    }
}