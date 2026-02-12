const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('chai');
const path = require('path');
const { DisposeTag } = require('../support/constants');





// When('I dial numbers from csv remote on demand', async function () {
//     const csvFilePath = path.join(__dirname, "../../Calling Reports/RemoteOnDemand-call_metrics.csv");               
//     const agentName = this.currentAgent.username;
//     let callSetUpStart = 0;
//     let callSetUpTime = 0;
//     let ringingStart = 0;
//     let ringingTime = 0;
//     let disposeStart= 0;
//     let disposeTime = 0;
//     let isCallPicked = false;
//     let mobile = '-';

//     const CONFIG = {
//         TIMEOUTS: {
//             CALL_DURATION: 40 * 1000,
//             ELEMENT_VISIBLE: 10000,
//             STATE_CHANGE: 5000,
//             POLL_INTERVAL: 2000,
//             BETWEEN_CALLS: 1000,
//             STATE_MONITORING: 60000
//         },
//         SELECTORS: {
//             PHONE_INPUT: '#phoneNumber',
//             CALL_BUTTON: '#manualcallBtnConnect',
//             STATE_ELEMENT: '.userstate',
//             DISCONNECT_BUTTON: 'button.callBtnDisconnect > i.fa-phone',
//             DISPOSITION_INPUT: 'input.select2-search__field[placeholder="Select Disposition"]' ,
//             DISPOSITION_OPTION: 'li.select2-results__option',
//             DONE_BUTTON: 'button.callDisposebtn',
//             CUST_NUMBER: 'a#dialScreenCustNumber',
//         },
//         EXPECTED_STATES: ['Ringing', 'Call'],
//         DISPOSE_TAG: DisposeTag
//     };

    
//     const helpers = {
//         log: (message) => console.log(message),
//         error: (message, error) => console.error(message, error?.message || error),
//         wait: async (ms) => await this.page.waitForTimeout(ms),
//         logCallMetrics: async () => {
//             callSetUpTime /= 1000;
//             ringingTime /= 1000;
//             disposeTime /= 1000;
//             isCallPicked = String(isCallPicked);
//             const row = {
//                 timestamp: new Date().toLocaleTimeString(),
//                 date: new Date().toISOString().split("T")[0],
//                 callSetUpTime : callSetUpTime,
//                 ringingTime : ringingTime,
//                 disposeTime : disposeTime,
//                 isCallPicked : isCallPicked
//             };
//             await this.saveToCSV(csvFilePath, row);
//             console.log("📊 CSV row written:", row);
//         }
//     };

//     // Core operations
//     const operations = {
//         checkAgentReady: async () => {
//             const isReady = await this.checkReadyState();
//             if (!isReady) {
//                 helpers.log('Agent is not ready!');
//                 return false;
//             }
            
//             if (this.customers.length === 0) {
//                 helpers.log('CSV file is empty!!!');
//                 return false;
//             }
//             return true;
//         },
//         enableCallButton: async () => {
//             await this.page.evaluate(() => {
//                 const button = document.querySelector('#manualcallBtnConnect');
//                 if (button) {
//                     button.disabled = false;
//                     button.style.pointerEvents = 'auto';
//                 }
//             });
//         },

//         // Dial a phone number
//         dialNumber: async (phoneNumber) => {
//             helpers.log(`Dialing number: ${phoneNumber}`);
//             const phoneInput = this.page.locator(CONFIG.SELECTORS.PHONE_INPUT);
//             await phoneInput.waitFor({ state: 'visible', timeout: CONFIG.TIMEOUTS.ELEMENT_VISIBLE });
            
//             await phoneInput.clear();
//             await phoneInput.fill(phoneNumber);
            
//             const enteredValue = await phoneInput.inputValue();
//             helpers.log(`Entered phone number: "${enteredValue}"`);
//             // await helpers.screenshot('after_entering_number');
            
//             await helpers.wait(2000);
//             return true;
//         },

        
//         initiateCall: async () => {
//             const callButton = this.page.locator(CONFIG.SELECTORS.CALL_BUTTON);
//             await callButton.waitFor({ state: 'visible', timeout: CONFIG.TIMEOUTS.ELEMENT_VISIBLE });

//             const isEnabled = await callButton.isEnabled();
//             helpers.log(`Call button enabled: ${isEnabled}`);
//             if (!isEnabled) {
//                 await operations.enableCallButton();
//                 await helpers.wait(1000);
//             }
//             await callButton.click();
//             callSetUpStart = Date.now();
//             helpers.log('Call button clicked successfully');
//             await helpers.wait(3000);
          
//         },
        
//         getCallState: async () => {
//             const stateElement = this.page.locator(CONFIG.SELECTORS.STATE_ELEMENT);
//             const state = await stateElement.textContent();
//             return state.trim();
//         },

        
//         endCall: async () => {
//             const disconnectButton = this.page.locator(CONFIG.SELECTORS.DISCONNECT_BUTTON);
//             await helpers.wait(37 * 1000);
//             if (await disconnectButton.isVisible({ timeout: 5000 })) {
//                 await disconnectButton.click();
//                 helpers.log('✓ Call ended using disconnect button');
//                 return true;
//             }
            
//             return false;
//         },

//         monitorStateUntilReached: async (targetState, timeoutMs = CONFIG.TIMEOUTS.STATE_MONITORING) => {
//             const startTime = Date.now();
//             let lastLoggedState = '';

//             helpers.log(`Monitoring state until "${targetState}" is reached...`);

//             while (Date.now() - startTime < timeoutMs) {
//                 try {
//                     const currentState = await operations.getCallState();

//                     // Log state changes
//                     if (currentState !== lastLoggedState) {
//                         helpers.log(`Current state: "${currentState}" at ${Math.round((Date.now() - startTime) / 1000)}s`);
//                         lastLoggedState = currentState;
//                     }

//                     if (currentState === targetState) {
//                         helpers.log(`✓ Target state "${targetState}" reached`);
//                         return true;
//                     }

//                     await helpers.wait(CONFIG.TIMEOUTS.POLL_INTERVAL);
//                 } catch (error) {
//                     helpers.error('Error during state monitoring:', error);
//                 }
//             }
//             const finalState = await operations.getCallState();
//             helpers.log(`Timeout: Target state "${targetState}" not reached. Final state: "${finalState}"`);
//             return false;
//         },
        
//         monitorCallAndEnd: async () => {
//             const startTime = Date.now();
//             let lastLoggedState = '';
//             let callEnded = false;
//             let currentExpectedStateIndex = 0;

//             helpers.log(`Monitoring call states for ${CONFIG.TIMEOUTS.CALL_DURATION / 1000} seconds...`);

//             while (Date.now() - startTime < CONFIG.TIMEOUTS.CALL_DURATION && !callEnded) {
//                 try {
//                     const currentState = await operations.getCallState();

//                     if (currentState !== lastLoggedState) {
//                         helpers.log(`Current state: "${currentState}" at ${Math.round((Date.now() - startTime) / 1000)}s`);
//                         lastLoggedState = currentState;
//                     }
                    
//                     if (currentState === 'Dispose') {
//                         helpers.log('Dispose state detected, handling disposition...');
//                         disposeStart = Date.now();
//                         await operations.handleDisposition();
//                         callEnded = true;
//                         break;
//                     }

//                     // Track expected state progression
//                     if (currentExpectedStateIndex < CONFIG.EXPECTED_STATES.length) {
//                         const expectedState = CONFIG.EXPECTED_STATES[currentExpectedStateIndex];
                        
//                         if (currentState === expectedState) {
//                             if(currentState === 'Ringing'){
//                                 callSetUpTime =  Date.now() - callSetUpStart;
//                                 ringingStart = Date.now();
//                             }
//                             helpers.log(`✓ Reached expected state: "${expectedState}"`);
                            
//                             // End call when "Call" state is reached
//                             if (currentState === 'Call') {
//                                 if(ringingTime !== 0){
//                                     ringingTime = Date.now() - ringingStart;
//                                 }
//                                 isCallPicked = true;

//                                 callEnded = await operations.endCall();
//                                 if (callEnded) {
//                                     await helpers.wait(3000);
//                                     helpers.log('Waiting for Dispose state after ending call...');
//                                     const disposeReached = await operations.monitorStateUntilReached('Dispose');
//                                     if (disposeReached) {
//                                         await operations.handleDisposition();
//                                     }
//                                     break;
//                                 }
//                             }
//                             currentExpectedStateIndex++;
//                         }
//                     }

//                     await helpers.wait(CONFIG.TIMEOUTS.POLL_INTERVAL);
//                 } catch (error) {
//                     helpers.error('Error during state monitoring:', error);
//                 }
//             }

//             return callEnded;
//         },

//         // Handle disposition after call ends
//         handleDisposition: async () => {
//             let mobileSelector  =  await this.page.locator(CONFIG.SELECTORS.CUST_NUMBER);
//             await mobileSelector.waitFor({ state: 'visible', timeout: 5000 });
//             mobile = mobileSelector.textContent();
            
//             helpers.log('Handling disposition after call disconnect...');

//             try {
//                 // Check if we're already in Dispose state
//                 const currentState = await operations.getCallState();
//                 if (currentState !== 'Dispose') {
//                     helpers.log(`Not in Dispose state, current state: "${currentState}". Waiting for Dispose state...`);
//                     const disposeReached = await operations.monitorStateUntilReached('Dispose');
//                     if (!disposeReached) {
//                         throw new Error('Dispose state not reached within timeout');
//                     }
//                 }
//                 let disposeTime  = 
//                 helpers.log('In Dispose state, proceeding with disposition...');

//                 const inputField = this.page.locator(CONFIG.SELECTORS.DISPOSITION_INPUT);
//                 await inputField.waitFor({ state: 'visible', timeout: 15000 });
                
//                 await inputField.click();
//                 await inputField.fill(CONFIG.DISPOSE_TAG);
//                 // await helpers.screenshot('dispose_tag_filled');

//                 const disposeOption = this.page.locator(`${CONFIG.SELECTORS.DISPOSITION_OPTION}:has-text("${CONFIG.DISPOSE_TAG}")`);
//                 await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
//                 await disposeOption.click();
//                 // await helpers.screenshot('dispose_option_selected');

//                 helpers.log(`Selected dispose tag: ${CONFIG.DISPOSE_TAG}`);
//                 await helpers.wait(3000);

//                 // Click DONE button after disposition

//                 await operations.clickDoneButton();
                
//                 const newState = await operations.getCallState();
//                 // await helpers.screenshot('dispose_state_confirmed');
//                 helpers.log('Disposition handled. Current state: ' + newState);
                
//                 return true;
//             } catch (error) {
//                 helpers.error(`Error handling disposition "${CONFIG.DISPOSE_TAG}":`, error);
//                 // await helpers.screenshot('dispose_error');
//                 throw error;
//             }
//         },

//         // Click final DONE button
//         clickDoneButton: async () => {
//             try {
//                 const doneButton = this.page.locator(CONFIG.SELECTORS.DONE_BUTTON, { hasText: 'DONE' });
//                 await doneButton.waitFor({ state: 'visible', timeout: 15000 });
//                 await helpers.logCallMetrics();
//                 disposeTime = Date.now() - disposeStart;
//                 await doneButton.click();


//                 helpers.log('Clicked final DONE button after disposition');
//                 await helpers.wait(5000);
//                 const finalState = await operations.getCallState();
//                 helpers.log(`Final state after complete flow: "${finalState}"`);
                
//                 return true;
//             } catch (error) {
//                 helpers.error('Error clicking final DONE button:', error);
//                 // await helpers.screenshot('final_done_error');
//                 return false;
//             }
//         },

//         // Process a single customer call
//         processCustomerCall: async (customer, index) => {
//             helpers.log(`Processing customer ${index + 1}: ${customer.phone}`);
            
//             try {
//                 // Step 1: Dial number and initiate call
//                 await operations.dialNumber(customer.phone);
//                 await operations.initiateCall();
                
//                 // Step 2: Get initial state after dialing
//                 const initialState = await operations.getCallState();
//                 helpers.log(`Initial state after dialing: "${initialState}"`);
                
//                 // Step 3: If initial state is already Ringing, monitor from there
//                 if (initialState === 'Ringing') {

//                     helpers.log('Call is already in Ringing state, monitoring progression...');
//                 }
                
//                 // Step 4: Monitor call progression and handle all scenarios
//                 const callCompleted = await operations.monitorCallAndEnd();
//                 const finalState = await operations.getCallState();
                
//                 // Step 5: Handle edge cases
//                 if (!callCompleted) {
//                     if (finalState === 'Dispose') {
//                         if(ringingTime !== 0){
//                             ringingTime = Date.now() - ringingStart;
//                         }
//                         helpers.log('Call ended in Dispose state, handling disposition...');
//                         await operations.handleDisposition();
//                         return true;
//                     }
//                     throw new Error(`Call was not completed properly. Final state: "${finalState}"`);
//                 }

//                 helpers.log(`Successfully completed call for customer ${index + 1}`);
//                 return true;
                
//             } catch (error) {
//                 helpers.error(`Error processing customer ${index + 1}:`, error);
//                 // await helpers.screenshot(`customer_${index + 1}_error`);
//                 throw error;
//             }
//         }
//     };

//     // Main execution flow
//     try {
        
//         if (!await operations.checkAgentReady()) {
//             return;
//         }
        
//         helpers.log(`Starting call process for ${this.customers.length} customers`);

//         for (let i = 0; i < this.customers.length; i++) {
//             await operations.processCustomerCall(this.customers[i], i);
//             if (i < this.customers.length - 1) {
//                 await helpers.wait(CONFIG.TIMEOUTS.BETWEEN_CALLS);
//             }
//         }

//         helpers.log('All customer calls processed successfully');
        
//     } catch (error) {
//         helpers.error('Fatal error in main execution:', error);
//         // await helpers.screenshot('main_execution_error');
//         throw error;
//     }
// });






// When('I dial numbers from csv remote on demand', async function () {
//     const csvFilePath = path.join(__dirname, "../../Calling Reports/RemoteOnDemand-call_metrics.csv");               
//     const agentName = this.currentAgent.username;
    
//     const CONFIG = {
//         TIMEOUTS: {
//             CALL_DURATION: 40 * 1000,
//             ELEMENT_VISIBLE: 10000,
//             STATE_CHANGE: 5000,
//             POLL_INTERVAL: 2000,
//             BETWEEN_CALLS: 1000,
//             STATE_MONITORING: 60000
//         },
//         SELECTORS: {
//             PHONE_INPUT: '#phoneNumber',
//             CALL_BUTTON: '#manualcallBtnConnect',
//             STATE_ELEMENT: '.userstate',
//             DISCONNECT_BUTTON: 'button.callBtnDisconnect > i.fa-phone',
//             DISPOSITION_INPUT: 'input.select2-search__field[placeholder="Select Disposition"]',
//             DISPOSITION_OPTION: 'li.select2-results__option',
//             DONE_BUTTON: 'button.callDisposebtn',
//             CUST_NUMBER: 'a#dialScreenCustNumber',
//         },
//         EXPECTED_STATES: ['Ringing', 'Call', 'Dispose'],
//         DISPOSE_TAG: DisposeTag
//     };

//     const helpers = {
//         log: (message) => console.log(message),
//         error: (message, error) => console.error(message, error?.message || error),
//         wait: async (ms) => await this.page.waitForTimeout(ms),
        
//         logCallMetrics: async (timing) => {
//             const row = {
//                 timestamp: new Date().toLocaleTimeString(),
//                 date: new Date().toISOString().split("T")[0],
//                 mobile: timing.mobile,
//                 callSetUpTime: timing.callSetUpTime.toFixed(3),
//                 ringingTime: timing.ringingTime.toFixed(3),
//                 callTime: timing.callTime.toFixed(3),
//                 disposeTime: timing.disposeTime.toFixed(3),
//                 isCallPicked: timing.isCallPicked,
//                 agent_name: agentName
//             };
//             await this.saveToCSV(csvFilePath, row);
//             console.log("📊 CSV row written:", row);
//         }
//     };

//     // Core operations
//     const operations = {
//         checkAgentReady: async () => {
//             const isReady = await this.checkReadyState();
//             if (!isReady) {
//                 helpers.log('Agent is not ready!');
//                 return false;
//             }
            
//             if (this.customers.length === 0) {
//                 helpers.log('CSV file is empty!!!');
//                 return false;
//             }
//             return true;
//         },
        
//         enableCallButton: async () => {
//             await this.page.evaluate(() => {
//                 const button = document.querySelector('#manualcallBtnConnect');
//                 if (button) {
//                     button.disabled = false;
//                     button.style.pointerEvents = 'auto';
//                 }
//             });
//         },

//         // Dial a phone number
//         dialNumber: async (phoneNumber) => {
//             helpers.log(`Dialing number: ${phoneNumber}`);
//             const phoneInput = this.page.locator(CONFIG.SELECTORS.PHONE_INPUT);
//             await phoneInput.waitFor({ state: 'visible', timeout: CONFIG.TIMEOUTS.ELEMENT_VISIBLE });
            
//             await phoneInput.clear();
//             await phoneInput.fill(phoneNumber);
            
//             const enteredValue = await phoneInput.inputValue();
//             helpers.log(`Entered phone number: "${enteredValue}"`);
//             await helpers.wait(2000);
//             return true;
//         },

//         initiateCall: async () => {
//             const callButton = this.page.locator(CONFIG.SELECTORS.CALL_BUTTON);
//             await callButton.waitFor({ state: 'visible', timeout: CONFIG.TIMEOUTS.ELEMENT_VISIBLE });

//             const isEnabled = await callButton.isEnabled();
//             helpers.log(`Call button enabled: ${isEnabled}`);
            
//             if (!isEnabled) {
//                 await operations.enableCallButton();
//                 await helpers.wait(1000);
//             }
            
//             await callButton.click();
//             helpers.log('Call button clicked successfully');
//             await helpers.wait(3000);
//         },
        
//         getCallState: async () => {
//             const stateElement = this.page.locator(CONFIG.SELECTORS.STATE_ELEMENT);
//             const state = await stateElement.textContent();
//             return state.trim();
//         },

//         endCall: async () => {
//             const disconnectButton = this.page.locator(CONFIG.SELECTORS.DISCONNECT_BUTTON);
//             await helpers.wait(37 * 1000);
            
//             if (await disconnectButton.isVisible({ timeout: 5000 })) {
//                 await disconnectButton.click();
//                 helpers.log('✓ Call ended using disconnect button');
//                 return true;
//             }
            
//             return false;
//         },

//         monitorStateUntilReached: async (targetState, timeoutMs = CONFIG.TIMEOUTS.STATE_MONITORING) => {
//             const startTime = Date.now();
//             let lastLoggedState = '';

//             helpers.log(`Monitoring state until "${targetState}" is reached...`);

//             while (Date.now() - startTime < timeoutMs) {
//                 try {
//                     const currentState = await operations.getCallState();

//                     if (currentState !== lastLoggedState) {
//                         helpers.log(`Current state: "${currentState}" at ${Math.round((Date.now() - startTime) / 1000)}s`);
//                         lastLoggedState = currentState;
//                     }

//                     if (currentState === targetState) {
//                         helpers.log(`✓ Target state "${targetState}" reached`);
//                         return true;
//                     }

//                     await helpers.wait(CONFIG.TIMEOUTS.POLL_INTERVAL);
//                 } catch (error) {
//                     helpers.error('Error during state monitoring:', error);
//                 }
//             }
//             const finalState = await operations.getCallState();
//             helpers.log(`Timeout: Target state "${targetState}" not reached. Final state: "${finalState}"`);
//             return false;
//         },
//         monitorCallAndEnd: async (timing) => {
//             const startTime = Date.now();
//             let lastLoggedState = '';
//             let callEnded = false;
//             let currentExpectedStateIndex = 0;
//             helpers.log(`Monitoring call states for ${CONFIG.TIMEOUTS.CALL_DURATION / 1000} seconds...`);
//             while (Date.now() - startTime < CONFIG.TIMEOUTS.CALL_DURATION && !callEnded) {
//                 try {
//                     const currentState = await operations.getCallState();
//                     if (currentState !== lastLoggedState) {
//                         helpers.log(`Current state: "${currentState}" at ${Math.round((Date.now() - startTime) / 1000)}s`);
//                         lastLoggedState = currentState;
//                         // CAPTURE TIMING WHEN STATES CHANGE
//                         if (currentState === 'Ringing' && timing.ringingStart === 0) {
//                             timing.ringingStart = Date.now();
//                             timing.callSetUpTime = (timing.ringingStart - timing.callSetUpStart) / 1000;
//                             helpers.log(`📞 Call setup time: ${timing.callSetUpTime}s`);
//                         }
//                         else if (currentState === 'Call') {
//                             timing.isCallPicked = true;
//                             timing.callStart = Date.now();
//                             if (timing.ringingStart > 0) {
//                                 timing.ringingTime = (timing.callStart - timing.ringingStart) / 1000;
//                                 helpers.log(`🔔 Ringing time: ${timing.ringingTime}s`);
//                             }
//                             helpers.log('✅ Call picked up!');
//                         }
//                         else if (currentState === 'Dispose') {
//                             timing.disposeStart = Date.now();
//                             // Calculate call time only if call was picked up
//                             if (timing.isCallPicked && timing.callStart > 0) {
//                                 timing.callTime = (timing.disposeStart - timing.callStart) / 1000;
//                                 helpers.log(`📞 Call time: ${timing.callTime}s`);
//                             }
//                             // If call wasn't picked, calculate ringing time
//                             else if (timing.ringingStart > 0) {
//                                 timing.ringingTime = (timing.disposeStart - timing.ringingStart) / 1000;
//                                 helpers.log(`🔔 Ringing time (unanswered): ${timing.ringingTime}s`);
//                             }
//                             helpers.log('Dispose state detected, handling disposition...');
//                             await operations.handleDisposition(timing);
//                             callEnded = true;
//                             break;
//                         }
//                     }
//                     // Track expected state progression - REMOVE call ending logic from here
//                     if (currentExpectedStateIndex < CONFIG.EXPECTED_STATES.length) {
//                         const expectedState = CONFIG.EXPECTED_STATES[currentExpectedStateIndex];        
//                         if (currentState === expectedState) {
//                             helpers.log(`✓ Reached expected state: "${expectedState}"`);
//                             currentExpectedStateIndex++;
//                         }
//                     }
//                     await helpers.wait(CONFIG.TIMEOUTS.POLL_INTERVAL);
//                 } catch (error) {
//                     helpers.error('Error during state monitoring:', error);
//                 }
//             }
//             return callEnded;
//         },
//         // Handle disposition after call ends
//         handleDisposition: async (timing) => {
//             try {
//                 // Get mobile number
//                 const mobileSelector = this.page.locator(CONFIG.SELECTORS.CUST_NUMBER);
//                 await mobileSelector.waitFor({ state: 'visible', timeout: 5000 });
//                 timing.mobile = await mobileSelector.textContent();   
//                 helpers.log(`Handling disposition for mobile: ${timing.mobile}`);
//                 // Check if we're already in Dispose state
//                 const currentState = await operations.getCallState();
//                 if (currentState !== 'Dispose') {
//                     helpers.log(`Not in Dispose state, current state: "${currentState}". Waiting for Dispose state...`);
//                     const disposeReached = await operations.monitorStateUntilReached('Dispose');
//                     if (!disposeReached) {
//                         throw new Error('Dispose state not reached within timeout');
//                     }
//                 }
//                 helpers.log('In Dispose state, proceeding with disposition...');
//                 const inputField = this.page.locator(CONFIG.SELECTORS.DISPOSITION_INPUT);
//                 await inputField.waitFor({ state: 'visible', timeout: 15000 });
//                 await inputField.click();
//                 await inputField.fill(CONFIG.DISPOSE_TAG);
//                 const disposeOption = this.page.locator(`${CONFIG.SELECTORS.DISPOSITION_OPTION}:has-text("${CONFIG.DISPOSE_TAG}")`);
//                 await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
//                 await disposeOption.click();
//                 helpers.log(`Selected dispose tag: ${CONFIG.DISPOSE_TAG}`);
//                 await helpers.wait(3000);
//                 // Click DONE button after disposition
//                 await operations.clickDoneButton(timing);
//                 const newState = await operations.getCallState();
//                 helpers.log('Disposition handled. Current state: ' + newState);
//                 return true;
//             } catch (error) {
//                 helpers.error(`Error handling disposition "${CONFIG.DISPOSE_TAG}":`, error);
//                 throw error;
//             }
//         },

//         // Click final DONE button
//         clickDoneButton: async (timing) => {
//             try {
//                 const doneButton = this.page.locator(CONFIG.SELECTORS.DONE_BUTTON, { hasText: 'DONE' });
//                 await doneButton.waitFor({ state: 'visible', timeout: 15000 });       
//                 // Calculate dispose time
//                 if (timing.disposeStart > 0) {
//                     timing.disposeTime = (Date.now() - timing.disposeStart) / 1000;
//                     helpers.log(`📋 Dispose time: ${timing.disposeTime}s`);
//                 }
//                 // Log metrics BEFORE clicking DONE
//                 await helpers.logCallMetrics(timing);
//                 await doneButton.click();
//                 helpers.log('Clicked final DONE button after disposition');
//                 await helpers.wait(5000);
//                 const finalState = await operations.getCallState();
//                 helpers.log(`Final state after complete flow: "${finalState}"`);
//                 return true;
//             } catch (error) {
//                 helpers.error('Error clicking final DONE button:', error);
//                 return false;
//             }
//         },
//         // Process a single customer call
//         processCustomerCall: async (customer, index) => {
//             helpers.log(`Processing customer ${index + 1}: ${customer.phone}`);
//             // Initialize timing for this customer
//             const timing = {
//                 callSetUpStart: 0,
//                 callSetUpTime: 0,
//                 ringingStart: 0,
//                 ringingTime: 0,
//                 callStart: 0,
//                 callTime: 0,
//                 disposeStart: 0,
//                 disposeTime: 0,
//                 isCallPicked: false,
//                 mobile: '-'
//             };
//             try {
//                 // Step 1: Dial number and initiate call
//                 await operations.dialNumber(customer.phone);
//                 // Start timing when call button is clicked
//                 timing.callSetUpStart = Date.now();
//                 await operations.initiateCall();
//                 // Step 2: Get initial state after dialing
//                 const initialState = await operations.getCallState();
//                 helpers.log(`Initial state after dialing: "${initialState}"`);
//                 // If initial state is already Ringing, update timing immediately
//                 if (initialState === 'Ringing') {
//                     timing.ringingStart = Date.now();
//                     timing.callSetUpTime = (timing.ringingStart - timing.callSetUpStart) / 1000;
//                     helpers.log(`📞 Call setup time (immediate): ${timing.callSetUpTime}s`);
//                     helpers.log('Call is already in Ringing state, monitoring progression...');
//                 }
//                 // Step 3: Monitor call progression and handle all scenarios
//                 const callCompleted = await operations.monitorCallAndEnd(timing);
//                 const finalState = await operations.getCallState();
//                 // Step 4: Handle edge cases
//                 if (!callCompleted) {
//                     if (finalState === 'Dispose') {
//                         helpers.log('Call ended in Dispose state, handling disposition...');
//                         await operations.handleDisposition(timing);
//                         return true;
//                     }
//                     else{
//                         await operations.monitorCallAndEnd(timing);
//                     } 
//                     throw new Error(`Call was not completed properly. Final state: "${finalState}"`);
//                 }
//                 helpers.log(`Successfully completed call for customer ${index + 1}`);
//                 return true;
//             } catch (error) {
//                 helpers.error(`Error processing customer ${index + 1}:`, error);
//                 throw error;
//             }
//         }
//     };

    
//     try {
//         if (!await operations.checkAgentReady()) {
//             return;
//         }
//         helpers.log(`Starting call process for ${this.customers.length} customers`);
//         for (let i = 0; i < this.customers.length; i++) {
//             await operations.processCustomerCall(this.customers[i], i);
//             if (i < this.customers.length - 1) {
//                 await helpers.wait(CONFIG.TIMEOUTS.BETWEEN_CALLS);
//             }
//         }
//         helpers.log('All customer calls processed successfully');
//     } catch (error) {
//         helpers.error('Fatal error in main execution:', error);
//         throw error;
//     }
// });




When('I dial numbers from csv remote on demand', async function(){
    
    const csvFilePath = path.join(__dirname, "../../Calling Reports/RemoteOnDemand-call_metrics.csv");               
    const agentName = this.currentAgent.username;

    const logCallMetrics = async (mobile, callSetUpTime, ringingTime, callTime, disposeTime, isCallPicked) => {
        const callMet = this.callingInfo;

        const row = {
            timestamp: new Date().toLocaleTimeString(),
            date: new Date().toISOString().split("T")[0],
            mobile: mobile,
            callSetUpTime: callSetUpTime.toFixed(3),
            ringingTime: ringingTime.toFixed(3),
            callTime: isCallPicked ? callTime.toFixed(3) : toString(0),
            disposeTime: disposeTime.toFixed(3),
            isCallPicked: String(isCallPicked),
            agent_name: agentName
        };
        
        callMet.forEach(obj => {
            Object.assign(row, obj);
        });

        await this.saveToCSV(csvFilePath, row);
        console.log("📊 CSV row written:", row);
    }
        try {
            if (this.customers.length === 0) {
                helpers.log('CSV file is empty!!!');
                return false;
            }
            
            console.log(`Starting call process for ${this.customers.length} customers`);
            for (let i = 0; i < this.customers.length; i++) {         
                let callSetUpStart = 0;
                let callSetUpTime = 0;
                let ringingStart = 0;
                let ringingTime = 0;
                let disposeStart= 0;
                let disposeTime = 0;
                let callStart = 0;
                let callTime = 0;
                let isCallPicked = false;
                state = await this.getLiveState();

                if(state != 'ready'){
                    throw new Error("Agent is not ready to make the calls...")
                }
                console.log(`Processing customer ${i + 1}: ${this.customers[i].phone}`);
                let mobile = this.customers[i].phone;
                try{
                    
                    let phoneNumber = this.customers[i].phone;
                    console.log(`Dialing Number : ${phoneNumber}`);
                    const phoneInput = this.page.locator('#phoneNumber');
                    await phoneInput.waitFor({ state: 'visible', timeout: 5000 });
                    await phoneInput.clear();
                    await phoneInput.fill(phoneNumber);

                    const enteredValue = await phoneInput.inputValue();
                    console.log(`Entered Value  : ${enteredValue}`);
                    await this.page.waitForTimeout(2000);

                    // initiate the call    

                    const callButton = await this.page.locator('#manualcallBtnConnect');
                    await callButton.waitFor({ state: 'visible', timeout: 5000 });
                    const isEnabled = await callButton.isEnabled();
                    if(!isEnabled){
                        await this.page.evaluate(()=>{
                            const button = document.querySelector('#manualcallBtnConnect');
                            if(button){
                                button.disabled = false;
                            }
                        });
                    }
                    
                    callSetUpStart = Date.now();
                    await callButton.click();
                    callSetUpStart = Date.now();
                    console.log('Manual Call initiated Successfully!');
                    await this.page.waitForTimeout(2000);
                    
                    let state = await this.getLiveState();
                    console.log("Initial State After dialing : " + state);
                    if(state === 'connecting'){
                        console.log(`Waiting For agent to pick The call. State : ${state}`);
                        while(state === 'connecting'){
                            state = await this.getLiveState();
                        }
                    }
                    
                    if(state === 'ringing'){
                        ringingStart = Date.now();
                        callSetUpTime = (ringingStart - callSetUpStart) / 1000;
                        console.log(`Call Set Up Time  ${callSetUpTime}s `);
                        console.log('Call is in Ringing state, monitoring progression...');
                        while(state === 'ringing'){
                            state = await this.getLiveState();
                        }

                        if(state === 'call'){
                            isCallPicked = true;
                            callStart = Date.now();
                            console.log("Customer Has pciked Up the call...")
                            ringingTime = (callStart - ringingStart) / 1000;
                            const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');
                            const max_call_time = 34 * 1000;
                            await this.page.waitForTimeout(3000);
                            await this.getCallParam();
                            

                            while(state === 'call' && Date.now() - callStart <= max_call_time){
                                state = await this.getLiveState();
                            }
                            
                            callTime = (Date.now() - callStart) /1000;
                            if(await disconnectButton.isVisible({timeout : 5000})){
                                await disconnectButton.click();
                                await this.page.waitForTimeout(1000);
                                state = await this.getLiveState();
                                console.log(`Call Ended with state : ${state}`);
                            }
                        }
                        await this.page.waitForTimeout(1000);
                        state = await this.getLiveState();

                        if(state =='dispose'){
                            disposeStart = Date.now();
                            if(ringingTime == 0){
                                ringingTime = (disposeStart - ringingStart) / 1000;
                            }
                            console.log("Handling Dispose ");

                            try{
                                state = await this.getLiveState();
                                console.log('In Dispose state, proceeding with disposition...');
                                
                                const inputField = this.page.locator('input.select2-search__field[placeholder="Select Disposition"]');
                                await inputField.waitFor({ state: 'visible', timeout: 15000 });
                                
                                await inputField.click();
                                await inputField.fill(DisposeTag);
                                
                                const disposeOption = this.page.locator(`${'li.select2-results__option'}:has-text("${DisposeTag}")`);
                                await disposeOption.waitFor({ state: 'visible', timeout: 10000 });
                                await disposeOption.click();
                                console.log(`Disposition Selected : "${DisposeTag}"`);
                                
                                const doneButton = this.page.locator('button.callDisposebtn', { hasText: 'DONE' });
                                await doneButton.waitFor({ state: 'visible', timeout: 15000 });
                                disposeTime = (Date.now() - disposeStart) / 1000;
                                await logCallMetrics(mobile, callSetUpTime, ringingTime, callTime, disposeTime, isCallPicked);
                                await doneButton.click();
                                console.log('Clicked final DONE button after disposition');
                            }
                            catch(error){
                                console.log("Could not handle dispose....." + error);
                            }
                        }
                        await this.page.waitForTimeout(5000);
                    }
                }
                catch(error){
                    console.log(`Error dialing customer Number : ${error}`);
                }
                if (i < this.customers.length - 1) {
                    await this.page.waitForTimeout(4000);
                }
            }
        }
        catch(error){
            console.log(`Failed to perform step!!!!!! + ${error}`);
        }
});