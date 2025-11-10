import { fetchTrends, analyzeHashtags, outputReport } from "../agents/trending-dishes/fetchTrends.js";
import { generateSchedule, assignTopics, postPlanner } from "../agents/content-planner/generateSchedule.js";
import { analyzePerformance, explainContentStrategy, suggestNextMoves } from "../agents/algorithm/analyzePerformance.js";
import { generatePrompt } from "../agents/prompting/generatePrompt.js";
import { chefAssistant } from "../agents/chef/chefAssistant.js";
import { formatRecipe, sendNewsletter, pushToWebsite } from "../agents/recipe-delivery/formatRecipe.js";
import { uploadAll } from "../agents/multi-uploader/uploadAll.js";
import { updateWebsite } from "../agents/website/updateWebsite.js";

async function runAllAgents() {
    try {
        console.log("🚀 Starting full FanRecipe automation...");

        console.log("🔥 Running Trending Dishes Agent...");
        await fetchTrends();
        await analyzeHashtags();
        await outputReport();

        console.log("🗓️ Running Content Planner Agent...");
        await generateSchedule();
        await assignTopics();
        await postPlanner();

        console.log("🧠 Running Algorithm Agent...");
        await analyzePerformance();
        await explainContentStrategy();
        await suggestNextMoves();

        console.log("🧩 Running Prompting + Chef Agents...");
        await generatePrompt();
        await chefAssistant();

        console.log("📦 Running Recipe Delivery Agent...");
        await formatRecipe();
        await sendNewsletter();
        await pushToWebsite();

        console.log("🌍 Running Multi-Uploader Agent...");
        await uploadAll();

        console.log("💻 Updating Website...");
        await updateWebsite();

        console.log("✅ All Agents Completed Successfully!");
    } catch (error) {
        console.error("❌ Error during agent execution:", error);
    }
}

runAllAgents();