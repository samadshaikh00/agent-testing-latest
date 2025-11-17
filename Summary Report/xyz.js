const fs = require("fs");
const path = require("path");

class CallMetricsSummary {
  constructor() {
    this.summaryData = {
      totalCalls: 0,
      callsPicked: 0,
      callsNotPicked: 0,
      averageReadyTime: 0,
      averageCallSetUpTime: 0,
      averageRingingTime: 0,
      averageCallTime: 0,
      averageDisposeTime: 0,
      agentPerformance: {},
      callTypeBreakdown: {
        remoteBridge: 0,
        onDemand: 0,
        web: 0,
      },
      campaignMetrics: {},
      processMetrics: {},
      leadsetMetrics: {},
    };
  }

  
  parseCSV(filePath) {
    try {
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.trim().split("\n");
      const headers = lines[0].split(",").map((h) => h.trim());
      const data = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map((v) => v.trim());
        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || "";
        });
        data.push(row);
      }
      return data;
    } catch (error) {
      console.error(`Error parsing CSV file ${filePath}:`, error.message);
      return [];
    }
  }

  
  analyzeData(remoteBridgePath, onDemandPath, webPath) {
    const remoteData = this.parseCSV(remoteBridgePath);
    const onDemandData = this.parseCSV(onDemandPath);
    const webData = this.parseCSV(webPath);

    this.processRemoteBridgeData(remoteData);
    this.processOnDemandData(onDemandData);
    this.processWebData(webData);

    this.calculateAverages();
    return this.summaryData;
  }

  processRemoteBridgeData(data) {
    data.forEach((row) => {
      this.summaryData.totalCalls++;
      this.summaryData.callTypeBreakdown.remoteBridge++;

      const readyTime = parseFloat(row.readyTime) || 0;
      const callTime = parseFloat(row.callTime) || 0;
      const disposeTime = parseFloat(row.disposeTime) || 0;

      this.summaryData.averageReadyTime += readyTime;
      this.summaryData.averageCallTime += callTime;
      this.summaryData.averageDisposeTime += disposeTime;
      
      const isCallPicked =
        row.isCallPicked == "true" || row.isCallPicked == true;

      if (isCallPicked) this.summaryData.callsPicked++;
      else this.summaryData.callsNotPicked++;

      this.updateAgentPerformance(
        row.agent_name,
        readyTime,
        callTime,
        disposeTime,
        isCallPicked
      );

      this.updateCampaignMetrics(row, "remoteBridge", readyTime, 0, 0, callTime, disposeTime, isCallPicked);
      this.updateProcessMetrics(row, "remoteBridge", readyTime, 0, 0, callTime, disposeTime, isCallPicked);
      this.updateLeadsetMetrics(row, "remoteBridge", readyTime, 0, 0, callTime, disposeTime, isCallPicked);
    });
  }

  processOnDemandData(data) {
    data.forEach((row) => {
      this.summaryData.totalCalls++;
      this.summaryData.callTypeBreakdown.onDemand++;
      const callSetUpTime = parseFloat(row.callSetUpTime) || 0;
      const ringingTime = parseFloat(row.ringingTime) || 0;
      const callTime = parseFloat(row.callTime) || 0;
      const disposeTime = parseFloat(row.disposeTime) || 0;
      const isCallPicked =
        row.isCallPicked == "true" || row.isCallPicked == true;

      if (isCallPicked) this.summaryData.callsPicked++;
      else this.summaryData.callsNotPicked++;

      this.summaryData.averageCallSetUpTime += callSetUpTime;
      this.summaryData.averageRingingTime += ringingTime;
      this.summaryData.averageCallTime += callTime;
      this.summaryData.averageDisposeTime += disposeTime;

      this.updateAgentPerformance(
        row.agent_name,
        0,
        callTime,
        disposeTime,
        isCallPicked,
        callSetUpTime,
        ringingTime
      );

      this.updateCampaignMetrics(row, "onDemand", 0, callSetUpTime, ringingTime, callTime, disposeTime, isCallPicked);
      this.updateProcessMetrics(row, "onDemand", 0, callSetUpTime, ringingTime, callTime, disposeTime, isCallPicked);
      this.updateLeadsetMetrics(row, "onDemand", 0, callSetUpTime, ringingTime, callTime, disposeTime, isCallPicked);
    });
  }

  processWebData(data) {
    data.forEach((row) => {
      this.summaryData.totalCalls++;
      this.summaryData.callTypeBreakdown.web++;

      const ringingTime = parseFloat(row.ringingTime) || 0;
      const callTime = parseFloat(row.callTime) || 0;
      const disposeTime = parseFloat(row.disposeTime) || 0;
      const isCallPicked =
        row.isCallPicked === "true" || row.isCallPicked === true;

      if (isCallPicked) this.summaryData.callsPicked++;
      else this.summaryData.callsNotPicked++;

      this.summaryData.averageRingingTime += ringingTime;
      this.summaryData.averageCallTime += callTime;
      this.summaryData.averageDisposeTime += disposeTime;

      this.updateAgentPerformance(
        row.agent_name,
        0,
        callTime,
        disposeTime,
        isCallPicked,
        0,
        ringingTime
      );

      this.updateCampaignMetrics(row, "web", 0, 0, ringingTime, callTime, disposeTime, isCallPicked);
      this.updateProcessMetrics(row, "web", 0, 0, ringingTime, callTime, disposeTime, isCallPicked);
      this.updateLeadsetMetrics(row, "web", 0, 0, ringingTime, callTime, disposeTime, isCallPicked);
    });
  }

  updateAgentPerformance(
    agentName,
    readyTime,
    callTime,
    disposeTime,
    isPicked,
    callSetUpTime = 0,
    ringingTime = 0
  ) {
    if (!agentName) return;

    if (!this.summaryData.agentPerformance[agentName]) {
      this.summaryData.agentPerformance[agentName] = {
        totalCalls: 0,
        callsPicked: 0,
        totalReadyTime: 0,
        totalCallSetUpTime: 0,
        totalRingingTime: 0,
        totalCallTime: 0,
        totalDisposeTime: 0,
      };
    }

    const agent = this.summaryData.agentPerformance[agentName];
    agent.totalCalls++;
    if (isPicked) agent.callsPicked++;
    agent.totalReadyTime += readyTime;
    agent.totalCallSetUpTime += callSetUpTime;
    agent.totalRingingTime += ringingTime;
    agent.totalCallTime += callTime;
    agent.totalDisposeTime += disposeTime;
  }

  updateCampaignMetrics(row, callType, readyTime, callSetUpTime, ringingTime, callTime, disposeTime, isPicked) {
    const campaignId = row.variableCampaignId || "Unknown";
    if (!this.summaryData.campaignMetrics[campaignId]) {
      this.summaryData.campaignMetrics[campaignId] = {
        totalCalls: 0,
        callsPicked: 0,
        callTypes: {},
        totalReadyTime: 0,
        totalCallSetUpTime: 0,
        totalRingingTime: 0,
        totalCallTime: 0,
        totalDisposeTime: 0,
      };
    }

    const campaign = this.summaryData.campaignMetrics[campaignId];
    campaign.totalCalls++;
    if (isPicked) campaign.callsPicked++;
    campaign.totalReadyTime += readyTime;
    campaign.totalCallSetUpTime += callSetUpTime;
    campaign.totalRingingTime += ringingTime;
    campaign.totalCallTime += callTime;
    campaign.totalDisposeTime += disposeTime;

    
    if (!campaign.callTypes[callType]) {
      campaign.callTypes[callType] = 0;
    }
    campaign.callTypes[callType]++;
  }

  updateProcessMetrics(row, callType, readyTime, callSetUpTime, ringingTime, callTime, disposeTime, isPicked) {
    const processId = row.variableProcessId || "Unknown";
    const processName = row.variableProcessName || "Unknown";
    
    if (!this.summaryData.processMetrics[processId]) {
      this.summaryData.processMetrics[processId] = {
        processName: processName,
        totalCalls: 0,
        callsPicked: 0,
        callTypes: {},
        totalReadyTime: 0,
        totalCallSetUpTime: 0,
        totalRingingTime: 0,
        totalCallTime: 0,
        totalDisposeTime: 0,
      };
    }

    const process = this.summaryData.processMetrics[processId];
    process.totalCalls++;
    if (isPicked) process.callsPicked++;
    process.totalReadyTime += readyTime;
    process.totalCallSetUpTime += callSetUpTime;
    process.totalRingingTime += ringingTime;
    process.totalCallTime += callTime;
    process.totalDisposeTime += disposeTime;

    // Track call types for this process
    if (!process.callTypes[callType]) {
      process.callTypes[callType] = 0;
    }
    process.callTypes[callType]++;
  }

  updateLeadsetMetrics(row, callType, readyTime, callSetUpTime, ringingTime, callTime, disposeTime, isPicked) {
    const leadsetId = row.variableLeadsetId || "Unknown";
    const leadsetName = row.variableLeadsetName || "Unknown";
    
    if (!this.summaryData.leadsetMetrics[leadsetId]) {
      this.summaryData.leadsetMetrics[leadsetId] = {
        leadsetName: leadsetName,
        totalCalls: 0,
        callsPicked: 0,
        callTypes: {},
        totalReadyTime: 0,
        totalCallSetUpTime: 0,
        totalRingingTime: 0,
        totalCallTime: 0,
        totalDisposeTime: 0,
      };
    }

    const leadset = this.summaryData.leadsetMetrics[leadsetId];
    leadset.totalCalls++;
    if (isPicked) leadset.callsPicked++;
    leadset.totalReadyTime += readyTime;
    leadset.totalCallSetUpTime += callSetUpTime;
    leadset.totalRingingTime += ringingTime;
    leadset.totalCallTime += callTime;
    leadset.totalDisposeTime += disposeTime;

    // Track call types for this leadset
    if (!leadset.callTypes[callType]) {
      leadset.callTypes[callType] = 0;
    }
    leadset.callTypes[callType]++;
  }

  calculateAverages() {
    if (this.summaryData.totalCalls > 0) {
      this.summaryData.averageReadyTime /= this.summaryData.totalCalls;
      this.summaryData.averageCallSetUpTime /= this.summaryData.totalCalls;
      this.summaryData.averageRingingTime /= this.summaryData.totalCalls;
      this.summaryData.averageCallTime /= this.summaryData.totalCalls;
      this.summaryData.averageDisposeTime /= this.summaryData.totalCalls;
    }

    // Calculate agent averages
    Object.keys(this.summaryData.agentPerformance).forEach((agent) => {
      const agentData = this.summaryData.agentPerformance[agent];
      agentData.averageReadyTime = agentData.totalReadyTime / agentData.totalCalls;
      agentData.averageCallSetUpTime = agentData.totalCallSetUpTime / agentData.totalCalls;
      agentData.averageRingingTime = agentData.totalRingingTime / agentData.totalCalls;
      agentData.averageCallTime = agentData.totalCallTime / agentData.totalCalls;
      agentData.averageDisposeTime = agentData.totalDisposeTime / agentData.totalCalls;
      agentData.pickRate = (agentData.callsPicked / agentData.totalCalls) * 100;
    });

    // Calculate campaign averages
    Object.keys(this.summaryData.campaignMetrics).forEach((campaignId) => {
      const campaign = this.summaryData.campaignMetrics[campaignId];
      campaign.averageReadyTime = campaign.totalReadyTime / campaign.totalCalls;
      campaign.averageCallSetUpTime = campaign.totalCallSetUpTime / campaign.totalCalls;
      campaign.averageRingingTime = campaign.totalRingingTime / campaign.totalCalls;
      campaign.averageCallTime = campaign.totalCallTime / campaign.totalCalls;
      campaign.averageDisposeTime = campaign.totalDisposeTime / campaign.totalCalls;
      campaign.pickRate = (campaign.callsPicked / campaign.totalCalls) * 100;
    });

    // Calculate process averages
    Object.keys(this.summaryData.processMetrics).forEach((processId) => {
      const process = this.summaryData.processMetrics[processId];
      process.averageReadyTime = process.totalReadyTime / process.totalCalls;
      process.averageCallSetUpTime = process.totalCallSetUpTime / process.totalCalls;
      process.averageRingingTime = process.totalRingingTime / process.totalCalls;
      process.averageCallTime = process.totalCallTime / process.totalCalls;
      process.averageDisposeTime = process.totalDisposeTime / process.totalCalls;
      process.pickRate = (process.callsPicked / process.totalCalls) * 100;
    });

    // Calculate leadset averages
    Object.keys(this.summaryData.leadsetMetrics).forEach((leadsetId) => {
      const leadset = this.summaryData.leadsetMetrics[leadsetId];
      leadset.averageReadyTime = leadset.totalReadyTime / leadset.totalCalls;
      leadset.averageCallSetUpTime = leadset.totalCallSetUpTime / leadset.totalCalls;
      leadset.averageRingingTime = leadset.totalRingingTime / leadset.totalCalls;
      leadset.averageCallTime = leadset.totalCallTime / leadset.totalCalls;
      leadset.averageDisposeTime = leadset.totalDisposeTime / leadset.totalCalls;
      leadset.pickRate = (leadset.callsPicked / leadset.totalCalls) * 100;
    });
  }

  // Generate CSV Summary
  generateCSVSummary(outputPath) {
    const csvContent = this.createCSVContent();
    fs.writeFileSync(outputPath, csvContent);
    console.log(`📊 CSV summary saved to: ${outputPath}`);
  }

  createCSVContent() {
    let content = "Metric,Value\n";
    content += `Total Calls,${this.summaryData.totalCalls}\n`;
    content += `Calls Picked,${this.summaryData.callsPicked}\n`;
    content += `Calls Not Picked,${this.summaryData.callsNotPicked}\n`;
    content += `Pick Rate,${(
      (this.summaryData.callsPicked / this.summaryData.totalCalls) *
      100
    ).toFixed(2)}%\n`;
    content += `Average Ready Time,${this.summaryData.averageReadyTime.toFixed(3)}s\n`;
    content += `Average Call SetUp Time,${this.summaryData.averageCallSetUpTime.toFixed(3)}s\n`;
    content += `Average Ringing Time,${this.summaryData.averageRingingTime.toFixed(3)}s\n`;
    content += `Average Call Time,${this.summaryData.averageCallTime.toFixed(3)}s\n`;
    content += `Average Dispose Time,${this.summaryData.averageDisposeTime.toFixed(3)}s\n`;

    content += "\nCall Type Breakdown\n";
    content += `Remote Bridge,${this.summaryData.callTypeBreakdown.remoteBridge}\n`;
    content += `On Demand,${this.summaryData.callTypeBreakdown.onDemand}\n`;
    content += `Web,${this.summaryData.callTypeBreakdown.web}\n`;

    content += "\nAgent Performance\n";
    content += "Agent,Total Calls,Calls Picked,Pick Rate,Avg Ready Time,Avg SetUp Time,Avg Ringing Time,Avg Call Time,Avg Dispose Time\n";

    Object.keys(this.summaryData.agentPerformance).forEach((agent) => {
      const agentData = this.summaryData.agentPerformance[agent];
      content += `${agent},${agentData.totalCalls},${agentData.callsPicked},${agentData.pickRate.toFixed(2)}%,${agentData.averageReadyTime.toFixed(3)},${agentData.averageCallSetUpTime.toFixed(3)},${agentData.averageRingingTime.toFixed(3)},${agentData.averageCallTime.toFixed(3)},${agentData.averageDisposeTime.toFixed(3)}\n`;
    });

    content += "\nCampaign Metrics\n";
    content += "Campaign ID,Total Calls,Calls Picked,Pick Rate,Avg Ready Time,Avg SetUp Time,Avg Ringing Time,Avg Call Time,Avg Dispose Time,Call Types\n";

    Object.keys(this.summaryData.campaignMetrics).forEach((campaignId) => {
      const campaign = this.summaryData.campaignMetrics[campaignId];
      const callTypesStr = Object.entries(campaign.callTypes)
        .map(([type, count]) => `${type}:${count}`)
        .join("; ");
      content += `${campaignId},${campaign.totalCalls},${campaign.callsPicked},${campaign.pickRate.toFixed(2)}%,${campaign.averageReadyTime.toFixed(3)},${campaign.averageCallSetUpTime.toFixed(3)},${campaign.averageRingingTime.toFixed(3)},${campaign.averageCallTime.toFixed(3)},${campaign.averageDisposeTime.toFixed(3)},"${callTypesStr}"\n`;
    });

    content += "\nProcess Metrics\n";
    content += "Process ID,Process Name,Total Calls,Calls Picked,Pick Rate,Avg Ready Time,Avg SetUp Time,Avg Ringing Time,Avg Call Time,Avg Dispose Time,Call Types\n";

    Object.keys(this.summaryData.processMetrics).forEach((processId) => {
      const process = this.summaryData.processMetrics[processId];
      const callTypesStr = Object.entries(process.callTypes)
        .map(([type, count]) => `${type}:${count}`)
        .join("; ");
      content += `${processId},"${process.processName}",${process.totalCalls},${process.callsPicked},${process.pickRate.toFixed(2)}%,${process.averageReadyTime.toFixed(3)},${process.averageCallSetUpTime.toFixed(3)},${process.averageRingingTime.toFixed(3)},${process.averageCallTime.toFixed(3)},${process.averageDisposeTime.toFixed(3)},"${callTypesStr}"\n`;
    });

    content += "\nLeadset Metrics\n";
    content += "Leadset ID,Leadset Name,Total Calls,Calls Picked,Pick Rate,Avg Ready Time,Avg SetUp Time,Avg Ringing Time,Avg Call Time,Avg Dispose Time,Call Types\n";

    Object.keys(this.summaryData.leadsetMetrics).forEach((leadsetId) => {
      const leadset = this.summaryData.leadsetMetrics[leadsetId];
      const callTypesStr = Object.entries(leadset.callTypes)
        .map(([type, count]) => `${type}:${count}`)
        .join("; ");
      content += `${leadsetId},"${leadset.leadsetName}",${leadset.totalCalls},${leadset.callsPicked},${leadset.pickRate.toFixed(2)}%,${leadset.averageReadyTime.toFixed(3)},${leadset.averageCallSetUpTime.toFixed(3)},${leadset.averageRingingTime.toFixed(3)},${leadset.averageCallTime.toFixed(3)},${leadset.averageDisposeTime.toFixed(3)},"${callTypesStr}"\n`;
    });

    return content;
  }

  generateHTMLSummary(outputPath) {
    const htmlContent = this.createHTMLContent();
    fs.writeFileSync(outputPath, htmlContent);
    console.log(`🎨 HTML summary saved to: ${outputPath}`);
  }

  createHTMLContent() {
    const pickRate = (
      (this.summaryData.callsPicked / this.summaryData.totalCalls) *
      100
    ).toFixed(2);

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Call Metrics Summary</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
        }
        
        .header {
            text-align: center;
            color: white;
            margin-bottom: 30px;
        }
        
        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        
        .header p {
            font-size: 1.2em;
            opacity: 0.9;
        }
        
        .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        
        .card {
            background: white;
            padding: 25px;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            text-align: center;
            transition: transform 0.3s ease;
        }
        
        .card:hover {
            transform: translateY(-5px);
        }
        
        .card h3 {
            color: #333;
            margin-bottom: 10px;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .card .value {
            font-size: 2em;
            font-weight: bold;
            color: #667eea;
        }
        
        .card .sub-value {
            font-size: 0.9em;
            color: #666;
            margin-top: 5px;
        }
        
        .section {
            background: white;
            border-radius: 15px;
            padding: 30px;
            margin-bottom: 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        
        .section h2 {
            color: #333;
            margin-bottom: 20px;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
        }
        
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
        }
        
        .metric-item {
            display: flex;
            justify-content: space-between;
            padding: 10px 15px;
            border-bottom: 1px solid #eee;
        }
        
        .metric-item:last-child {
            border-bottom: none;
        }
        
        .metric-label {
            font-weight: 500;
            color: #555;
        }
        
        .metric-value {
            font-weight: bold;
            color: #667eea;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 0.9em;
        }
        
        th, td {
            padding: 12px 15px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        
        th {
            background-color: #667eea;
            color: white;
            font-weight: 600;
        }
        
        tr:hover {
            background-color: #f5f5f5;
        }
        
        .positive {
            color: #28a745;
        }
        
        .negative {
            color: #dc3545;
        }
        
        .scrollable-table {
            overflow-x: auto;
            margin-top: 15px;
        }
        
        .call-type-badge {
            display: inline-block;
            padding: 2px 8px;
            background: #e9ecef;
            border-radius: 12px;
            font-size: 0.8em;
            margin: 2px;
        }
        
        @media (max-width: 768px) {
            .summary-cards {
                grid-template-columns: 1fr;
            }
            
            .metrics-grid {
                grid-template-columns: 1fr;
            }
            
            table {
                font-size: 0.8em;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📊 Call Metrics Dashboard</h1>
            <p>Comprehensive Analysis of Call Performance Data</p>
        </div>
        
        <div class="summary-cards">
            <div class="card">
                <h3>Total Calls</h3>
                <div class="value">${this.summaryData.totalCalls}</div>
            </div>
            <div class="card">
                <h3>Calls Picked</h3>
                <div class="value">${this.summaryData.callsPicked}</div>
                <div class="sub-value">${pickRate}% Success Rate</div>
            </div>
            <div class="card">
                <h3>Calls Not Picked</h3>
                <div class="value">${this.summaryData.callsNotPicked}</div>
            </div>
            <div class="card">
                <h3>Avg Call Time</h3>
                <div class="value">${this.summaryData.averageCallTime.toFixed(2)}s</div>
            </div>
            <div class="card">
                <h3>Avg Ringing Time</h3>
                <div class="value">${this.summaryData.averageRingingTime.toFixed(2)}s</div>
            </div>
        </div>
        
        <div class="section">
            <h2>📈 Performance Metrics</h2>
            <div class="metrics-grid">
                <div class="metric-item">
                    <span class="metric-label">Average Ready Time:</span>
                    <span class="metric-value">${this.summaryData.averageReadyTime.toFixed(3)}s</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Average Call SetUp Time:</span>
                    <span class="metric-value">${this.summaryData.averageCallSetUpTime.toFixed(3)}s</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Average Ringing Time:</span>
                    <span class="metric-value">${this.summaryData.averageRingingTime.toFixed(3)}s</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Average Call Time:</span>
                    <span class="metric-value">${this.summaryData.averageCallTime.toFixed(3)}s</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Average Dispose Time:</span>
                    <span class="metric-value">${this.summaryData.averageDisposeTime.toFixed(3)}s</span>
                </div>
            </div>
        </div>
        
        <div class="section">
            <h2>📞 Call Type Breakdown</h2>
            <div class="metrics-grid">
                <div class="metric-item">
                    <span class="metric-label">Remote Bridge:</span>
                    <span class="metric-value">${this.summaryData.callTypeBreakdown.remoteBridge}</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">On Demand:</span>
                    <span class="metric-value">${this.summaryData.callTypeBreakdown.onDemand}</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Web:</span>
                    <span class="metric-value">${this.summaryData.callTypeBreakdown.web}</span>
                </div>
            </div>
        </div>
        
        <div class="section">
            <h2>👥 Agent Performance</h2>
            <div class="scrollable-table">
                <table>
                    <thead>
                        <tr>
                            <th>Agent</th>
                            <th>Total Calls</th>
                            <th>Calls Picked</th>
                            <th>Pick Rate</th>
                            <th>Avg Call Time</th>
                            <th>Avg Dispose Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(this.summaryData.agentPerformance)
                          .map((agent) => {
                            const agentData = this.summaryData.agentPerformance[agent];
                            return `
                            <tr>
                                <td>${agent}</td>
                                <td>${agentData.totalCalls}</td>
                                <td>${agentData.callsPicked}</td>
                                <td class="${agentData.pickRate > 50 ? "positive" : "negative"}">${agentData.pickRate.toFixed(2)}%</td>
                                <td>${agentData.averageCallTime.toFixed(2)}s</td>
                                <td>${agentData.averageDisposeTime.toFixed(2)}s</td>
                            </tr>
                            `;
                          })
                          .join("")}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div class="section">
            <h2>🎯 Campaign Metrics</h2>
            <div class="scrollable-table">
                <table>
                    <thead>
                        <tr>
                            <th>Campaign ID</th>
                            <th>Total Calls</th>
                            <th>Calls Picked</th>
                            <th>Pick Rate</th>
                            <th>Avg Call Time</th>
                            <th>Call Types</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(this.summaryData.campaignMetrics)
                          .map((campaignId) => {
                            const campaign = this.summaryData.campaignMetrics[campaignId];
                            const callTypesHtml = Object.entries(campaign.callTypes)
                              .map(([type, count]) => `<span class="call-type-badge">${type}: ${count}</span>`)
                              .join("");
                            return `
                            <tr>
                                <td>${campaignId}</td>
                                <td>${campaign.totalCalls}</td>
                                <td>${campaign.callsPicked}</td>
                                <td class="${campaign.pickRate > 50 ? "positive" : "negative"}">${campaign.pickRate.toFixed(2)}%</td>
                                <td>${campaign.averageCallTime.toFixed(2)}s</td>
                                <td>${callTypesHtml}</td>
                            </tr>
                            `;
                          })
                          .join("")}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div class="section">
            <h2>⚙️ Process Metrics</h2>
            <div class="scrollable-table">
                <table>
                    <thead>
                        <tr>
                            <th>Process Name</th>
                            <th>Total Calls</th>
                            <th>Calls Picked</th>
                            <th>Pick Rate</th>
                            <th>Avg Call Time</th>
                            <th>Call Types</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(this.summaryData.processMetrics)
                          .map((processId) => {
                            const process = this.summaryData.processMetrics[processId];
                            const callTypesHtml = Object.entries(process.callTypes)
                              .map(([type, count]) => `<span class="call-type-badge">${type}: ${count}</span>`)
                              .join("");
                            return `
                            <tr>
                                <td>${process.processName}</td>
                                <td>${process.totalCalls}</td>
                                <td>${process.callsPicked}</td>
                                <td class="${process.pickRate > 50 ? "positive" : "negative"}">${process.pickRate.toFixed(2)}%</td>
                                <td>${process.averageCallTime.toFixed(2)}s</td>
                                <td>${callTypesHtml}</td>
                            </tr>
                            `;
                          })
                          .join("")}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div class="section">
            <h2>📋 Leadset Metrics</h2>
            <div class="scrollable-table">
                <table>
                    <thead>
                        <tr>
                            <th>Leadset Name</th>
                            <th>Total Calls</th>
                            <th>Calls Picked</th>
                            <th>Pick Rate</th>
                            <th>Avg Call Time</th>
                            <th>Call Types</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.keys(this.summaryData.leadsetMetrics)
                          .map((leadsetId) => {
                            const leadset = this.summaryData.leadsetMetrics[leadsetId];
                            const callTypesHtml = Object.entries(leadset.callTypes)
                              .map(([type, count]) => `<span class="call-type-badge">${type}: ${count}</span>`)
                              .join("");
                            return `
                            <tr>
                                <td>${leadset.leadsetName}</td>
                                <td>${leadset.totalCalls}</td>
                                <td>${leadset.callsPicked}</td>
                                <td class="${leadset.pickRate > 50 ? "positive" : "negative"}">${leadset.pickRate.toFixed(2)}%</td>
                                <td>${leadset.averageCallTime.toFixed(2)}s</td>
                                <td>${callTypesHtml}</td>
                            </tr>
                            `;
                          })
                          .join("")}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div class="section">
            <h2>📊 Summary</h2>
            <div class="metrics-grid">
                <div class="metric-item">
                    <span class="metric-label">Overall Pick Rate:</span>
                    <span class="metric-value ${pickRate > 50 ? "positive" : "negative"}">${pickRate}%</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Total Call Duration:</span>
                    <span class="metric-value">${((this.summaryData.averageCallTime * this.summaryData.totalCalls) / 60).toFixed(2)} minutes</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Data Last Updated:</span>
                    <span class="metric-value">${new Date().toLocaleString()}</span>
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
  }
}

// main execution
const main = () => {
  const summaryGenerator = new CallMetricsSummary();
  const remoteBridgePath = "../Calling Reports/RemoteBridge-call_metrics.csv";
  const onDemandPath = "../Calling Reports/RemoteOnDemand-call_metrics.csv";
  const webPath = "../Calling Reports/Web-call_metrics.csv";

  try {
    const summary = summaryGenerator.analyzeData(
      remoteBridgePath,
      onDemandPath,
      webPath
    );

    summaryGenerator.generateCSVSummary("./Summary.csv");
    summaryGenerator.generateHTMLSummary("./Summary.html");

    console.log("✅ All reports generated successfully!");
    console.log("📊 Summary Data:", JSON.stringify(summary, null, 2));
  } catch (error) {
    console.error("❌ Error generating reports:", error.message);
  }
};

if (require.main === module) {
  main();
}

module.exports = CallMetricsSummary;