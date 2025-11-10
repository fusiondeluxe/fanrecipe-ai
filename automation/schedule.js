// automation/schedule.js

import cron from 'node-cron';
import { exec } from 'child_process';

console.log('⏰ FanRecipe Scheduler Started...');

// Run every day at 09:00 UTC
cron.schedule('0 9 * * *', () => {
  console.log('🚀 Triggering daily FanRecipe automation...');
  exec('node automation/runAgents.js', (error, stdout, stderr) => {
    if (error) console.error(`❌ Error: ${error.message}`);
    if (stderr) console.error(`⚠️ Stderr: ${stderr}`);
    console.log(stdout);
  });
});