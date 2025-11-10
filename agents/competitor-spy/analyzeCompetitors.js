import 'dotenv/config';
import fetch from 'node-fetch';
import cheerio from 'cheerio';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const youtubeApiKey = process.env.YOUTUBE_API_KEY;
const pinterestApiKey = process.env.PINTEREST_API_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing configuration in .env file.');
    process.exit(1);
}

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
};

const competitors = ["Tasty", "ChefSteps", "Fine Dining Lovers", "SortedFood", "Bon Appétit"];

async function fetchYouTubeData(channelName) {
    try {
        const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelName}&maxResults=10&order=date&key=${youtubeApiKey}`);
        if (!response.ok) {
            throw new Error(`Failed to fetch YouTube data for ${channelName}: ${response.statusText}`);
        }
        const data = await response.json();
        return data.items.map(item => ({
            title: item.snippet.title,
            postDate: item.snippet.publishedAt,
            keywords: item.snippet.description.split(' '),
            source: 'YouTube'
        }));
    } catch (error) {
        console.error(`Error fetching YouTube data for ${channelName}:`, error.message);
        return [];
    }
}

async function fetchPinterestData(boardName) {
    try {
        const response = await fetch(`https://api.pinterest.com/v1/boards/${boardName}/pins/?access_token=${pinterestApiKey}&fields=id,link,note,created_at`);
        if (!response.ok) {
            throw new Error(`Failed to fetch Pinterest data for ${boardName}: ${response.statusText}`);
        }
        const data = await response.json();
        return data.data.map(pin => ({
            title: pin.note,
            postDate: pin.created_at,
            keywords: pin.note.split(' '),
            source: 'Pinterest'
        }));
    } catch (error) {
        console.error(`Error fetching Pinterest data for ${boardName}:`, error.message);
        return [];
    }
}

async function fetchGoogleData(query) {
    try {
        const response = await fetch(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
        if (!response.ok) {
            throw new Error(`Failed to fetch Google data for ${query}: ${response.statusText}`);
        }
        const html = await response.text();
        const $ = cheerio.load(html);
        return $(".tF2Cxc").map((_, el) => ({
            title: $(el).find("h3").text(),
            postDate: null, // Google search results don't provide post dates
            keywords: $(el).find("h3").text().split(' '),
            source: 'Google'
        })).get();
    } catch (error) {
        console.error(`Error fetching Google data for ${query}:`, error.message);
        return [];
    }
}

export async function analyzeCompetitors() {
    try {
        console.log('Analyzing competitor data...');
        let allPosts = [];

        for (const competitor of competitors) {
            console.log(`Fetching data for ${competitor}...`);
            const youtubeData = await fetchYouTubeData(competitor);
            const pinterestData = await fetchPinterestData(competitor);
            const googleData = await fetchGoogleData(competitor);

            allPosts = allPosts.concat(youtubeData, pinterestData, googleData);
        }

        console.log(`🕵️ Analyzed ${allPosts.length} competitor posts`);

        const commonTopics = {};
        const highEngagementStyles = {};
        const emergingIngredients = {};

        allPosts.forEach(post => {
            post.keywords.forEach(keyword => {
                const lowerKeyword = keyword.toLowerCase();
                if (lowerKeyword.includes('dessert') || lowerKeyword.includes('plating')) {
                    highEngagementStyles[lowerKeyword] = (highEngagementStyles[lowerKeyword] || 0) + 1;
                }
                if (lowerKeyword.includes('matcha') || lowerKeyword.includes('truffle')) {
                    emergingIngredients[lowerKeyword] = (emergingIngredients[lowerKeyword] || 0) + 1;
                }
                commonTopics[lowerKeyword] = (commonTopics[lowerKeyword] || 0) + 1;
            });
        });

        const analysisSummary = {
            common_topics: Object.keys(commonTopics).slice(0, 5),
            high_engagement_styles: Object.keys(highEngagementStyles).slice(0, 5),
            emerging_ingredients: Object.keys(emergingIngredients).slice(0, 5)
        };

        console.log('🔥 Trending:', analysisSummary);

        const saveResponse = await fetch(`${supabaseUrl}/rest/v1/competitors`, {
            method: 'POST',
            headers: supabaseHeaders,
            body: JSON.stringify({
                source: 'Competitor Analysis',
                title: 'Competitor Trends',
                stats: allPosts,
                analysis_summary: analysisSummary,
                created_at: new Date().toISOString()
            })
        });

        if (!saveResponse.ok) {
            throw new Error(`Failed to save competitor analysis: ${saveResponse.statusText}`);
        }

        console.log('✅ Competitor analysis saved to database.');
    } catch (error) {
        console.error('Error in analyzeCompetitors:', error.message);
    }
}