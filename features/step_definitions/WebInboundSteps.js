const {  When, Then } = require('@cucumber/cucumber');
const { expect } = require('chai');  
const path = require('path');
const { DisposeTag } = require('../support/constants');     





Then('I receive inbound calls-web', async function(){
  await this.page.waitForTimeout(5000);
  let state = await this.getLiveState();
    console.log("Waiting for inbound call.....................")
  try {
    if(state == 'ready'){
        console.log("Agent is ready to make calls....");
    }
  } catch (error) {
    console.log("Agent is not ready" + error);
    throw new error;
  }
  const csvFilePath = path.join(__dirname, "../../Calling Reports/WebInbound-call_metrics.csv");               
  const agentName = this.currentAgent.username;

  const logCallMetrics = async (mobile, connectingTime, callTime, disposeTime, isCallPicked) => {
    
    const callMet = this.callingInfo;
    let row = {
        timestamp: new Date().toLocaleTimeString(),
        date: new Date().toISOString().split("T")[0],
        mobile : mobile,
        connectingTime : connectingTime.toFixed(3),
        callTime : callTime.toFixed(3),
        disposeTime : disposeTime,
        isCallPicked: String(true),
        agent_name: agentName,
        variableCampaignId : callMet.length == 0 ? '-' : callMet[0]['variableCampaignId'],
        variableProcessId : callMet.length == 0 ? '-' : callMet[1]['variableProcessId'],
        variableProcessName : callMet.length ==0 ? '-' : callMet[2]['variableProcessName'],
        variableLeadsetId : callMet.length ==0 ? '-' : callMet[3]['variableLeadsetId'],
        variableLeadsetName : callMet.length ==0 ? '-' : callMet[4]['variableLeadsetName']
    };

    
    await this.saveToCSV(csvFilePath, row);
    console.log("📊 CSV row written: ", row);
  }


  state = await this.getLiveState();
  
    if(state == 'ready'){
            let connectingTime = 0;
            let connectingStartTime = 0;
            let callTime = 0;
            let callStartTime = 0;
            let disposeStart = 0;
            let disposeTime = 0;
            let mobile = '';
            console.log("Agent is ready!-------------------------------------------------------------");
            while(state == 'ready' || state == 'connecting'){
                state = await this.getLiveState();
                if(state == 'connecting'){
                connectingStartTime = Date.now();
                await this.page.waitForTimeout(4000);
                console.log("Connecting detected--------------------------------");
                const inboundAcceptBtn = await this.page.locator('button.incommingCallAccept');
                await inboundAcceptBtn.click();
                await this.page.waitForTimeout(5000);
                state = await this.getLiveState();
                
                if(state === 'call'){
                    await this.getCallParam();
                    let mobileSelector  =  await this.page.locator('a#dialScreenCustNumber');
                    await mobileSelector.waitFor({ state: 'visible', timeout: 5000 });
                    mobile = await mobileSelector.textContent();
                    callStartTime = Date.now();
                    connectingTime = (callStartTime - connectingStartTime) / 1000;
                    isCallPicked = true;
                    const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');
                    const max_call_time = 15 * 1000;
                    

                    while(state === 'call' && Date.now() - callStartTime <= max_call_time){
                        state = await this.getLiveState();
                    }
                    
                    callTime = (Date.now() - callStartTime) / 1000;
                    if(await disconnectButton.isVisible({timeout : 5000})){
                        await disconnectButton.click();
                        await this.page.waitForTimeout(1000);
                        state = await this.getLiveState();
                        console.log(`Call Ended with state : ${state}`);
                    }
                }
                state = await this.getLiveState();
                if(state =='dispose'){
                    disposeStart = Date.now();
                    if(connectingTime == 0){
                        connectingTime = (disposeStart - connectingStartTime) / 1000;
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
                        await logCallMetrics(mobile, connectingTime, callTime, disposeTime, isCallPicked);
                        await doneButton.click();
                        console.log('Clicked final DONE button after disposition');
                        await this.page.waitForTimeout(7000);
                    }
                    catch(error){
                        console.log("Could not handle dispose....." + error);
                    }
                }
            }
            await this.page.waitForTimeout(4000);
            state = await this.getLiveState();
            
            }  
    }
    else if(state == 'connecting'){
        let connectingTime = 0;
        let connectingStartTime = 0;
        let callTime = 0;
        let callStartTime = 0;
        let disposeStart = 0;
        let disposeTime = 0;
        state = await this.getLiveState();

        while(state == 'ready' || state == 'connecting'){
        
        state = await this.getLiveState();
        if(state == 'connecting'){
            connectingStartTime = Date.now();
            await this.page.waitForTimeout(4000);
            console.log("Connecting detected--------------------------------");
            const inboundAcceptBtn = await this.page.locator('button.incommingCallAccept');
            await inboundAcceptBtn.click();
            await this.page.waitForTimeout(5000);
            state = await this.getLiveState();
            
            if(state === 'call'){
                let mobileSelector  =  await this.page.locator('a#dialScreenCustNumber');
                await mobileSelector.waitFor({ state: 'visible', timeout: 5000 });
                mobile = await mobileSelector.textContent();
                callStartTime = Date.now();
                connectingTime = (callStartTime - connectingStartTime) / 1000;
                isCallPicked = true;
                const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');
                const max_call_time = 15 * 1000;
                

                while(state === 'call' && Date.now() - callStartTime <= max_call_time){
                    state = await this.getLiveState();
                }
                
                callTime = (Date.now() - callStartTime) / 1000;
                if(await disconnectButton.isVisible({timeout : 5000})){
                    await disconnectButton.click();
                    await this.page.waitForTimeout(1000);
                    state = await this.getLiveState();
                    console.log(`Call Ended with state : ${state}`);
                }
            }
            state = await this.getLiveState();
            if(state =='dispose'){
                disposeStart = Date.now();
                if(connectingTime == 0){
                    connectingTime = (disposeStart - connectingStartTime) / 1000;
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
                    await logCallMetrics(mobile, connectingTime, callTime, disposeTime, isCallPicked);
                    await doneButton.click();
                    console.log('Clicked final DONE button after disposition');
                    await this.page.waitForTimeout(7000);
                }
                catch(error){
                    console.log("Could not handle dispose....." + error);
                }
            }
        }
        await this.page.waitForTimeout(4000);
        state = await this.getLiveState();
        
        }
    }




});

