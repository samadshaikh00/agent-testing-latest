const { AfterAll, Before, After, BeforeAll, setDefaultTimeout } = require('@cucumber/cucumber');
const fs = require('fs-extra');
const csv = require('csv-parser');
const path = require('path');
const playwright = require('playwright');

let globalAgents = [];
let globalCustomers = [];

setDefaultTimeout(60 * 60 * 1000);
BeforeAll(async function () {

  console.log('\nLoading agents From CSV\n');
  
  const agentsCsvPath = path.join(__dirname, '..', '..', 'data', 'agents.csv');
  if (fs.existsSync(agentsCsvPath)) {
    globalAgents = await new Promise((resolve, reject) => {
      const results = [];
      fs.createReadStream(agentsCsvPath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          console.log(`Loaded ${results.length} agents from CSV\n`);
          console.log('------------------------------');
          resolve(results);
        })
        .on('error', reject);
    });
  } else {
    console.warn(`Agents CSV file not found at: ${agentsCsvPath}\n`);
  }


const customersCsvPath = path.join(__dirname, '..', '..', 'data', 'customers.csv');
  if (fs.existsSync(customersCsvPath)) {
    const allCustomers = await new Promise((resolve, reject) => {
      const results = [];
      fs.createReadStream(customersCsvPath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', reject);
    });
    
    const workerId = parseInt(process.env.CUCUMBER_WORKER_ID || '0');
    const totalWorkers = parseInt(process.env.CUCUMBER_TOTAL_WORKERS || '1');
    const customersPerWorker = Math.ceil(allCustomers.length / totalWorkers);
    const startIdx = workerId * customersPerWorker;
    const endIdx = Math.min(startIdx + customersPerWorker, allCustomers.length);
    
    globalCustomers = allCustomers.slice(startIdx, endIdx);
    
    console.log(`Worker ${workerId}/${totalWorkers} loaded ${globalCustomers.length} customers (indices ${startIdx}-${endIdx-1})`);
  }
  

});

Before(async function () {
  this.customers = [...globalCustomers];
  this.agents = [...globalAgents];
});



Before(async function (scenario) {
  const videosDir = path.join(process.cwd(), 'videos');
  if (!fs.existsSync(videosDir)) {
    fs.mkdirSync(videosDir, { recursive : true });
  }
  this.browser = await playwright.chromium.launch({ 
    headless: true,
  });
  this.context =  await this.browser.newContext({
    recordVideo: {
      dir: videosDir,
      size: { width: 1920, height: 1080 }
    }
  });

  this.page = await this.context.newPage();
  this.videoInfo = {
    scenarioName: scenario.pickle.name,
    startTime: new Date()
  };
});

After(async function (scenario) {
  const result = scenario.result?.status;
  
  
  await this.cleanupAfterFailure();
    
  try {
    if (this.page && !this.page.isClosed()) {
      const video = this.page.video();
      await this.context.close();  

      if (video) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const videoPath = await video.path();

        if (videoPath && fs.existsSync(videoPath)) {
          const scenarioName = scenario.pickle.name.replace(/[^a-zA-Z0-9]/g, '_');
          const status = result || 'unknown';
          const newVideoPath = path.join(
            path.dirname(videoPath),
            `${status}-${scenarioName} - ${new Date().getUTCHours()}:${new Date().getUTCMinutes()}.webm`
          );

          

          fs.renameSync(videoPath, newVideoPath);
          console.log(`Video saved : ${newVideoPath}\n`);
        } else {
          console.log("Video did not save properly!");
        }
      } else {
        console.log("No video object returned.");
      }
    }
  } catch (error) {
    console.error('Error saving video:', error);
  } finally {
    if (this.browser && this.browser.isConnected()) {
      await this.browser.close();
      console.log('Browser closed');
    }
  }
  console.log('Scenario completed');
});


AfterAll(async function () {
  if (global.gc) {
    global.gc();
  }
  console.log('All tests completed');
});