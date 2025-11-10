import 'dotenv/config';
import fetch from 'node-fetch';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

export async function runABTest() {
    try {
        console.log('Fetching active A/B tests from Supabase...');
        const testsResponse = await fetch(`${supabaseUrl}/rest/v1/ab_tests?active=eq.true`, {
            method: 'GET',
            headers: supabaseHeaders
        });

        if (!testsResponse.ok) {
            throw new Error(`Failed to fetch A/B tests: ${testsResponse.statusText}`);
        }

        const tests = await testsResponse.json();

        for (const test of tests) {
            try {
                console.log(`Running A/B test for recipe ID ${test.recipe_id}...`);

                const metricsResponseA = await fetch(`${supabaseUrl}/rest/v1/engagement_metrics?recipe_id=eq.${test.recipe_id}&variant=eq.A`, {
                    method: 'GET',
                    headers: supabaseHeaders
                });

                const metricsResponseB = await fetch(`${supabaseUrl}/rest/v1/engagement_metrics?recipe_id=eq.${test.recipe_id}&variant=eq.B`, {
                    method: 'GET',
                    headers: supabaseHeaders
                });

                if (!metricsResponseA.ok || !metricsResponseB.ok) {
                    throw new Error(`Failed to fetch engagement metrics for recipe ID ${test.recipe_id}`);
                }

                const metricsA = await metricsResponseA.json();
                const metricsB = await metricsResponseB.json();

                const engagementA = metricsA.reduce((sum, metric) => sum + (metric.views * 0.5) + (metric.likes * 2) + (metric.shares * 3), 0);
                const engagementB = metricsB.reduce((sum, metric) => sum + (metric.views * 0.5) + (metric.likes * 2) + (metric.shares * 3), 0);

                const winner = engagementB > engagementA ? 'B' : 'A';
                const difference = Math.abs(engagementA - engagementB) / Math.min(engagementA, engagementB) * 100;

                console.log(`🧪 A/B Test completed for recipe ID ${test.recipe_id} — Variant ${winner} wins!`);

                const resultResponse = await fetch(`${supabaseUrl}/rest/v1/ab_results`, {
                    method: 'POST',
                    headers: supabaseHeaders,
                    body: JSON.stringify({
                        recipe_id: test.recipe_id,
                        winner,
                        engagement_a: engagementA,
                        engagement_b: engagementB,
                        decided_at: new Date().toISOString()
                    })
                });

                if (!resultResponse.ok) {
                    throw new Error(`Failed to save A/B test result for recipe ID ${test.recipe_id}`);
                }

                if (difference > 15) {
                    console.log('Updating main post with the winning variant...');
                    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/formatted_recipes?id=eq.${test.recipe_id}`, {
                        method: 'PATCH',
                        headers: supabaseHeaders,
                        body: JSON.stringify({
                            [test.type]: winner === 'A' ? test.variant_a : test.variant_b
                        })
                    });

                    if (!updateResponse.ok) {
                        throw new Error(`Failed to update main post for recipe ID ${test.recipe_id}`);
                    }

                    console.log('✅ Post updated with best variant.');
                }
            } catch (error) {
                console.error(`Error processing A/B test for recipe ID ${test.recipe_id}:`, error.message);
            }
        }
    } catch (error) {
        console.error('Error in runABTest:', error.message);
    }
}