# Forge MCP Live Test: Hurdle Risk Engine

- Date: 2026-12-12
- Endpoint: `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`
- Auth: Atlassian OAuth 2.1 (Dynamic Client Registration + PKCE S256)
- Server info: `{"name":"integrations-service","version":"1.0"}`
- Protocol version: `2025-03-26`
- Discovered tools (8): `get_thesis_state_development`, `list_theses_development`, `check_ic_gate_development`, `run_macro_shock_development`, `create_diligence_task_development`, `path_to_clear_development`, `biggest_risk_development`, `draft_ic_summary_development`

## Summary

| # | Tool | Description | HTTP | Latency | Status |
|---|---|---|---|---|---|
| 1 | `list_theses_development` | List portfolio deals | 200 | 4951 ms | Pass |
| 2 | `get_thesis_state_development` | Get deal state (Surya / SDA-ACQ) | 200 | 4043 ms | Pass |
| 3 | `check_ic_gate_development` | Check approval gate (Surya / SDA-ACQ) | 200 | 4110 ms | Pass |
| 4 | `path_to_clear_development` | What it takes to clear (Surya / SDA-ACQ) | 200 | 3697 ms | Pass |
| 5 | `biggest_risk_development` | Identify biggest risk (Harborline / HCL-ACQ) | 200 | 4672 ms | Pass |
| 6 | `run_macro_shock_development` | Preview scenario shock: Harborline rev_cagr -2 pp (Q7 regression) | 200 | 6109 ms | Pass |
| 7 | `draft_ic_summary_development` | Draft investment committee summary (Meridian / MHM-ACQ) | 200 | 3306 ms | Pass |
| 8 | `create_diligence_task_development` | Create diligence task validation check (dry/missing summary error path) | 200 | 3914 ms | Pass |

## Detailed Tool Responses

### 1. List portfolio deals (`list_theses_development`)

**Arguments:**
```json
{}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"count\":3,\"gateThresholdGuide\":\"Each deal has a gate band: below the minimum chance (typically 60%) is Blocked; between minimum and target (60% to 75%) is At risk; at or above target (75%+) Clears hurdle if downside case is within limit and no critical check is flagged.\",\"theses\":[{\"id\":\"deal-mhm-acq\",\"code\":\"MHM-ACQ\",\"title\":\"Meridian Healthcare Malaysia (Acquisition)\",\"sector\":\"ASEAN Private Healthcare & Diagnostics\",\"template\":\"dcf_fx\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-1\",\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":78,\"downsideCasePct\":-17.77,\"cvar5UpsidePct\":-17.77,\"baseUpsidePct\":32.12,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-11T18:17:57.319Z\"},{\"id\":\"deal-hcl-acq\",\"code\":\"HCL-ACQ\",\"title\":\"Harborline Cold Logistics MY (Acquisition)\",\"sector\":\"ASEAN Cold-Chain & Port Logistics\",\"template\":\"dcf_fx\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-6\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":70,\"downsideCasePct\":-24.08,\"cvar5UpsidePct\":-24.08,\"baseUpsidePct\":26.99,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-11T18:24:52.871Z\"},{\"id\":\"deal-sda-acq\",\"code\":\"SDA-ACQ\",\"title\":\"Surya Diagnostics ASEAN (Acquisition)\",\"sector\":\"Regional Clinical Diagnostics\",\"template\":\"dcf_fx\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-8\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":24,\"downsideCasePct\":-40.77,\"cvar5UpsidePct\":-40.77,\"baseUpsidePct\":0.52,\"openBlockerCount\":1,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-11T18:17:57.319Z\"}]}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "count": 3,
      "gateThresholdGuide": "Each deal has a gate band: below the minimum chance (typically 60%) is Blocked; between minimum and target (60% to 75%) is At risk; at or above target (75%+) Clears hurdle if downside case is within limit and no critical check is flagged.",
      "theses": [
        {
          "id": "deal-mhm-acq",
          "code": "MHM-ACQ",
          "title": "Meridian Healthcare Malaysia (Acquisition)",
          "sector": "ASEAN Private Healthcare & Diagnostics",
          "template": "dcf_fx",
          "projectKey": "CD",
          "icIssueKey": "CD-1",
          "confluencePageId": null,
          "gateStatus": "CLEARED",
          "gateLabel": "Clears hurdle",
          "pHurdleMetPct": 78,
          "downsideCasePct": -17.77,
          "cvar5UpsidePct": -17.77,
          "baseUpsidePct": 32.12,
          "openBlockerCount": 0,
          "staleNodeCount": 0,
          "updatedAt": "2026-12-11T18:17:57.319Z"
        },
        {
          "id": "deal-hcl-acq",
          "code": "HCL-ACQ",
          "title": "Harborline Cold Logistics MY (Acquisition)",
          "sector": "ASEAN Cold-Chain & Port Logistics",
          "template": "dcf_fx",
          "projectKey": "CD",
          "icIssueKey": "CD-6",
          "confluencePageId": null,
          "gateStatus": "BLOCKED",
          "gateLabel": "Blocked",
          "pHurdleMetPct": 70,
          "downsideCasePct": -24.08,
          "cvar5UpsidePct": -24.08,
          "baseUpsidePct": 26.99,
          "openBlockerCount": 0,
          "staleNodeCount": 0,
          "updatedAt": "2026-12-11T18:24:52.871Z"
        },
        {
          "id": "deal-sda-acq",
          "code": "SDA-ACQ",
          "title": "Surya Diagnostics ASEAN (Acquisition)",
          "sector": "Regional Clinical Diagnostics",
          "template": "dcf_fx",
          "projectKey": "CD",
          "icIssueKey": "CD-8",
          "confluencePageId": null,
          "gateStatus": "BLOCKED",
          "gateLabel": "Blocked",
          "pHurdleMetPct": 24,
          "downsideCasePct": -40.77,
          "cvar5UpsidePct": -40.77,
          "baseUpsidePct": 0.52,
          "openBlockerCount": 1,
          "staleNodeCount": 0,
          "updatedAt": "2026-12-11T18:17:57.319Z"
        }
      ]
    }
  }
}
```

### 2. Get deal state (Surya / SDA-ACQ) (`get_thesis_state_development`)

**Arguments:**
```json
{
  "thesisId": "SDA-ACQ"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"thesis\":{\"id\":\"deal-sda-acq\",\"code\":\"SDA-ACQ\",\"title\":\"Surya Diagnostics ASEAN (Acquisition)\",\"sector\":\"Regional Clinical Diagnostics\",\"template\":\"dcf_fx\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-8\",\"currentPrice\":13,\"currencyPair\":\"USD/MYR\",\"updatedAt\":\"2026-12-11T18:17:57.319Z\"},\"verdict\":{\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":24,\"downsideCasePct\":-40.77,\"cvar5UpsidePct\":-40.77,\"baseTargetPrice\":13.07,\"baseUpsidePct\":0.52,\"p10Price\":9.88,\"p50Price\":13.09,\"p90Price\":17.02,\"p10UpsidePct\":-23.98,\"p50UpsidePct\":0.68,\"p90UpsidePct\":30.94,\"openBlockerCount\":1,\"staleNodeCount\":0,\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"matrixRepaired\":false,\"durationMs\":334.9},\"thresholds\":{\"blockOnCriticalJira\":true,\"driftHurdleProbability\":0.75,\"maxCvar5LossPct\":22,\"minHurdleProbability\":0.6,\"targetUpsidePct\":15},\"gateThresholdBand\":\"Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).\",\"assumptions\":[{\"key\":\"fx_rate\",\"label\":\"USD/MYR Exchange Rate\",\"kind\":\"macro\",\"unit\":\"fx_rate\",\"baseValue\":4.42,\"baseFormatted\":\"4.42\",\"downsideValue\":4.78,\"upsideValue\":4.18,\"effectiveStdDev\":0.13,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":14,\"jiraBindings\":[]},{\"key\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"kind\":\"macro\",\"unit\":\"percent\",\"baseValue\":0.098,\"baseFormatted\":\"9.8%\",\"downsideValue\":0.115,\"upsideValue\":0.086,\"effectiveStdDev\":0.0055,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"rev_cagr\",\"label\":\"5Y Patient Revenue CAGR\",\"kind\":\"operating\",\"unit\":\"percent\",\"baseValue\":0.145,\"baseFormatted\":\"14.5%\",\"downsideValue\":0.085,\"upsideValue\":0.195,\"effectiveStdDev\":0.022,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"ebitda_margin\",\"label\":\"Lab EBITDA Margin\",\"kind\":\"operating\",\"unit\":\"percent\",\"baseValue\":0.255,\"baseFormatted\":\"25.5%\",\"downsideValue\":0.235,\"upsideValue\":0.32,\"effectiveStdDev\":0.016,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"fcf_conversion\",\"label\":\"Cash Flow Conversion\",\"kind\":\"operating\",\"unit\":\"percent\",\"baseValue\":0.62,\"baseFormatted\":\"62.0%\",\"downsideValue\":0.5,\"upsideValue\":0.7,\"effectiveStdDev\":0.032,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":45,\"jiraBindings\":[]},{\"key\":\"term_growth\",\"label\":\"Terminal Growth Rate\",\"kind\":\"valuation\",\"unit\":\"percent\",\"baseValue\":0.03,\"baseFormatted\":\"3.0%\",\"downsideValue\":0.02,\"upsideValue\":0.035,\"effectiveStdDev\":0.003,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":90,\"jiraBindings\":[]},{\"key\":\"customer_retention\",\"label\":\"MOH Accreditation & Panel Volume\",\"kind\":\"binary_catalyst\",\"unit\":\"ratio\",\"baseValue\":1,\"baseFormatted\":\"1.00x\",\"downsideValue\":0.84,\"upsideValue\":1.05,\"effectiveStdDev\":0.056,\"uncertaintyRangeMultiplier\":2,\"varianceMultiplier\":2,\"isStale\":false,\"ttlDays\":21,\"jiraBindings\":[{\"issueKey\":\"CD-9\",\"summary\":\"Verify MOH Clinical Lab Accreditation Renewal\",\"jiraStatus\":\"Flagged\",\"statusName\":\"Flagged\",\"jiraAssignee\":\"Unassigned\",\"hurdleDiligenceState\":\"flagged\",\"diligenceState\":\"flagged\",\"isCritical\":true,\"uncertaintyRangeMultiplier\":2,\"varianceMultiplier\":2}]}],\"topVarianceDrivers\":[{\"deltaPerUnitText\":\"+100 bps -> +$0.58/sh (+4.5%)\",\"downsideImpactPct\":-9.54,\"label\":\"5Y Patient Revenue CAGR\",\"nodeKey\":\"rev_cagr\",\"rankCorrelation\":0.6434,\"upsideImpactPct\":10.26,\"varianceSharePct\":26.3},{\"deltaPerUnitText\":\"+100 bps -> +$0.58/sh (+4.4%)\",\"downsideImpactPct\":-7.1,\"label\":\"Lab EBITDA Margin\",\"nodeKey\":\"ebitda_margin\",\"rankCorrelation\":0.5885,\"upsideImpactPct\":7.1,\"varianceSharePct\":21.99},{\"deltaPerUnitText\":\"+100 bps -> -$2.28/sh (-17.5%)\",\"downsideImpa
```

### 3. Check approval gate (Surya / SDA-ACQ) (`check_ic_gate_development`)

**Arguments:**
```json
{
  "thesisId": "SDA-ACQ"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"thesisId\":\"deal-sda-acq\",\"code\":\"SDA-ACQ\",\"title\":\"Surya Diagnostics ASEAN (Acquisition)\",\"icIssueKey\":\"CD-8\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"gateThresholdBand\":\"Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).\",\"summary\":\"Blocked: 3 failing check(s) and 0 warning(s).\",\"metrics\":{\"pHurdleMetPct\":24,\"downsideCasePct\":-40.77,\"cvar5UpsidePct\":-40.77,\"p50TargetPrice\":13.09,\"p50UpsidePct\":0.68,\"openBlockerCount\":1,\"staleNodeCount\":0},\"thresholds\":{\"blockOnCriticalJira\":true,\"driftHurdleProbability\":0.75,\"maxCvar5LossPct\":22,\"minHurdleProbability\":0.6,\"targetUpsidePct\":15},\"proofs\":[{\"actualText\":\"24.3%\",\"detail\":\"Breaches minimum IC hurdle probability (24.3% < 60%). Deal blocked.\",\"id\":\"rule_hurdle_prob\",\"label\":\"P(Upside >= +15%)\",\"status\":\"fail\",\"thresholdText\":\">= 75% (Block < 60%)\"},{\"actualText\":\"-40.8%\",\"detail\":\"Worst-5% tail loss (-40.8%) breaches IC loss budget (-22.0%).\",\"id\":\"rule_cvar5\",\"label\":\"Tail Risk Budget (CVaR 5%)\",\"status\":\"fail\",\"thresholdText\":\">= -22.0%\"},{\"actualText\":\"1 critical flagged\",\"detail\":\"1 critical Jira diligence issue(s) flagged (CD-9), widening assumption variance and locking approval.\",\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"linkedIssueKeys\":[\"CD-9\"],\"status\":\"fail\",\"thresholdText\":\"0 critical flagged\"},{\"actualText\":\"All current\",\"detail\":\"All assumptions verified within TTL and all Jira diligence checks on schedule.\",\"id\":\"rule_freshness\",\"label\":\"Evidence Freshness & SLA\",\"status\":\"pass\",\"thresholdText\":\"0 stale, 0 overdue\"}],\"auditIntegrity\":{\"valid\":true,\"snapshotCount\":1,\"headHashPrefix\":\"d0ffa1cc3eabed34\"},\"humanReviewNote\":\"Rule checklist provided for human Investment Committee sign-off.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "thesisId": "deal-sda-acq",
      "code": "SDA-ACQ",
      "title": "Surya Diagnostics ASEAN (Acquisition)",
      "icIssueKey": "CD-8",
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).",
      "summary": "Blocked: 3 failing check(s) and 0 warning(s).",
      "metrics": {
        "pHurdleMetPct": 24,
        "downsideCasePct": -40.77,
        "cvar5UpsidePct": -40.77,
        "p50TargetPrice": 13.09,
        "p50UpsidePct": 0.68,
        "openBlockerCount": 1,
        "staleNodeCount": 0
      },
      "thresholds": {
        "blockOnCriticalJira": true,
        "driftHurdleProbability": 0.75,
        "maxCvar5LossPct": 22,
        "minHurdleProbability": 0.6,
        "targetUpsidePct": 15
      },
      "proofs": [
        {
          "actualText": "24.3%",
          "detail": "Breaches minimum IC hurdle probability (24.3% < 60%). Deal blocked.",
          "id": "rule_hurdle_prob",
          "label": "P(Upside >= +15%)",
          "status": "fail",
          "thresholdText": ">= 75% (Block < 60%)"
        },
        {
          "actualText": "-40.8%",
          "detail": "Worst-5% tail loss (-40.8%) breaches IC loss budget (-22.0%).",
          "id": "rule_cvar5",
          "label": "Tail Risk Budget (CVaR 5%)",
          "status": "fail",
          "thresholdText": ">= -22.0%"
        },
        {
          "actualText": "1 critical flagged",
          "detail": "1 critical Jira diligence issue(s) flagged (CD-9), widening assumption variance and locking approval.",
          "id": "rule_critical_jira",
          "label": "Critical Jira Diligence Gate",
          "linkedIssueKeys": [
            "CD-9"
          ],
          "status": "fail",
          "thresholdText": "0 critical flagged"
        },
        {
          "actualText": "All current",
          "detail": "All assumptions verified within TTL and all Jira diligence checks on schedule.",
          "id": "rule_freshness",
          "label": "Evidence Freshness & SLA",
          "status": "pass",
          "thresholdText": "0
```

### 4. What it takes to clear (Surya / SDA-ACQ) (`path_to_clear_development`)

**Arguments:**
```json
{
  "thesisId": "SDA-ACQ"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"snapshotHashPrefix\":\"d0ffa1cc3eab\",\"dealCode\":\"SDA-ACQ\",\"dealTitle\":\"Surya Diagnostics ASEAN (Acquisition)\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"gateThresholdBand\":\"Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).\",\"verdict\":\"Approval blocked: only 24% of scenarios clear the +15% hurdle (committee minimum is 60%); worst-5% outcomes average -40.8% (limit is -22%); critical diligence ticket CD-9 is flagged.\",\"chanceOfClearingPct\":24,\"requiredChancePct\":60,\"targetChancePct\":75,\"downsideCasePct\":-40.77,\"worst5PctAverage\":-40.77,\"openDiligenceIssues\":[{\"issueKey\":\"CD-9\",\"summary\":\"Verify MOH Clinical Lab Accreditation Renewal\",\"nodeLabel\":\"MOH Accreditation & Panel Volume\",\"jiraStatus\":\"Flagged\",\"jiraAssignee\":\"Unassigned\",\"hurdleDiligenceState\":\"flagged\",\"state\":\"flagged\",\"isCritical\":true,\"uncertaintyRangeMultiplier\":2,\"varianceMultiplier\":2}],\"whatHasToBeTrue\":[{\"driver\":\"5Y Patient Revenue CAGR\",\"key\":\"rev_cagr\",\"today\":0.145,\"todayFormatted\":\"14.5%\",\"threshold\":0.2071,\"thresholdFormatted\":\"20.7%\",\"direction\":\"above\",\"headroomPct\":43,\"varianceSharePct\":26,\"statement\":\"Needs 5Y Patient Revenue CAGR above 20.7% to clear (today 14.5%).\"},{\"driver\":\"Lab EBITDA Margin\",\"key\":\"ebitda_margin\",\"today\":0.255,\"todayFormatted\":\"25.5%\",\"threshold\":0.3202,\"thresholdFormatted\":\"32.0%\",\"direction\":\"above\",\"headroomPct\":26,\"varianceSharePct\":22,\"statement\":\"Needs Lab EBITDA Margin above 32.0% to clear (today 25.5%).\"},{\"driver\":\"Discount Rate (WACC)\",\"key\":\"wacc\",\"today\":0.098,\"todayFormatted\":\"9.8%\",\"threshold\":0.0823,\"thresholdFormatted\":\"8.2%\",\"direction\":\"below\",\"headroomPct\":-16,\"varianceSharePct\":16,\"statement\":\"Needs Discount Rate (WACC) below 8.2% to clear (today 9.8%).\"},{\"driver\":\"USD/MYR Exchange Rate\",\"key\":\"fx_rate\",\"today\":4.42,\"todayFormatted\":\"4.42\",\"direction\":\"none\",\"varianceSharePct\":13,\"statement\":\"USD/MYR Exchange Rate alone cannot clear the hurdle within its modeled range.\"},{\"driver\":\"MOH Accreditation & Panel Volume\",\"key\":\"customer_retention\",\"today\":1,\"todayFormatted\":\"1.00x\",\"direction\":\"none\",\"varianceSharePct\":12,\"statement\":\"MOH Accreditation & Panel Volume alone cannot clear the hurdle within its modeled range.\"},{\"driver\":\"Cash Flow Conversion\",\"key\":\"fcf_conversion\",\"today\":0.62,\"todayFormatted\":\"62.0%\",\"threshold\":0.7838,\"thresholdFormatted\":\"78.4%\",\"direction\":\"above\",\"headroomPct\":26,\"varianceSharePct\":6,\"statement\":\"Needs Cash Flow Conversion above 78.4% to clear (today 62.0%).\"},{\"driver\":\"Terminal Growth Rate\",\"key\":\"term_growth\",\"today\":0.03,\"todayFormatted\":\"3.0%\",\"direction\":\"none\",\"varianceSharePct\":4,\"statement\":\"Terminal Growth Rate alone cannot clear the hurdle within its modeled range.\"}],\"citationNote\":\"All thresholds computed from saved check #1 (Snapshot #1).\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "snapshotHashPrefix": "d0ffa1cc3eab",
      "dealCode": "SDA-ACQ",
      "dealTitle": "Surya Diagnostics ASEAN (Acquisition)",
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).",
      "verdict": "Approval blocked: only 24% of scenarios clear the +15% hurdle (committee minimum is 60%); worst-5% outcomes average -40.8% (limit is -22%); critical diligence ticket CD-9 is flagged.",
      "chanceOfClearingPct": 24,
      "requiredChancePct": 60,
      "targetChancePct": 75,
      "downsideCasePct": -40.77,
      "worst5PctAverage": -40.77,
      "openDiligenceIssues": [
        {
          "issueKey": "CD-9",
          "summary": "Verify MOH Clinical Lab Accreditation Renewal",
          "nodeLabel": "MOH Accreditation & Panel Volume",
          "jiraStatus": "Flagged",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "flagged",
  
```

### 5. Identify biggest risk (Harborline / HCL-ACQ) (`biggest_risk_development`)

**Arguments:**
```json
{
  "thesisId": "HCL-ACQ"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":2,\"snapshotHashPrefix\":\"10e7443b7ca5\",\"dealCode\":\"HCL-ACQ\",\"dealTitle\":\"Harborline Cold Logistics MY (Acquisition)\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"gateThresholdBand\":\"Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).\",\"verdict\":\"Approval blocked: worst-5% outcomes average -24.1% (limit is -22%).\",\"topRiskDrivers\":[{\"driver\":\"Cold-Chain EBITDA Margin\",\"riskSharePct\":27,\"breakevenStatement\":\"Needs Cold-Chain EBITDA Margin above 29.5% to clear (today 28.5%).\",\"unitSensitivity\":\"+100 bps -> +$0.57/sh (+5.0%)\"},{\"driver\":\"5Y Storage Revenue CAGR\",\"riskSharePct\":25,\"breakevenStatement\":\"Needs 5Y Storage Revenue CAGR above 15.2% to clear (today 14.3%).\",\"unitSensitivity\":\"+100 bps -> +$0.65/sh (+5.6%)\"},{\"driver\":\"Discount Rate (WACC)\",\"riskSharePct\":16,\"breakevenStatement\":\"Needs Discount Rate (WACC) below 9.5% to clear (today 9.8%).\",\"unitSensitivity\":\"+100 bps -> -$2.53/sh (-21.9%)\"}],\"tailRiskComparison\":{\"downsideCasePct\":-24.08,\"correlatedStudentTCvar5Pct\":-24.08,\"independentNormalDownsidePct\":-11.98,\"naiveIndependentNormalCvar5Pct\":-11.98,\"extraDownsideWhenRisksCombinePp\":12.1,\"additionalTailDownsidePp\":12.1,\"explanation\":\"Because bad outcomes tend to happen together, the downside case is 12.1 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model).\"},\"flaggedDiligenceTickets\":[],\"citationNote\":\"Computed from saved check #2 (Snapshot #2). Final risk sign-off stays with human reviewers.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 2,
      "snapshotHashPrefix": "10e7443b7ca5",
      "dealCode": "HCL-ACQ",
      "dealTitle": "Harborline Cold Logistics MY (Acquisition)",
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -22% and no critical diligence issue is flagged).",
      "verdict": "Approval blocked: worst-5% outcomes average -24.1% (limit is -22%).",
      "topRiskDrivers": [
        {
          "driver": "Cold-Chain EBITDA Margin",
          "riskSharePct": 27,
          "breakevenStatement": "Needs Cold-Chain EBITDA Margin above 29.5% to clear (today 28.5%).",
          "unitSensitivity": "+100 bps -> +$0.57/sh (+5.0%)"
        },
        {
          "driver": "5Y Storage Revenue CAGR",
          "riskSharePct": 25,
          "breakevenStatement": "Needs 5Y Storage Revenue CAGR above 15.2% to clear (today 14.3%).",
          "unitSensitivity": "+100 bps -> +$0.65/sh (+5.6%)"
        },
        {
          "driver": "Discount Rate (WACC)",
          "riskSharePct": 16,
          "breakevenStatement": "Needs Discount Rate (WACC) below 9.5% to clear (today 9.8%).",
          "unitSensitivity": "+100 bps -> -$2.53/sh (-21.9%)"
        }
      ],
      "tailRiskComparison": {
        "downsideCasePct": -24.08,
        "correlatedStudentTCvar5Pct": -24.08,
        "independentNormalDownsidePct": -11.98,
        "naiveIndependentNormalCvar5Pct": -11.98,
        "extraDownsideWhenRisksCombinePp": 12.1,
        "additionalTailDownsidePp": 12.1,
        "explanation": "Because bad outcomes tend to happen together, the downside case is 12.1 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model)."
      },
      "flaggedDiligenceTickets": [],
      "citationNote": "Computed from saved check #2 (Snapshot #2). Final risk sign-off stays with human reviewers."
    }
  }
}
```

### 6. Preview scenario shock: Harborline rev_cagr -2 pp (Q7 regression) (`run_macro_shock_development`)

**Arguments:**
```json
{
  "thesisId": "HCL-ACQ",
  "nodeKey": "rev_cagr",
  "delta": -2,
  "mode": "percentage_points",
  "persist": false
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":2,\"thesisId\":\"deal-hcl-acq\",\"code\":\"HCL-ACQ\",\"persisted\":false,\"appliedShock\":{\"nodeKey\":\"rev_cagr\",\"label\":\"5Y Storage Revenue CAGR\",\"unit\":\"percent\",\"mode\":\"absolute\",\"delta\":-0.02,\"baseValue\":0.143,\"baseFormatted\":\"14.3%\",\"shockedValue\":0.12299999999999998,\"shockedFormatted\":\"12.3%\",\"inputNote\":\"Interpreted -2 as -2 percentage points (-2.0 pp).\"},\"before\":{\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":70,\"downsideCasePct\":-24.08,\"cvar5UpsidePct\":-24.08,\"p50Price\":14.74,\"p50UpsidePct\":27.62},\"after\":{\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":53,\"downsideCasePct\":-31.11,\"cvar5UpsidePct\":-31.11,\"p50Price\":13.48,\"p50UpsidePct\":16.69,\"p10Price\":10.21,\"p90Price\":17.45},\"deltaImpact\":{\"gateTransition\":\"Blocked (unchanged)\",\"pHurdleMetPctChange\":-17,\"cvar5UpsidePctChange\":-7.03,\"p50PriceChange\":-1.26},\"topVarianceDrivers\":[{\"nodeKey\":\"ebitda_margin\",\"label\":\"Cold-Chain EBITDA Margin\",\"varianceSharePct\":26.71,\"rankCorrelation\":0.6493,\"downsideImpactPct\":-9.14,\"upsideImpactPct\":9.14,\"deltaPerUnitText\":\"+100 bps -> +$0.53/sh (+4.6%)\"},{\"nodeKey\":\"rev_cagr\",\"label\":\"5Y Storage Revenue CAGR\",\"varianceSharePct\":25.78,\"rankCorrelation\":0.6379,\"downsideImpactPct\":-11.99,\"upsideImpactPct\":12.99,\"deltaPerUnitText\":\"+100 bps -> +$0.61/sh (+5.3%)\"},{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"varianceSharePct\":16,\"rankCorrelation\":-0.5025,\"downsideImpactPct\":-10.14,\"upsideImpactPct\":11.94,\"deltaPerUnitText\":\"+100 bps -> -$2.32/sh (-20.0%)\"},{\"nodeKey\":\"fx_rate\",\"label\":\"USD/MYR Exchange Rate\",\"varianceSharePct\":13.36,\"rankCorrelation\":-0.4592,\"downsideImpactPct\":-3.72,\"upsideImpactPct\":3.95,\"deltaPerUnitText\":\"+0.10 FX -> -$0.34/sh (-2.9%)\"}],\"gateProofs\":[{\"id\":\"rule_hurdle_prob\",\"label\":\"P(Upside >= +15%)\",\"status\":\"fail\",\"actualText\":\"52.6%\",\"thresholdText\":\">= 75% (Block < 60%)\",\"detail\":\"Breaches minimum IC hurdle probability (52.6% < 60%). Deal blocked.\"},{\"id\":\"rule_cvar5\",\"label\":\"Tail Risk Budget (CVaR 5%)\",\"status\":\"fail\",\"actualText\":\"-31.1%\",\"thresholdText\":\">= -22.0%\",\"detail\":\"Worst-5% tail loss (-31.1%) breaches IC loss budget (-22.0%).\"},{\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"status\":\"pass\",\"actualText\":\"0 blockers\",\"thresholdText\":\"0 critical flagged\",\"detail\":\"Zero flagged Jira due-diligence blockers linked to model assumptions.\"},{\"id\":\"rule_freshness\",\"label\":\"Evidence Freshness & SLA\",\"status\":\"pass\",\"actualText\":\"All current\",\"thresholdText\":\"0 stale, 0 overdue\",\"detail\":\"All assumptions verified within TTL and all Jira diligence checks on schedule.\"}],\"simulationMeta\":{\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"durationMs\":1698.39}}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 2,
      "thesisId": "deal-hcl-acq",
      "code": "HCL-ACQ",
      "persisted": false,
      "appliedShock": {
        "nodeKey": "rev_cagr",
        "label": "5Y Storage Revenue CAGR",
        "unit": "percent",
        "mode": "absolute",
        "delta": -0.02,
        "baseValue": 0.143,
        "baseFormatted": "14.3%",
        "shockedValue": 0.12299999999999998,
        "shockedFormatted": "12.3%",
        "inputNote": "Interpreted -2 as -2 percentage points (-2.0 pp)."
      },
      "before": {
        "gateStatus": "BLOCKED",
        "gateLabel": "Blocked",
        "pHurdleMetPct": 70,
        "downsideCasePct": -24.08,
        "cvar5UpsidePct": -24.08,
        "p50Price": 14.74,
        "p50UpsidePct": 27.62
      },
      "after": {
        "gateStatus": "BLOCKED",
        "gateLabel": "Blocked",
        "pHurdleMetPct": 53,
        "downsideCasePct": -31.11,
        "cvar5UpsidePct": -31.11,
        "p50Price": 13.48,
        "p50UpsidePct": 16.69,
        "p10Price": 10.21,
        "p90Price": 17.45
      },
      "deltaImpact": {
        "gateTransition": "Blocked (unchanged)",
        "pHurdleMetPctChange": -17,
        "cvar5UpsidePctChange": -7.03,
        "p50PriceChange": -1.26
      },
      "topVarianceDrivers": [
        {
          "nodeKey": "ebitda
```

### 7. Draft investment committee summary (Meridian / MHM-ACQ) (`draft_ic_summary_development`)

**Arguments:**
```json
{
  "thesisId": "MHM-ACQ"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"snapshotHashPrefix\":\"586b9fee1b3e\",\"dealCode\":\"MHM-ACQ\",\"gateStatus\":\"CLEARED\",\"markdownSummary\":\"## Investment Committee Summary: Meridian Healthcare Malaysia (Acquisition) (MHM-ACQ)\\n- **Approval Gate Status:** Clears hurdle (Snapshot #1, verified `586b9fee1b3e`)\\n- **Verdict:** 78% of scenarios beat the +15% offer margin (worst 5% average: -17.8%) with zero open blockers.\\n- **Valuation Margin (Offer $11.20):** Median $14.84 (+32.5%), P10-P90 range $11.50 to $18.86.\\n- **Downside case (average of worst 5% of scenarios):** -17.8% (committee limit: -22%).\\n- **What Has to Be True:**\\n  - Deal fails if 5Y Patient Revenue CAGR falls below 13.8% (75 bps headroom).\\n  - Deal fails if Hospital EBITDA Margin falls below 27.7% (78 bps headroom).\\n  - Deal fails if Discount Rate (WACC) rises above 10.0% (22 bps headroom).\\n- **Since Last Committee Review:** No material change since snapshot #1.\\n- **Decision Authority:** Draft summary for human Investment Committee sign-off.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "snapshotHashPrefix": "586b9fee1b3e",
      "dealCode": "MHM-ACQ",
      "gateStatus": "CLEARED",
      "markdownSummary": "## Investment Committee Summary: Meridian Healthcare Malaysia (Acquisition) (MHM-ACQ)\n- **Approval Gate Status:** Clears hurdle (Snapshot #1, verified `586b9fee1b3e`)\n- **Verdict:** 78% of scenarios beat the +15% offer margin (worst 5% average: -17.8%) with zero open blockers.\n- **Valuation Margin (Offer $11.20):** Median $14.84 (+32.5%), P10-P90 range $11.50 to $18.86.\n- **Downside case (average of worst 5% of scenarios):** -17.8% (committee limit: -22%).\n- **What Has to Be True:**\n  - Deal fails if 5Y Patient Revenue CAGR falls below 13.8% (75 bps headroom).\n  - Deal fails if Hospital EBITDA Margin falls below 27.7% (78 bps headroom).\n  - Deal fails if Discount Rate (WACC) rises above 10.0% (22 bps headroom).\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
    }
  }
}
```

### 8. Create diligence task validation check (dry/missing summary error path) (`create_diligence_task_development`)

**Arguments:**
```json
{
  "thesisId": "HCL-ACQ",
  "nodeKey": "ebitda_margin",
  "summary": ""
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":false,\"code\":\"MISSING_SUMMARY\",\"message\":\"A concise Jira diligence task \\\"summary\\\" is required.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": false,
      "code": "MISSING_SUMMARY",
      "message": "A concise Jira diligence task \"summary\" is required."
    }
  }
}
```
