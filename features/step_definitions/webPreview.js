const {  When, Then } = require('@cucumber/cucumber');
const { expect } = require('chai');  
const path = require('path');





Then('I call customers using preview bucket', async function(){
    const disposeTag = this.disposeTag;
    
    // Initialize timing variables at the start
    let ringingStartTime = 0;
    let callStartTime = 0;
    let callTime = 0;
    let disposeStartTime = 0;
    let disposeTime = 0;
    let mobile = null;
    let isCallPicked = false;
    let ringingTime = 0;



    const handleDisposeState = async (mobile) => {
        console.log("Handling DISPOSE state...");
        if(!mobile){
            const working = this.page.locator("a#dialScreenCustNumber");
            await working.waitFor({ state: "visible", timeout: 5000 });
            const working_number = await working.textContent();
            console.log(`Dialed number: ${working_number}`);
            mobile = working_number;
        }
        try {
            await this.page.waitForTimeout(3000); 
            await selectDisposition();
            await clickDoneButton();
            
            disposeTime = (Date.now() - disposeStartTime) / 1000;
            
            await logCallMetrics(mobile, ringingTime, callTime, disposeTime, isCallPicked);
            console.log("Disposition handled successfully");
        } catch (error) {
            console.log("Error handling dispose state:", error.message);
            throw error;
        }
    };

    const selectDisposition = async () => {
        try {
            console.log("Selecting disposition...");
            
            const inputField = this.page.locator('input.select2-search__field[placeholder="Select Disposition"]');
            await inputField.waitFor({ state: "visible", timeout: 10000 });
            await inputField.click({ force: true });
            await this.page.waitForTimeout(1000);
            
            await inputField.fill(disposeTag);
            await this.page.waitForTimeout(2000);
            
            const disposeOption = this.page.locator(`li.select2-results__option:has-text("${disposeTag}")`);
            await disposeOption.waitFor({ state: "visible", timeout: 10000 });
            await disposeOption.click({ force: true });
            
            console.log(`Selected disposition: ${disposeTag}`);
            await this.page.waitForTimeout(2000);
        } catch (error) {
            console.log("Error selecting disposition:", error.message);
            throw error;
        }
    };

    const clickDoneButton = async () => {
        try {
            const buttonLocator = this.page.locator('button.callDisposebtn:has-text("DONE")');
            await buttonLocator.waitFor({ state: "visible", timeout: 10000 });
            await buttonLocator.click();
            console.log("Clicked DONE button");
            await this.page.waitForTimeout(1500);
        } catch (error) {
            console.log("Error clicking DONE button:", error.message);
            throw error;
        }
    };

    const handleCallState = async () => {
        console.log("Handling CALL state...");
        try {

            const working = this.page.locator("a#dialScreenCustNumber");
            await working.waitFor({ state: "visible", timeout: 5000 });
            const working_number = await working.textContent();
            console.log(`Dialed number: ${working_number}`);
            await this.page.waitForTimeout(2000);
            state = await this.getLiveState();
            let callDisconnectButton = null;

            if(state === 'call'){
                callDisconnectButton = this.page.locator("button.callBtnDisconnect > i.fa-phone");
                await callDisconnectButton.waitFor({ state: "visible", timeout: 5000 });
            }
            
            const callEndTime = Date.now();
            const callDuration = (callEndTime - callStartTime) / 1000;
            
            await this.getCallParam();
            if(state == 'call' && callDisconnectButton != null){
                await callDisconnectButton.click();
            }
            console.log("Call disconnected");
            disposeStartTime = Date.now();

            
            return { mobile: working_number, callDuration };

        } catch (error) {
            console.log("Error handling call state:", error.message);
            throw error;
        }
    };

    let state = await this.getLiveState();
    try {
        if(state == 'ready'){
            console.log("Agent is ready to make calls....");
        } else {
            console.log("Agent is not ready - web");
        }
    } catch (error) {
        console.log(`Error : ${error}`);
    }

    const csvFilePath = path.join(__dirname, "../../Calling Reports/WebPreview-Call_metrics.csv");               
    const agentName = this.currentAgent.username;
    
    const logCallMetrics = async (mobile, ringingTime, callTime, disposeTime, isCallPicked) => {
        const callMet = this.callingInfo;
        
        let row = {
            timestamp: new Date().toLocaleTimeString(),
            date: new Date().toISOString().split("T")[0],
            mobile : mobile,
            callTime : callTime.toFixed(3),
            disposeTime : disposeTime,
            ringingTime : ringingTime.toFixed(3),
            isCallPicked: String(isCallPicked),
            agent_name: agentName,
            variableCampaignId : callMet.length ==0 ? '-' : callMet[0]['variableCampaignId'],
            variableProcessId : callMet.length ==0 ? '-' : callMet[1]['variableProcessId'],
            variableProcessName : callMet.length ==0 ? '-' : callMet[2]['variableProcessName'],
            variableLeadsetId : callMet.length ==0 ? '-' : callMet[3]['variableLeadsetId'],
            variableLeadsetName : callMet.length ==0 ? '-' : callMet[4]['variableLeadsetName']
        };
        
        await this.saveToCSV(csvFilePath, row);
        console.log("📊 CSV row written:", row);
    }

    

    await this.page.waitForTimeout(3000);
    state = await this.getLiveState(); 

    if(state === 'preview'){
        console.log("State is already preview!");
    } else {
        while(state != 'preview'){
            const previewButtonLocator = this.page.locator('.switchToPreview').first();
            await previewButtonLocator.waitFor({timeout: 5000});
            await previewButtonLocator.click();
            state = await this.getLiveState();
        }
    }

    state = await this.getLiveState();
    console.log("State is " + state);

    while(state == 'preview' || state === 'call' || state === 'dispose'){

        if(state === 'preview'){
            console.log("Preview State is Detected !");
            const previewCallButton = this.page.locator('.previewCall');
            await previewCallButton.waitFor({timeout: 5000});
            ringingStartTime = Date.now();
            await previewCallButton.click();
        }
        
        await this.page.waitForTimeout(3000);
        state = await this.getLiveState();
        
        if(state === 'ringing'){
            console.log("Ringing state...")
            const ringingEndTime = Date.now();
            ringingTime = (ringingEndTime - ringingStartTime) / 1000;
            
            while(state === 'ringing'){
                state = await this.getLiveState();
            }
            
            if(state === 'call') {
                callStartTime = Date.now();
                isCallPicked = true;
            }
        }

        if(state === 'call'){
            const result = await handleCallState();
            mobile = result.mobile;
            callTime = result.callDuration; // Use the calculated call duration
        }
        
        state = await this.getLiveState();
        if(state === 'dispose'){
            if(!isCallPicked){
                disposeStartTime = Date.now();
            }
            await handleDisposeState(mobile);
        }
        
        ringingStartTime = 0;
        callStartTime = 0;
        callTime = 0;
        disposeStartTime = 0;
        mobile = null;
        disposeTime = 0;
        isCallPicked = false;
        ringingTime = 0;
        
        
        state = await this.getLiveState();

    }
});


