const { Then } = require("@cucumber/cucumber");
const path = require("path");



Then('I handle web auto calls',async function(){
    const csvFilePath = path.join(__dirname, "../../Calling Reports/webAuto.csv");
    
      const agentName = this.currentAgent.username;
      const disposeTag = this.disposeTag;
      let working_phone_numbers = [];
      const logCallMetrics = async (mobile, readyTime, callTime, disposeTime) => {
        const callMet = this.callingInfo;
    
        if (mobile) {
            console.log("mobile : ------------------------" + mobile)
            let row = {
                timestamp: new Date().toLocaleTimeString(),
                date: new Date().toISOString().split("T")[0],
                mobile : mobile,
                readyTime : readyTime.toFixed(3),
                callTime : callTime.toFixed(3),
                disposeTime : disposeTime,
                isCallPicked: String(true),
                agent_name: agentName,
                variableCampaignId : callMet.length ==0 ? '-' : callMet[0]['variableCampaignId'],
                variableProcessId : callMet.length ==0 ? '-' : callMet[1]['variableProcessId'],
                variableProcessName : callMet.length ==0 ? '-' : callMet[2]['variableProcessName'],
                variableLeadsetId : callMet.length ==0 ? '-' : callMet[3]['variableLeadsetId'],
                variableLeadsetName : callMet.length ==0 ? '-' : callMet[4]['variableLeadsetName']
            };
          await this.saveToCSV(csvFilePath, row);
          console.log("CSV row written:", row);
          this.callinInfo = [];
          return true;
        }
        
        return false;
      };
      let callCount = 0;
      
      let readyStartTime = 0;
      let readyTime = 0;
    
      let callStartTime  = 0;
      let callTime  = 0;
      
      let disposeStartTime = 0;
      let disposeTime  = 0;
    
    
      const waitForSpecificState = async (targetState, timeout = 30000) => {
        const startTime = Date.now();
        while (Date.now() - startTime < timeout) {
          const currentState = await this.getLiveState();
          if (currentState === targetState) return true;
          await this.page.waitForTimeout(1000);
        }
        return false;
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
          working_phone_numbers.push(working_number);
          console.log(`Dialed number: ${working_number}`);
          
          await this.page.waitForTimeout(2000);
          state = await this.getLiveState();
          if(state == 'call'){
            const callDisconnectButton = this.page.locator("button.callBtnDisconnect > i.fa-phone");
            await callDisconnectButton.waitFor({ state: "visible", timeout: 5000 });
            await callDisconnectButton.click();
          }
          callTime = (Date.now() - callStartTime)/1000 ;
          console.log("Call disconnected");
          disposeStartTime = Date.now();
    
          await waitForSpecificState("dispose", 15000);
          return working_number;
        } catch (error) {
          console.log("Error handling call state:", error.message);
          throw error;
        }
      };
    
      const handleDisposeState = async (mobile) => {
        console.log("Handling DISPOSE state...");

        if(!mobile || mobile == 'UNKNOWN'){
            const working = this.page.locator("a#dialScreenCustNumber");
            await working.waitFor({ state: "visible", timeout: 5000 });
            const working_number = await working.textContent();
            working_phone_numbers.push(working_number);
            console.log(`Dialed number: ${working_number}`);
        }

        try {
          await this.page.waitForTimeout(3000); 
          await selectDisposition();
          await clickDoneButton();
          
          disposeTime = (Date.now() - disposeStartTime) / 1000;
          
          await logCallMetrics(mobile, readyTime, callTime ,disposeTime);
          console.log(`Successfully logged call #${callCount}`);
          callCount++;
          console.log("Disposition handled successfully");
          await this.page.waitForTimeout(2000);
        } catch (error) {
          console.log("Error handling dispose state:", error.message);
          throw error;
        }
      };
      
    
      let state = await this.getLiveState();
      const max_iteration = 30 * 60 * 1000;
      const start_time = Date.now();
      console.log(`Initial state: ${state}`);
      state = await this.getLiveState();

      while(state == 'stop'){
        state = await this.getLiveState();
      }
      if(state === 'ready'){
        readyStartTime = Date.now();
      }
      else if(state === 'call'){
        callStartTime = Date.now();
      }


      while (Date.now() - start_time <= max_iteration) {
        
        if(callStartTime == 0)
            callStartTime = 0;

        disposeStartTime = 0;  
        state = await this.getLiveState();
        console.log(`[Call ${callCount + 1}] Current state: ${state}`);

        if (state === "stop") {
          console.log("STOP STATE DETECTED! Exiting...");
          break;
        }
        
        if (state === "call") {
          readyTime =  (readyStartTime != 0) ? (Date.now() - readyStartTime)/1000 : 0;
          await this.getCallParam();
          callStartTime = Date.now();
          const mobile = await handleCallState();
          await handleDisposeState(mobile);
          readyTime = Date.now();
        }
        
        else if (state === "dispose") {
          console.log("Unexpected DISPOSE state, handling it...");
          let mobile = '';
          await handleDisposeState(mobile);
          readyTime = Date.now();
        }
        else if (state === "ready") {
          console.log("Waiting in ready state for next call...");
          await this.page.waitForTimeout(3000);
          readyTime = Date.now();
        }
        await this.page.waitForTimeout(1000);
      }
      console.log(`Auto call handling completed. Total calls processed: ${callCount}`);
});