const { setWorldConstructor } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs-extra');

class CustomWorld {
  constructor() {
    this.agents = [];
    this.customers = [];
    this.currentAgent = null;
    this.currentCustomer = null;
    this.currentCustomerIndex = 0;
    this.browser = null;
    this.context = null;
    this.consoleLogs = [],
    this.page = null;
    this.callingInfo = [];
    this.disposeTag = "TestCall",
    this.baseUrl = "" 

    
    this.videosDir = path.join(__dirname, '..', '..', 'videos/');
    if (!fs.existsSync(this.videosDir)) {
      fs.mkdirSync(this.videosDir, { recursive: true });
    }

    
  }
  async saveToCSV(filePath, data){
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, {recursive : true});

    const keys = Object.keys(data);
    const values = keys.map(key => `${String(data[key] || '').replace(/"/g, '""')}`);

    try{
      await fs.access(filePath);
      await fs.appendFile(filePath, `\n${values.join(',')}`);
    }
    catch{
      await fs.writeFile(filePath, `${keys.join(',')}\n${values.join(',')}`);
    }
  }


  async initBrowser() {
    if (this.browser) return;
    this.browser = await chromium.launch({
      headless: false,
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
        '--window-size=1440,900',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
        '--allow-running-insecure-content',
        '--disable-setuid-sandbox',
        '--ignore-certificate-errors'
      ]
    });

    
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 780 },
      permissions: ['microphone'],
      recordVideo: {
        dir: this.videosDir,
        size: { width: 1920, height: 1280 }
      }
    });
    this.page = await this.context.newPage();
    await this.page.evaluate(() => console.log("✅ This is from inside the page console"));
    await this.page.on('console', (message) => {
      console.log(`[Browser Console] ${message.type()}: ${message.text()}`); // debug check
      this.consoleLogs.push({
        type: message.type(),
        text: message.text(),
      });
    });


  }

  setCurrentAgent(rowIndex) {
    if (rowIndex >= 0 && rowIndex < this.agents.length) {
      this.currentAgent = this.agents[rowIndex];
      console.log(`Set current agent to: ${this.currentAgent.username}\n`);
    } else {
      throw new Error(`Invalid row index: ${rowIndex}. Available agents: ${this.agents.length}`);
    }
  }

  
  getNextCustomer() {
    if (this.currentCustomerIndex < this.customers.length) {
      this.currentCustomer = this.customers[this.currentCustomerIndex];
      console.log(`Using customer ${this.currentCustomerIndex + 1}/${this.customers.length}: ${this.currentCustomer.username} - ${this.currentCustomer.phone_no}`);
      this.currentCustomerIndex++;
      return this.currentCustomer;
    } else {
      console.log('All customers have been used. Resetting to first customer.');
      this.currentCustomerIndex = 0;
      return this.getNextCustomer();
    }
  }

  async checkReadyState() {
    try {
      await this.page.waitForTimeout(5000);
      const state = await this.page.locator('.userstate').textContent();
      const isReady = state.trim().toLowerCase() === 'ready';
      
      return isReady;
    } catch (error) {
      console.log('Error checking ready state:', error.message);
      return false;
    }
  }

  async closeBrowser() {
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
    this.page = null;
    this.context = null;
    this.browser = null;
  }

  async getVideoPath() {
    if (this.page && this.page.video()) {
      const videoPath = await this.page.video().path();
      console.log(`Video saved: ${videoPath}`);
      return videoPath;
    }
    return null;
  }


  async cleanupAfterFailure() {
    try {
      console.log('Executing cleanup after scenario failure...');
      
      let cookies = await this.context.cookies();
      console.log('Current cookies:', cookies);

      let url = this.page.url();
      console.log("Before cleanup ---- ");
      console.log(url);

      await this.context.clearCookies();
      cookies = await this.context.cookies();
      console.log('Current cookies after clearing:', cookies);

      await this.page.goto('https://tracelog14.slashrtc.in/index.php/login');
      cookies = await this.context.cookies();
      console.log('Current cookies after navigation:', cookies);

      url = this.page.url();
      console.log("After cleanup ---")
      console.log(url);
      console.log('Cleanup completed after scenario failure');
      
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  async getLiveState () {
    try{
      const stateElement = this.page.locator(".userstate");
      const stateText = await stateElement.textContent();
      return stateText.trim().toLowerCase();
    }
    catch(e){
      console.log(e);
    }
  }


  async cleanupAfterFailure() {
    try {
      console.log('Executing cleanup after scenario failure...');
      
       let cookies = await this.context.cookies();
       console.log('Current cookies:', cookies);

      let url = this.page.url();
      console.log("Before cleanup ---- ");
      console.log(url);

      await this.context.clearCookies();
      cookies = await this.context.cookies();
      console.log('Current cookies after clearing:', cookies);

      await this.page.goto('https://tracelog14.slashrtc.in/index.php/login');
      cookies = await this.context.cookies();
      console.log('Current cookies after navigation:', cookies);
      
      url = this.page.url();
      console.log("After cleanup ---")
      console.log(url);
      console.log('Cleanup completed after scenario failure');
      
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }
  


  async getCallParam() {
    try {

    // console.log("Here is the log data !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!")
    
    let result = ["variableCampaignId", "variableProcessId", "variableProcessName", "variableLeadsetId", "variableLeadsetName"];
      
    const data  = await this.page.evaluate(()=> window.callParam);
  
    for(const uuid of Object.values(data)){
      for(const [key, value] of Object.entries(uuid)){
        if(result.includes(key)){
          this.callingInfo.push({[key] : value});
        }
      }
    }

    // this.callingInfo.forEach((x)=>{
    //   console.log(x);
    // });


    } catch (error) {
      console.log(error);
    }
  }
}

setWorldConstructor(CustomWorld);