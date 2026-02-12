const {  When, Then } = require('@cucumber/cucumber');
const { expect } = require('chai');  
const path = require('path');                 
const { DisposeTag } = require('../support/constants');

Then('I call customers from csv - web', async function(){
    
    let state = await this.getLiveState();
  try {
      if(state == 'ready'){
        console.log("Agent is ready to make calls....");
    }
} catch (error) {
    console.log(`Error : ${error}`);
}
const csvFilePath = path.join(__dirname, "../../Calling Reports/WebManual-Call_metrics.csv");               
const agentName = this.currentAgent.username;
let mobile = '';
const logCallMetrics = async (mobile, ringingTime, callTime, disposeTime, isCallPicked) => {
    
    const callMet = this.callingInfo;
    let row = {
        timestamp: new Date().toLocaleTimeString(),
        date: new Date().toISOString().split("T")[0],
        mobile : mobile,
        ringingTime : ringingTime.toFixed(3),
        callTime : callTime.toFixed(3),
        disposeTime : disposeTime,
        isCallPicked: String(isCallPicked),
        agent_name: agentName,
        variableCampaignId : callMet.length == 0 ? '-' : callMet[0]['variableCampaignId'],
        variableProcessId : callMet.length == 0 ? '-' : callMet[1]['variableProcessId'],
        variableProcessName : callMet.length ==0 ? '-' : callMet[2]['variableProcessName'],
        variableLeadsetId : callMet.length ==0 ? '-' : callMet[3]['variableLeadsetId'],
        variableLeadsetName : callMet.length ==0 ? '-' : callMet[4]['variableLeadsetName']
    };
    
    await this.saveToCSV(csvFilePath, row);
    console.log("📊 CSV row written:", row);
  }


  for (let i = 0; i < this.customers.length; i++) {                

    let ringingStart = 0;
    let ringingTime = 0;
    let disposeStart= 0;
    let disposeTime = 0;
    let callStart = 0;
    let callTime = 0;
    let isCallPicked = false;
    mobile = this.customers[i].phone;
    state = await this.getLiveState();

    if(state === 'dispose'){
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
                    console.log(`Disposition Selected : ${DisposeTag}`);
                    
                    const doneButton = this.page.locator('button.callDisposebtn', { hasText: 'DONE' });
                    await doneButton.waitFor({ state: 'visible', timeout: 15000 });
                    disposeTime = (Date.now() - disposeStart) / 1000;
                    await logCallMetrics(mobile, ringingTime, callTime, disposeTime, isCallPicked);
                    await doneButton.click();
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(7000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
        }
    }

    console.log(`Current State before dialing : ${state}`);
        await this.page.waitForTimeout(2000);
    console.log(`Current State After dialing : ${state}`);

    if(state != 'ready'){
        throw new Error("Agent is not ready to make the calls ...");
    }

    console.log(`Processing customer ${i + 1}: ${this.customers[i].phone}`);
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


        await callButton.click();
        console.log('Manual Call initiated Successfully!');
        await this.page.waitForTimeout(2000);
        state = await this.getLiveState();


        console.log("Initial State After dialing : " + state);
        state = await this.getLiveState();


        if(state === 'ringing'){
            ringingStart = Date.now();
            console.log('Call is in Ringing state, monitoring progression...');
            while(state === 'ringing'){
                state = await this.getLiveState();
            }

            if(state === 'call'){
                console.log("Handling Calling state...")
                isCallPicked = true;
                callStart = Date.now();
                ringingTime = (callStart - ringingStart) / 1000;
                const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');
                const max_call_time = 15 * 1000;
                
                await this.getCallParam();

                while(state === 'call' && Date.now() - callStart <= max_call_time){
                    state = await this.getLiveState();
                }
                
                callTime = (Date.now() - callStart) / 1000;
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
                console.log(`Dispose Start Time  : ${disposeStart}`);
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
                    console.log(`Dispose End time  : ${disposeTime}\nThier Difference  :`  + disposeTime - disposeStart);

                    await doneButton.click();
                    await logCallMetrics(mobile, ringingTime, callTime, disposeTime, isCallPicked);
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(7000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
                }
            }
        }


        else if(state =='dispose'){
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

                    await doneButton.click();
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(7000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
                }
            }


        else if(state === 'call'){
            isCallPicked = true;
            let mobile = await this.page.waitForSelector('a#dialScreenCustNumber');
            callStart = Date.now();
            ringingTime = (callStart - ringingStart) / 1000;
            const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');
            const max_call_time = 15 * 1000;
            
            await this.getCallParam();
            while(state === 'call' && Date.now() - callStart <= max_call_time){
                state = await this.getLiveState();
            }
            
            callTime = (Date.now() - callStart) / 1000;
            if(await disconnectButton.isVisible({timeout : 5000})){
                await disconnectButton.click();
                await this.page.waitForTimeout(1000);
                state = await this.getLiveState();
                console.log(`Call Ended with state : ${state}`);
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
                    console.log(`disposeStart : ${disposeStart}`);
                    console.log(`disposeEnd : ${disposeTime}`);

                    await doneButton.click();
                    await logCallMetrics(mobile, ringingTime, callTime, disposeTime, isCallPicked);
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(7000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
                }
            }
        }



        
    }
    catch(error){
        console.log(`Error dialing customer Number : ${error}`);
    }
    if (i < this.customers.length - 1) {
        await this.page.waitForTimeout(4000);
    }
  }
});

