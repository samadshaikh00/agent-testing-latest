const { Then } = require("@cucumber/cucumber")
const {  When} = require('@cucumber/cucumber');
const { expect } = require('chai');            
const path = require('path');        
const { DisposeTag, MAXCallTime } = require('../support/constants');



const csvFilePath = path.join(__dirname, "../../Calling Reports/RemoteBridgeManualCallMetric.csv");


Then('I dial manual calls', async function(){
    const agentName = this.currentAgent.username;

  
    let isCallPicked = '';
    let ringingStart = 0;
    let ringingTime = 0;
    let disposeStart= 0;
    let disposeTime = 0;
    let callStart = 0;
    let callTime = 0;
    let mobile = '';
    const logCallMetrics = async (mobile, callTime, disposeTime, isCallPicked) => {
        const callMet = this.callingInfo;

        if (mobile) {
        let row = {
            timestamp: new Date().toLocaleTimeString(),
            date: new Date().toISOString().split("T")[0],
            mobile : mobile,
            ringingTime : ringingTime.toFixed(3),
            callTime : callTime.toFixed(3),
            disposeTime : disposeTime,
            isCallPicked: String(isCallPicked),
            agent_name: agentName,
            variableCampaignId : callMet.length ==0 ? '-' : callMet[0].variableCampaignId,
            variableProcessId : callMet.length ==0 ? '-' : callMet[1].variableProcessId,
            variableProcessName : callMet.length ==0 ? '-' : callMet[2].variableProcessName,
            variableLeadsetId : callMet.length ==0 ? '-' : callMet[3].variableLeadsetId,
            variableLeadsetName : callMet.length ==0 ? '-' : callMet[4].variableLeadsetName
        };
            
        await this.saveToCSV(csvFilePath, row);
        console.log("CSV row written:", row);
        this.callingInfo = [];
        return true;
    }
      return false;
    };
  
    const handleDisposeState =  async () => {
        console.log("Handling Dispose... ");
        
        disposeStart = Date.now();
        

        try{
            if(ringingStart == 0){
                ringingTime = 0;
            }
            else{
                ringingTime = (disposeStart - ringingStart)/1000;
            }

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
            await logCallMetrics(mobile, callTime, disposeTime, isCallPicked);
            await doneButton.click();
            console.log('Clicked final DONE button after disposition');
            await this.page.waitForTimeout(7000);

        }
        catch(error){
            throw new Error(`Could not handle dispose..... ${error}`);
        }
    }

    const handleCallState = async () => {
        isCallPicked = true;
        console.log("Handling Call State .... ");
        callStart = Date.now();
        ringingTime = (callStart - ringingStart) / 1000;
        const disconnectButton = this.page.locator('button.callBtnDisconnect > i.fa-phone');

        state = await this.getLiveState();

        while(state =='call' && Date.now() - callStart <= MAXCallTime){
            state = await this.getLiveState();
        }
        
        callTime = (Date.now() - callStart) /1000;
        if(await disconnectButton.isVisible({timeout : 5000})){
            await disconnectButton.click();
            await this.page.waitForTimeout(1000);
            state = await this.getLiveState();
            console.log(`Call Ended with state : ${state}`);
        }
        state = await this.getLiveState();
        await this.page.waitForTimeout(2000);   
    }



    // ṃain execution
    let state = await this.getLiveState();
    let startTime = Date.now();
    let agentPickUpTime = 60 * 1000;
    
    while(state != 'ready' && Date.now() - startTime < agentPickUpTime) {
        state = await this.getLiveState();
        this.page.waitForTimeout(5000);
    }

    if(state !== 'ready'){
        throw new Error("Agent did not pick up the call.....");
    }

    for(let i=0; i<this.customers.length; i++){
        
        ringingStart = 0;
        ringingTime = 0;
        disposeStart= 0;
        disposeTime = 0;
        callStart = 0;
        callTime = 0;
        isCallPicked = false;
        state = await this.getLiveState();
        if(state != 'ready'){
            console.log("Agent is Not in ready State, Logging Out...  " + state);
            await this.page.waitForTimeout(2500);
            await this.page.click("span.menuTitle");
            await this.page.waitForTimeout(2000);
            await this.page.click(".fa-stack .fa-power-off");
            await this.page.waitForTimeout(1000);
            const url = this.page.url();
            expect(url).to.contain("/login");
            console.log("Logout successful for Agent : " + this.currentAgent.username + '\n');
            break;
        }

        console.log(`Processing customer ${i + 1}: ${this.customers[i].phone}`);
        mobile = this.customers[i].phone;
        try{
            console.log(`agent ${agentName} has dialed mobile : ${mobile}`);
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
            await this.page.waitForTimeout(2000);
            await this.getCallParam();
            console.log('Manual Call initiated Successfully!');
            await this.page.waitForTimeout(2000);
            let state = await this.getLiveState();
            console.log("Initial State After dialing : " + state); 
            
            
            if(state === 'ringing'){
                ringingStart = Date.now();
                console.log('Call is in Ringing state, monitoring progression...');
                while(state === 'ringing'){
                    state = await this.getLiveState();
                }

                if(state === 'call'){
                    await handleCallState();
                }
                await this.page.waitForTimeout(1000);
                state = await this.getLiveState();

                if(state =='dispose'){
                    await handleDisposeState();
                }
            }
            state = await this.getLiveState();
            if(state === 'call'){
                await handleCallState();
            }
            state = await this.getLiveState();
            if(state === 'dispose'){
                ringingStart = 0;
                await handleDisposeState();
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