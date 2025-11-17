const { Given, When, Then, Before, After } = require("@cucumber/cucumber");
const { expect } = require("chai");
const WebSocket = require("ws");

Given(
  "I am on the login page for agent",
  async function () {
    await this.initBrowser();
    await this.page.goto("https://tracelog14.slashrtc.in/index.php/");
    await this.page.waitForSelector("#loginForm", { timeout: 40000 });
  }
);
When('I click on the web endpoint button', { timeout: 120 * 1000 }, async function () {
    console.log('Clicking on web endpoint button...');
    // await this.takeScreenshot('before_web_endpoint_click');
    // const client = await this.page.context().newCDPSession(this.page);
    // await client.send('Network.enable');
  
    // console.log("client network enabled", client);
    
    // client.on('Network.webSocketCreated', ({requestId, url})=> {
    //   console.log('WebSocket CREATED ::::::::::::::::::::::::::::::::::::', url)
    // })
  
  
    // client.on('Network.webSocketFrameSent', ({requestId, timestamp, response})=> {
    //   console.log('WebSocket message sent::::::::::::::::::::::::::::::::::::::::::::::::::::', response);
    // })
  
    // client.on('Network.webSocketFrameReceived', ({requestId, timestamp, response})=> {
    //   console.log('WebSocket message received:::::::::::::::::::::::::::::::::::::::::::::::::', response.payloadData);
    // })
  
    try {    
      // Set up WebSocket monitoring before clicking
      // await this.page.exposeFunction('logWebSocketData', (data) => {
      //     console.log('@ WebSocket Data:', data)
      //     console.log("Untill here late executed");
      // });
  
      // await this.page.on('websocket', ws => {
      //   console.log('///////////////////////////////////', ws)
      // })
  
      // Inject the WebSocket monitoring script directly



    //   console.log('WebSocket monitoring setup completed');
    //   console.log('<----------------------------------------------------------------------------->');
  
      // Now click the button
      
      await this.page.waitForTimeout(2000);
      let state = await this.getLiveState();
        if(state === 'dispose'){
        console.log("Handling Dispose ");

                try{
                    state = await this.getLiveState();
                    console.log('In Dispose state, proceeding with disposition...');
                    
                    const inputField = this.page.locator('input.select2-search__field[placeholder="Select Disposition"]');
                    await inputField.waitFor({ state: 'visible', timeout: 15000 });
                    
                    await inputField.click();
                    await inputField.fill('Test Call');
                    
                    const disposeOption = this.page.locator(`${'li.select2-results__option'}:has-text("Test Call")`);
                    await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
                    await disposeOption.click();
                    console.log(`Disposition Selected : "Test Call"`);
                    
                    const doneButton = this.page.locator('button.callDisposebtn', { hasText: 'DONE' });
                    await doneButton.waitFor({ state: 'visible', timeout: 15000 });
                    
                    await doneButton.click();
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(4000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
            }
        }

        else if(state === 'stop'){
            const webButton = await this.page.waitForSelector('button.webPhone', { timeout: 5000 });
            await webButton.click('button.webPhone');
        }
        
        else{
            const retryButtonLocator = this.page.locator('button.retryConnection');
            const retryButton = await retryButtonLocator.waitFor({ state: "visible", timeout: 5000 });
            if(retryButton){
                throw new Error("Appliaction is Open In another tab, FORCE LOGOUT NEEDED!");
            }
            else{
                throw new Error("Appliaction is Not Open In another tab, Some other issues !");
            }
        }
    }catch (error) {
      console.error('Error in web endpoint step:', error.message);
      throw error;
    }
});

When('I handle microphone permission popup', async function () {
    console.log('Handling Microphone Permission!!');
    await this.context.grantPermissions(['microphone']);
    const permissionStatus = await this.page.evaluate(async () => {
        try {
        const permission = await navigator.permissions.query({ name: 'microphone' });
        return permission.state; 
        } catch (error) {
        console.error('Permission query failed:', error);
        return 'error';
        }
    });
    console.log('Microphone Permission : ' + permissionStatus);
    if(permissionStatus === 'denied' || permissionStatus === 'prompt' || permissionStatus !== 'granted'){
        await this.context.grantPermissions(['microphone']);
    } 
});

Then('I should be in ready state-web', async function () {
    let state = await this.getLiveState();
    console.log('\nVerifying ready state...');
    if(state === 'dispose'){
        console.log('In Dispose state, proceeding with disposition...');
        const inputField = this.page.locator('input.select2-search__field[placeholder="Select Disposition"]');
        await inputField.waitFor({ state: 'visible', timeout: 15000 });
        await inputField.click();
        await inputField.fill('Test Call');
        const disposeOption = this.page.locator(`${'li.select2-results__option'}:has-text("Test Call")`);
        await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
        await disposeOption.click();
        console.log(`Disposition Selected : "Test Call"`);
        const doneButton = this.page.locator('button.callDisposebtn', { hasText: 'DONE' });
        await doneButton.waitFor({ state: 'visible', timeout: 15000 });
        await logCallMetrics(mobile, ringingTime, callTime, disposeTime, isCallPicked);
        await doneButton.click();
        console.log('Clicked final DONE button after disposition');
        await this.page.waitForTimeout(1000); 

    }
    try {
        if(state == 'ready'){
            console.log(`Ready state confirmed for ${this.currentAgent.username}`);
        }
        else if(state == 'preview'){
            console.log("State is preview")
        }
    }
    catch(e){
      console.log(`Agent ${this.currentAgent.username} is not ready!`);
    }
    await this.page.waitForTimeout(3000);
});




// Given(
//   "I am logged in and on dashboard for agent from row {int}",
//   async function (rowIndex) {
//     console.log(`Agents loaded: ${this.agents.length}`);
//     console.log(`Agents : ${this.agents}`);
//     await this.initBrowser();
//     await this.page.goto("https://tracelog14.slashrtc.in/index.php/login");
//     await this.page.waitForSelector("#loginForm", { timeout: 40000 });
//     const { username, password } = this.currentAgent;
//     console.log(`Logging in with user: ${username}\n`);
//     await this.page.fill('input[name="username"]', username);
//     await this.page.fill('input[name="password"]', password);
//     this.setCurrentAgent(rowIndex);
//     await this.page.click("#loginProcess");
//     await this.page.waitForNavigation({ timeout: 15000 });
//     const url = this.page.url();
//     expect(url).not.to.contain("/login");
//     expect(url).to.contain("/dialScreen");
//     await this.page.waitForTimeout(2000);
//     console.log(
//       `Successfully logged in and redirected to dashboard for ${username}\n`
//     );
//     console.log('------------------------------');

//   }
// );



When("I login with credentials from CSV row {int}", async function (rowIndex) {
  await this.initBrowser();
  await this.page.goto("https://tracelog14.slashrtc.in/index.php/login");
  await this.page.waitForSelector("#loginForm", { timeout: 40000 });
  this.setCurrentAgent(rowIndex);
  const { username, password } = this.currentAgent;
  console.log(`Logging in with user: ${username}\n`);
  await this.page.fill('input[name="username"]', username);
  await this.page.fill('input[name="password"]', password);
  await this.page.click("#loginProcess");
  await this.page.waitForNavigation({ timeout: 15000 });
});


When('I click on remote endpoint button', async function () {
  await this.page.waitForTimeout(3000);
    let state = await this.getLiveState();
    console.log(`State  : ${state}`);
    if(state === 'pinfialed'){
      const retryButtonLocator = await this.page.locator(`${'button.btn-info'}:has-text("Retry")`);
      await retryButtonLocator.click();
    }
    if(state === 'dispose'){
        console.log('In Dispose state, proceeding with disposition...');
        const inputField = this.page.locator('input.select2-search__field[placeholder="Select Disposition"]');
        await inputField.waitFor({ state: 'visible', timeout: 15000 });
        await inputField.click();
        await inputField.fill('Test Call');
        const disposeOption = this.page.locator(`${'li.select2-results__option'}:has-text("Test Call")`);
        await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
        await disposeOption.click();
        console.log(`Disposition Selected : "Test Call"`);
        const doneButton = this.page.locator('button.callDisposebtn', { hasText: 'DONE' });
        await doneButton.waitFor({ state: 'visible', timeout: 15000 });
        await doneButton.click();
        console.log('Clicked final DONE button after disposition');
        await this.page.waitForTimeout(1000); 
    }
    if(state === 'ready'){
      console.log("\nAgent is already on ready");
      return ;
    }
    console.log('Clicking on remote endpoint button\n');
    try {   
        await this.page.click('button.remotePhone');
    } catch (error) {
        throw new Error("Error clicing on remote endpoint : " + error.message);
    }
});


Then('I should be in ready state-Remote', async function () {
    console.log('Verifying ready state...\n');
    const isReady = await this.checkReadyState();
    const state = await this.getLiveState();

    try {
        expect(isReady).to.be.true;
        console.log(`Ready state confirmed for ${this.currentAgent.username}\n`);
        await this.page.waitForTimeout(4500);
    }
    catch (e) {
        console.log(`Agent ${this.currentAgent.username} is not on ready state rather on " ${state} "` + '\n');
    }
    await this.page.waitForTimeout(500);
});


Then("I should be redirected to the dashboard", async function () {
  await this.page.waitForTimeout(4000);
  const url = this.page.url();
  expect(url).not.to.contain("/login");
  expect(url).to.contain("/dialScreen");
  console.log("\nSuccessfully redirected to dashboard\n");
  console.log('------------------------------');
});



Then("I am logging out", async function () {

  try {
    await this.page.waitForTimeout(2500);
    await this.page.click("span.menuTitle");
    await this.page.waitForTimeout(2000);
    await this.page.click(".fa-stack .fa-power-off");
    await this.page.waitForTimeout(1000);
    const url = this.page.url();
    expect(url).to.contain("/login");
    console.log("Logout successful for Agent : " + this.currentAgent.username + '\n');
  } catch (error) {
    console.log(`could not logout  : ${error}`);
  }
});
