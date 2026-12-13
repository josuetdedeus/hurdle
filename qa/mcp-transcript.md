# Hurdle Live Forge MCP Server Transcript (Real OAuth 2.1 PKCE Client Session)

- **Session Type:** **Real live Streamable HTTP MCP JSON-RPC session** authenticated end-to-end via RFC 9728 Protected Resource Metadata discovery, RFC 7591 Dynamic Client Registration (`auth.atlassian.com/.../dcr/register`), and OAuth 2.1 Authorization Code + PKCE (`S256`) consent on Atlassian Cloud (not a local mock or direct handler call).
- **MCP Endpoint:** `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`
- **Site:** `https://one-atlas-zqwo.atlassian.net` (Jira project `CD`)
- **Environment & Version:** `production` (verified against production deployment `3.1.0`, with `3.3.0` syncing the `gateThresholdGuide` text)
- **Client:** `Hurdle V6 Verification MCP Client (Node.js Streamable HTTP + RFC 7591 DCR + OAuth 2.1 PKCE S256)`
- **Captured (UTC):** `2026-12-13T21:37:29.215Z`
- **OAuth Token Handling:** Short-lived Bearer token held strictly in process memory for the session; never printed, logged, or written to disk.
- **OAuth Consent Proof Screenshot:** `qa/v6-proof/V6-4/mcp-oauth-step-3.png`
- **Raw JSON-RPC Proof:** `qa/v6-proof/V6-4/live-mcp-transcript.json`

## Summary Table (All 9 Production MCP Tools + Protocol Handshake + Unknown Deal Refusal)

| Step | JSON-RPC Method / Tool | HTTP Status | Latency | Error? |
|---|---|---:|---:|---|
| initialize | `initialize` | 200 | 106 ms | No |
| tools/list | `tools/list` | 200 | 1026 ms | No |
| 1. list_theses | `list_theses` | 200 | 6746 ms | No |
| 2. get_thesis_state (AVGO-VMW) | `get_thesis_state` | 200 | 2334 ms | No |
| 3. check_ic_gate (MSFT-ATVI) | `check_ic_gate` | 200 | 3274 ms | No |
| 4. path_to_clear (MARS-K) | `path_to_clear` | 200 | 2759 ms | No |
| 5. biggest_risk (NSC-USS) | `biggest_risk` | 200 | 3219 ms | No |
| 6. preview_macro_shock (AVGO-VMW WACC +1.5pp) | `preview_macro_shock` | 200 | 4463 ms | No |
| 7. draft_ic_summary (AVGO-VMW) | `draft_ic_summary` | 200 | 2951 ms | No |
| 8. commit_macro_shock (AVGO-VMW +0.5pp test) | `commit_macro_shock` | 200 | 8309 ms | No |
| 8b. commit_macro_shock (revert AVGO-VMW to 0) | `commit_macro_shock` | 200 | 4189 ms | No |
| 9. create_diligence_task (AVGO-VMW test check) | `create_diligence_task` | 200 | 8839 ms | No |
| 10. check_ic_gate (unknown deal AAPL-NFLX refusal) | `check_ic_gate` | 200 | 6456 ms | No |

---

## initialize
- **HTTP Status:** `200` | **Latency:** `106 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-03-26",
    "capabilities": {},
    "clientInfo": {
      "name": "hurdle-v6-oauth-mcp-client",
      "version": "1.0.0"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-03-26",
    "capabilities": {
      "tools": {
        "listChanged": false
      }
    },
    "serverInfo": {
      "name": "integrations-service",
      "version": "1.0"
    }
  }
}
```

## tools/list
- **HTTP Status:** `200` | **Latency:** `1026 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "get_thesis_state",
        "description": "Retrieve a deal model, chance of clearing the hurdle, downside case (average of worst 5% of scenarios), breakevens, Jira diligence bindings, and gate status.",
        "inputSchema": {
          "type": "object",
          "required": [],
          "properties": {
            "thesisId": {
              "type": "string",
              "title": "Deal ID or Code",
              "description": "Optional deal ID, code, or title substring. Defaults to the current or primary active deal."
            }
          },
          "additionalProperties": false
        },
        "annotations": {
          "title": "Get Deal State",
          "readOnlyHint": true,
          "destructiveHint": false,
          "idempotentHint": true,
          "openWorldHint": false
        }
      },
      {
        "name": "list_theses",
        "description": "List all acquisition deals tracked by Hurdle along with their gate status, hurdle probability, and primary blocker.",
        "inputSchema": {
          "type": "object",
          "required": [],
          "properties": {},
          "additionalProperties": false
        },
        "annotations": {
          "title": "List Portfolio Deals",
          "readOnlyHint": true,
          "destructiveHint": false,
          "idempotentHint": true,
          "openWorldHint": false
        }
      },
      {
        "name": "check_ic_gate",
        "description": "Return the rule-by-rule proof for why a deal Clears hurdle, is At risk, or is Blocked, citing the snapshot number.",
        "inputSchema": {
          "type": "object",
          "required": [],
          "properties": {
            "thesisId": {
              "type": "string",
              "title": "Deal ID or Code",
              "description": "Optional deal identifier or code."
            }
          },
          "additionalProperties": false
        },
        "annotations": {
          "title": "Check Approval Gate",
          "readOnlyHint": true,
          "destructiveHint": false,
          "idempotentHint": true,
          "openWorldHint": false
        }
      },
      {
        "name": "preview_macro_shock",
        "description": "Run a read-only preview scenario shock against a deal driver and return before-and-after chance of clearing, downside case, and gate status. Never modifies stored deal state.",
        "inputSchema": {
          "type": "object",
          "required": [
            "delta",
            "nodeKey"
          ],
          "properties": {
            "delta": {
              "type": "number",
              "title": "Shock Delta",
              "description": "Numeric shock delta to apply (for example -2 with mode=percentage_points for a 2-point drop in growth or margin, 100 with mode=bps for +1% WACC, or 6 with mode=relative_pct for +6% FX)."
            },
            "mode": {
              "type": "string",
              "title": "Shock Mode",
              "description": "One of percentage_points, bps, relative_pct, or absolute."
            },
            "nodeKey": {
              "type": "string",
              "title": "Driver Key",
              "description": "Driver key or name to shock (for example fx_rate, wacc, ebitda_margin, rev_cagr)."
            },
            "thesisId": {
              "type": "string",
              "title": "Deal ID or Code",
              "description": "Deal identifier, code, or title substring."
            }
          },
          "additionalProperties": false
        },
        "annotations": {
          "title": "Preview Scenario Shock",
          "readOnlyHint": true,
          "destructiveHint": false,
          "idempotentHint": true,
          "openWorldHint": false
        }
      },
      {
        "name": "commit_macro_shock",
        "description": "Save a user-requested scenario shock to Forge storage and append a review entry to the deal history after confirming Jira edit access. Use only when a human reviewer explicitly asks to save the scenario.",
        "inputSchema": {
          "type": "object",
          "required": 
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 1. list_theses
- **HTTP Status:** `200` | **Latency:** `6746 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "list_theses",
    "arguments": {}
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"count\":12,\"gateThresholdGuide\":\"Each deal has a gate band: below the minimum chance (typically 60%) is Blocked; between minimum and target (60% to 75%) is At risk; at or above target (75%+) Clears hurdle if downside case is within limit and no critical check is flagged.\",\"theses\":[{\"id\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"title\":\"Broadcom / VMware\",\"sector\":\"Software (System & Application)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-215\",\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":92,\"downsideCasePct\":-17.03,\"cvar5UpsidePct\":-17.03,\"baseUpsidePct\":32.74,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:42.489Z\"},{\"id\":\"deal-adnoc-cov\",\"code\":\"ADNOC-COV\",\"title\":\"ADNOC (XRG) / Covestro (EUR)\",\"sector\":\"Chemical (Diversified)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-232\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":67,\"downsideCasePct\":-64.76,\"cvar5UpsidePct\":-64.76,\"baseUpsidePct\":17.65,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-adbe-figma\",\"code\":\"ADBE-FIGMA\",\"title\":\"Adobe / Figma\",\"sector\":\"Software (System & Application)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-224\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":8,\"downsideCasePct\":-81.35,\"cvar5UpsidePct\":-81.35,\"baseUpsidePct\":-46.6,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-amzn-irbt\",\"code\":\"AMZN-IRBT\",\"title\":\"Amazon / iRobot\",\"sector\":\"Electronics (Consumer & Office)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-235\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":25,\"downsideCasePct\":-76.27,\"cvar5UpsidePct\":-76.27,\"baseUpsidePct\":-26.63,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-csco-splk\",\"code\":\"CSCO-SPLK\",\"title\":\"Cisco / Splunk\",\"sector\":\"Software (System & Application)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-227\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":29,\"downsideCasePct\":-56.63,\"cvar5UpsidePct\":-56.63,\"baseUpsidePct\":-14.15,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-mars-k\",\"code\":\"MARS-K\",\"title\":\"Mars / Kellanova\",\"sector\":\"Food Processing\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-237\",\"gateStatus\":\"DRIFT\",\"gateLabel\":\"At risk\",\"pHurdleMetPct\":58,\"downsideCasePct\":-37.2,\"cvar5UpsidePct\":-37.2,\"baseUpsidePct\":3.29,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-msft-atvi\",\"code\":\"MSFT-ATVI\",\"title\":\"Microsoft / Activision Blizzard\",\"sector\":\"Software (Entertainment)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-218\",\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":96,\"downsideCasePct\":-14.72,\"cvar5UpsidePct\":-14.72,\"baseUpsidePct\":68.2,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-nsc-uss\",\"code\":\"NSC-USS\",\"title\":\"Nippon Steel / U.S. Steel (Cross-Border JPY/USD)\",\"sector\":\"Steel\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-229\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"pHurdleMetPct\":35,\"downsideCasePct\":-85.45,\"cvar5UpsidePct\":-85.45,\"baseUpsidePct\":-15.98,\"openBlockerCount\":0,\"staleNodeCount\":0,\"updatedAt\":\"2026-12-13T21:24:33.863Z\"},{\"id\":\"deal-novo-ctlt\",\"code\":\"NOVO-CTLT\",\"title\":\"Novo Holdings / Catalent (Cross-Border FX)\",\"sector\":\"Drugs (Pharmaceutical)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-221\",\"gateStatus\":
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 2. get_thesis_state (AVGO-VMW)
- **HTTP Status:** `200` | **Latency:** `2334 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "get_thesis_state",
    "arguments": {
      "thesisId": "AVGO-VMW"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":2,\"thesis\":{\"id\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"title\":\"Broadcom / VMware\",\"sector\":\"Software (System & Application)\",\"template\":\"ma_acquirer\",\"projectKey\":\"CD\",\"icIssueKey\":\"CD-215\",\"currentPrice\":142.5,\"currencyPair\":\"DOMESTIC\",\"updatedAt\":\"2026-12-13T21:24:42.489Z\"},\"verdict\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":92,\"probabilityEstimate\":{\"bandHighPct\":95,\"bandLowPct\":85,\"displayText\":\"~90% (85% to 95%, model estimate)\",\"exactPct\":92.1,\"rounded5Pct\":90,\"standardErrorPct\":0.38},\"acquirerMetrics\":{\"baseDealIrr\":0.1504,\"currencySymbol\":\"$\",\"cvar5NpvM\":-11820.05,\"equityPurchasePriceM\":61000,\"hurdleRate\":0.0811,\"isPublicTarget\":true,\"netDebtAssumedM\":8000,\"npvPctOfPrice\":32.74,\"npvToAcquirerM\":22722.88,\"p50DealIrr\":0.1526,\"pIrrBeatsHurdle\":0.9214,\"pNpvPositive\":0.9214,\"premiumPaidM\":10111.66,\"pvSynergiesM\":32834.54,\"standaloneValueM\":59288.34,\"synergiesNeededM\":10111.66,\"synergyCoverageRatio\":3.2472,\"synergyCoverageSentence\":\"Paying $10.1B over standalone value; risk-adjusted synergies cover 325% ($32.8B).\",\"totalPricePaidM\":69400,\"transactionFeesM\":400,\"wacc\":0.0811,\"year3Roic\":0.077,\"year3RoicSpreadVsWacc\":-0.0041},\"uncorrelatedSensitivity\":{\"cvar5UpsidePct\":-9.5,\"pHurdleMet\":0.9392,\"pNpvPositive\":0.9392,\"rounded5Pct\":95,\"summarySentence\":\"With correlations off: ~95% chance of clearing, -9.5% downside case.\"},\"downsideCasePct\":-17.03,\"cvar5UpsidePct\":-17.03,\"baseTargetPrice\":92122.88,\"baseUpsidePct\":32.74,\"p10Price\":71822.74,\"p50Price\":92207.02,\"p90Price\":121745.37,\"p10UpsidePct\":3.49,\"p50UpsidePct\":32.86,\"p90UpsidePct\":75.43,\"openBlockerCount\":0,\"staleNodeCount\":0,\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"matrixRepaired\":false,\"durationMs\":1260.86},\"thresholds\":{\"blockOnCriticalJira\":true,\"cvarWarningBufferPct\":10,\"diligenceRules\":{\"high\":2,\"low\":1.25,\"medium\":1.5,\"staleWideningEnabled\":false,\"staleWideningFactor\":1.15},\"driftHurdleProbability\":0.7,\"maxCvar5LossPct\":50,\"minHurdleProbability\":0.5,\"requirePositiveNpv\":true,\"targetUpsidePct\":0},\"gateThresholdBand\":\"Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).\",\"assumptions\":[{\"key\":\"rev_cagr\",\"label\":\"5Y Revenue Growth (CAGR)\",\"kind\":\"operating\",\"unit\":\"percent\",\"baseValue\":0.065,\"baseFormatted\":\"6.5%\",\"downsideValue\":0.02,\"upsideValue\":0.11,\"effectiveStdDev\":0.0274,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"ebitda_margin\",\"label\":\"Standalone EBITDA Margin (GAAP)\",\"kind\":\"operating\",\"unit\":\"percent\",\"baseValue\":0.2723,\"baseFormatted\":\"27.2%\",\"downsideValue\":0.22,\"upsideValue\":0.32,\"effectiveStdDev\":0.0304,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"kind\":\"macro\",\"unit\":\"percent\",\"baseValue\":0.0811,\"baseFormatted\":\"8.1%\",\"downsideValue\":0.098,\"upsideValue\":0.07,\"effectiveStdDev\":0.0085,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[]},{\"key\":\"synergy_realization\",\"label\":\"Synergy Plan Toward $8.5B EBITDA Target\",\"kind\":\"operating\",\"unit\":\"ratio\",\"baseValue\":1,\"baseFormatted\":\"1.00x\",\"downsideValue\":0.65,\"upsideValue\":1.15,\"effectiveStdDev\":0.152,\"uncertaintyRangeMultiplier\":1,\"varianceMultiplier\":1,\"isStale\":false,\"ttlDays\":30,\"jiraBindings\":[{\"issueKey\":\"CD-213\",\"summary\":\"[Diligence] Audit Year-3 $8.5B pro forma EBITDA target and integration plan\",\"jiraStatus\":\"Done\",\"statusName\":\"Done\",\"jiraAssignee\":\"Unassigned\",\"hurdleDiligenceState\":\"verified\",\"diligenceState\":\"ver
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 3. check_ic_gate (MSFT-ATVI)
- **HTTP Status:** `200` | **Latency:** `3274 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "tools/call",
  "params": {
    "name": "check_ic_gate",
    "arguments": {
      "thesisId": "MSFT-ATVI"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"thesisId\":\"deal-msft-atvi\",\"code\":\"MSFT-ATVI\",\"title\":\"Microsoft / Activision Blizzard\",\"icIssueKey\":\"CD-218\",\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"gateThresholdBand\":\"Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).\",\"summary\":\"All 4 committee approval checks pass.\",\"metrics\":{\"pHurdleMetPct\":96,\"downsideCasePct\":-14.72,\"cvar5UpsidePct\":-14.72,\"p50TargetPrice\":116137.3,\"p50UpsidePct\":68.31,\"openBlockerCount\":0,\"staleNodeCount\":0},\"thresholds\":{\"blockOnCriticalJira\":true,\"cvarWarningBufferPct\":10,\"diligenceRules\":{\"high\":2,\"low\":1.25,\"medium\":1.5,\"staleWideningEnabled\":false,\"staleWideningFactor\":1.15},\"driftHurdleProbability\":0.7,\"maxCvar5LossPct\":50,\"minHurdleProbability\":0.5,\"requirePositiveNpv\":true,\"targetUpsidePct\":0},\"proofs\":[{\"actualText\":\"96%\",\"detail\":\"Clears committee target (>= 70%) for positive NPV (IRR > 7.3% hurdle).\",\"id\":\"rule_hurdle_prob\",\"label\":\"Chance NPV is positive\",\"status\":\"pass\",\"thresholdText\":\">= 70% (Blocked < 50%)\"},{\"actualText\":\"-14.7%\",\"detail\":\"Average outcome across worst 5% of scenarios (-14.7%) stays within committee limit (-50.0%).\",\"id\":\"rule_cvar5\",\"label\":\"Downside case (worst 5% average)\",\"status\":\"pass\",\"thresholdText\":\">= -50.0%\"},{\"actualText\":\"0 blockers\",\"detail\":\"Zero flagged Jira due-diligence blockers linked to model assumptions.\",\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"status\":\"pass\",\"thresholdText\":\"0 critical flagged\"},{\"actualText\":\"All current\",\"detail\":\"All assumptions verified within their review window and all Jira diligence checks on schedule.\",\"id\":\"rule_freshness\",\"label\":\"Evidence freshness\",\"status\":\"pass\",\"thresholdText\":\"0 stale, 0 overdue\"}],\"auditIntegrity\":{\"valid\":true,\"snapshotCount\":1,\"headHashPrefix\":\"2d54ca8098e9dfe9\"},\"humanReviewNote\":\"Rule checklist provided for human Investment Committee sign-off.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "thesisId": "deal-msft-atvi",
      "code": "MSFT-ATVI",
      "title": "Microsoft / Activision Blizzard",
      "icIssueKey": "CD-218",
      "gateStatus": "CLEARED",
      "gateLabel": "Clears hurdle",
      "gateThresholdBand": "Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).",
      "summary": "All 4 committee approval checks pass.",
      "metrics": {
        "pHurdleMetPct": 96,
        "downsideCasePct": -14.72,
        "cvar5UpsidePct": -14.72,
        "p50TargetPrice": 116137.3,
        "p50UpsidePct": 68.31,
        "openBlockerCount": 0,
        "staleNodeCount": 0
      },
      "thresholds": {
        "blockOnCriticalJira": true,
        "cvarWarningBufferPct": 10,
        "diligenceRules": {
          "high": 2,
          "low": 1.25,
          "medium": 1.5,
          "staleWideningEnabled": false,
          "staleWideningFactor": 1.15
        },
        "driftHurdleProbability": 0.7,
        "maxCvar5LossPct": 50,
        "minHurdleProbability": 0.5,
        "requirePositiveNpv": true,
        "targetUpsidePct": 0
      },
      "proofs": [
        {
          "actualText": "96%",
          "detail": "Clears committee target (>= 70%) for positive NPV (IRR > 7.3% hurdle).",
          "id": "rule_hurdle_prob",
          "label": "Chance NPV is positive",
          "status": "pass",
          "thresholdText": ">= 70% (Blocked < 50%)"
        },
        {
          "actualText": "-14.7%",
          "detail": "Average outcome across worst 5% of scenarios (-14.7%) stays within committee limit (-50.0%).",
          "id": "rule_cvar5",
          "label": "Downside case (worst 5% average)",
          "status": "pa
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 4. path_to_clear (MARS-K)
- **HTTP Status:** `200` | **Latency:** `2759 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "method": "tools/call",
  "params": {
    "name": "path_to_clear",
    "arguments": {
      "thesisId": "MARS-K"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"snapshotHashPrefix\":\"ee4c230ab0fc\",\"dealCode\":\"MARS-K\",\"dealTitle\":\"Mars / Kellanova\",\"gateStatus\":\"DRIFT\",\"gateLabel\":\"At risk\",\"gateThresholdBand\":\"Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).\",\"verdict\":\"At risk: ~60% chance of positive NPV (target is 70%).\",\"chanceOfClearingPct\":58,\"requiredChancePct\":50,\"targetChancePct\":70,\"downsideCasePct\":-37.2,\"worst5PctAverage\":-37.2,\"openDiligenceIssues\":[],\"whatHasToBeTrue\":[{\"driver\":\"Discount Rate (WACC)\",\"key\":\"wacc\",\"today\":0.0718,\"todayFormatted\":\"7.2%\",\"threshold\":0.0734,\"thresholdFormatted\":\"7.3%\",\"direction\":\"above\",\"headroomPct\":2,\"varianceSharePct\":34,\"statement\":\"Deal fails if Discount Rate (WACC) rises above 7.3% (16 bps headroom).\"},{\"driver\":\"5Y Global Snacking Revenue CAGR\",\"key\":\"rev_cagr\",\"today\":0.045,\"todayFormatted\":\"4.5%\",\"threshold\":0.0359,\"thresholdFormatted\":\"3.6%\",\"direction\":\"below\",\"headroomPct\":-20,\"varianceSharePct\":31,\"statement\":\"Deal fails if 5Y Global Snacking Revenue CAGR falls below 3.6% (91 bps headroom).\"},{\"driver\":\"Snacking Adjusted EBITDA Margin\",\"key\":\"ebitda_margin\",\"today\":0.175,\"todayFormatted\":\"17.5%\",\"threshold\":0.17,\"thresholdFormatted\":\"17.0%\",\"direction\":\"below\",\"headroomPct\":-3,\"varianceSharePct\":30,\"statement\":\"Deal fails if Snacking Adjusted EBITDA Margin falls below 17.0% (50 bps headroom).\"},{\"driver\":\"Terminal Growth Rate\",\"key\":\"term_growth\",\"today\":0.025,\"todayFormatted\":\"2.5%\",\"threshold\":0.0227,\"thresholdFormatted\":\"2.3%\",\"direction\":\"below\",\"headroomPct\":-9,\"varianceSharePct\":6,\"statement\":\"Deal fails if Terminal Growth Rate falls below 2.3% (23 bps headroom).\"},{\"driver\":\"Procurement & Distribution Synergy\",\"key\":\"synergy_realization\",\"today\":1,\"todayFormatted\":\"1.00x\",\"threshold\":0.7616,\"thresholdFormatted\":\"0.76x\",\"direction\":\"below\",\"headroomPct\":-24,\"varianceSharePct\":1,\"statement\":\"Deal fails if Procurement & Distribution Synergy falls below 0.76x (23.8% headroom).\"}],\"citationNote\":\"All thresholds computed from saved check #1 (Snapshot #1).\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "snapshotHashPrefix": "ee4c230ab0fc",
      "dealCode": "MARS-K",
      "dealTitle": "Mars / Kellanova",
      "gateStatus": "DRIFT",
      "gateLabel": "At risk",
      "gateThresholdBand": "Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).",
      "verdict": "At risk: ~60% chance of positive NPV (target is 70%).",
      "chanceOfClearingPct": 58,
      "requiredChancePct": 50,
      "targetChancePct": 70,
      "downsideCasePct": -37.2,
      "worst5PctAverage": -37.2,
      "openDiligenceIssues": [],
      "whatHasToBeTrue": [
        {
          "driver": "Discount Rate (WACC)",
          "key": "wacc",
          "today": 0.0718,
          "todayFormatted": "7.2%",
          "threshold": 0.0734,
          "thresholdFormatted": "7.3%",
          "direction": "above",
          "headroomPct": 2,
          "varianceSharePct": 34,
          "statement": "Deal fails if Discount Rate (WACC) rises above 7.3% (16 bps headroom)."
        },
        {
          "driver": "5Y Global Snacking Revenue CAGR",
          "key": "rev_cagr",
          "today": 0.045,
          "todayFormatted": "4.5%",
          "threshold": 0.0359,
          "thresholdFormatted": "3.6%",
          "direction": "below",
          "headroomPct": -20,
          "varianceSharePct": 31,
          "statement": "Deal fails if 5Y Global Snacking Revenue CAGR falls below 3.6% (91 bps headroom)."
        },
        {
          "driver": "Snacking Adjusted EBITDA Margin",
          "key": "ebitda_margin
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 5. biggest_risk (NSC-USS)
- **HTTP Status:** `200` | **Latency:** `3219 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "tools/call",
  "params": {
    "name": "biggest_risk",
    "arguments": {
      "thesisId": "NSC-USS"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":1,\"snapshotHashPrefix\":\"69f9d003a53c\",\"dealCode\":\"NSC-USS\",\"dealTitle\":\"Nippon Steel / U.S. Steel (Cross-Border JPY/USD)\",\"gateStatus\":\"BLOCKED\",\"gateLabel\":\"Blocked\",\"gateThresholdBand\":\"Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).\",\"verdict\":\"Approval blocked: ~35% chance of positive NPV (committee minimum is 50%); downside case averages -85.5% (limit is -50%).\",\"topRiskDrivers\":[{\"driver\":\"Through-Cycle Steel EBITDA Margin\",\"riskSharePct\":62,\"breakevenStatement\":\"Needs Through-Cycle Steel EBITDA Margin above 17.5% to clear (today 11.8%).\",\"unitSensitivity\":\"+100 bps -> +$1.89B NPV (+12.6%)\"},{\"driver\":\"5Y Steel Revenue Growth (CAGR)\",\"riskSharePct\":31,\"breakevenStatement\":\"5Y Steel Revenue Growth (CAGR) alone cannot clear the hurdle within its modeled range.\",\"unitSensitivity\":\"+100 bps -> +$455M NPV (+3.0%)\"},{\"driver\":\"Discount Rate (WACC)\",\"riskSharePct\":5,\"breakevenStatement\":\"Discount Rate (WACC) alone cannot clear the hurdle within its modeled range.\",\"unitSensitivity\":\"+100 bps -> -$1.68B NPV (-11.1%)\"}],\"tailRiskComparison\":{\"downsideCasePct\":-85.45,\"correlatedStudentTCvar5Pct\":-85.45,\"independentNormalDownsidePct\":-85.47,\"naiveIndependentNormalCvar5Pct\":-85.47,\"extraDownsideWhenRisksCombinePp\":-0.02,\"additionalTailDownsidePp\":-0.02,\"explanation\":\"Because bad outcomes tend to happen together, the downside case is -0.0 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model).\"},\"flaggedDiligenceTickets\":[],\"citationNote\":\"Computed from saved check #1 (Snapshot #1). Final risk sign-off stays with human reviewers.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 1,
      "snapshotHashPrefix": "69f9d003a53c",
      "dealCode": "NSC-USS",
      "dealTitle": "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "gateThresholdBand": "Below 50% chance of clearing is Blocked; 50% to 70% is At risk; 70% or above Clears hurdle (assuming downside case is within -50% and no critical diligence issue is flagged).",
      "verdict": "Approval blocked: ~35% chance of positive NPV (committee minimum is 50%); downside case averages -85.5% (limit is -50%).",
      "topRiskDrivers": [
        {
          "driver": "Through-Cycle Steel EBITDA Margin",
          "riskSharePct": 62,
          "breakevenStatement": "Needs Through-Cycle Steel EBITDA Margin above 17.5% to clear (today 11.8%).",
          "unitSensitivity": "+100 bps -> +$1.89B NPV (+12.6%)"
        },
        {
          "driver": "5Y Steel Revenue Growth (CAGR)",
          "riskSharePct": 31,
          "breakevenStatement": "5Y Steel Revenue Growth (CAGR) alone cannot clear the hurdle within its modeled range.",
          "unitSensitivity": "+100 bps -> +$455M NPV (+3.0%)"
        },
        {
          "driver": "Discount Rate (WACC)",
          "riskSharePct": 5,
          "breakevenStatement": "Discount Rate (WACC) alone cannot clear the hurdle within its modeled range.",
          "unitSensitivity": "+100 bps -> -$1.68B NPV (-11.1%)"
        }
      ],
      "tailRiskComparison": {
        "downsideCasePct": -85.45,
        "correlatedStudentTCvar5Pct": -85.45,
        "independentNormalDownsidePct": -85.47,
        "naiveIndependentNormalCvar5Pct": -85.47,
        "extraDownsideWhenRisksCombinePp": -0.02,
        "additionalTailDownsidePp": -0.02,
        "explanation": "Because bad outcomes tend to happen together, the downside case is -0.0 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model)."
      },
      "flaggedDiligenceTickets": [],
      "citationNote": "Computed from saved check #1 (Snapshot #1). Final risk sign-off stays with human reviewers."
    }
  }
}
```

## 6. preview_macro_shock (AVGO-VMW WACC +1.5pp)
- **HTTP Status:** `200` | **Latency:** `4463 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "method": "tools/call",
  "params": {
    "name": "preview_macro_shock",
    "arguments": {
      "thesisId": "AVGO-VMW",
      "nodeKey": "wacc",
      "delta": 0.015
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":2,\"thesisId\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"persisted\":false,\"appliedShock\":{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"unit\":\"percent\",\"mode\":\"absolute\",\"delta\":0.015,\"baseValue\":0.0811,\"baseFormatted\":\"8.1%\",\"shockedValue\":0.0961,\"shockedFormatted\":\"9.6%\"},\"before\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":92,\"downsideCasePct\":-17.03,\"cvar5UpsidePct\":-17.03,\"p50Price\":92207.02,\"p50UpsidePct\":32.86},\"after\":{\"gateStatus\":\"DRIFT\",\"gateLabel\":\"At risk\",\"pHurdleMetPct\":64,\"downsideCasePct\":-31.21,\"cvar5UpsidePct\":-31.21,\"p50Price\":73774.41,\"p50UpsidePct\":6.3,\"p10Price\":58791.02,\"p90Price\":93543.42},\"deltaImpact\":{\"gateTransition\":\"Clears hurdle -> At risk\",\"pHurdleMetPctChange\":-28,\"cvar5UpsidePctChange\":-14.18,\"p50PriceChange\":-18432.61},\"topVarianceDrivers\":[{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"varianceSharePct\":34.05,\"rankCorrelation\":-0.6345,\"downsideImpactPct\":13.61,\"upsideImpactPct\":-10.9,\"deltaPerUnitText\":\"+100 bps -> -$8.75B NPV (-12.6%)\"},{\"nodeKey\":\"rev_cagr\",\"label\":\"5Y Revenue Growth (CAGR)\",\"varianceSharePct\":29.56,\"rankCorrelation\":0.5912,\"downsideImpactPct\":-7.28,\"upsideImpactPct\":8.02,\"deltaPerUnitText\":\"+100 bps -> +$1.97B NPV (+2.8%)\"},{\"nodeKey\":\"ebitda_margin\",\"label\":\"Standalone EBITDA Margin (GAAP)\",\"varianceSharePct\":19.41,\"rankCorrelation\":0.4791,\"downsideImpactPct\":-8.25,\"upsideImpactPct\":8.25,\"deltaPerUnitText\":\"+100 bps -> +$1.88B NPV (+2.7%)\"},{\"nodeKey\":\"synergy_realization\",\"label\":\"Synergy Plan Toward $8.5B EBITDA Target\",\"varianceSharePct\":7.84,\"rankCorrelation\":0.3044,\"downsideImpactPct\":-6.15,\"upsideImpactPct\":6.15,\"deltaPerUnitText\":\"+10 pp -> +$2.81B NPV (+4.0%)\"}],\"gateProofs\":[{\"id\":\"rule_hurdle_prob\",\"label\":\"Chance NPV is positive\",\"status\":\"warn\",\"actualText\":\"64%\",\"thresholdText\":\">= 70% (Blocked < 50%)\",\"detail\":\"Inside At risk band (50% to 70%). Review required before approval.\"},{\"id\":\"rule_cvar5\",\"label\":\"Downside case (worst 5% average)\",\"status\":\"pass\",\"actualText\":\"-31.2%\",\"thresholdText\":\">= -50.0%\",\"detail\":\"Average outcome across worst 5% of scenarios (-31.2%) stays within committee limit (-50.0%).\"},{\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"status\":\"pass\",\"actualText\":\"0 blockers\",\"thresholdText\":\"0 critical flagged\",\"detail\":\"Zero flagged Jira due-diligence blockers linked to model assumptions.\"},{\"id\":\"rule_freshness\",\"label\":\"Evidence freshness\",\"status\":\"pass\",\"actualText\":\"All current\",\"thresholdText\":\"0 stale, 0 overdue\",\"detail\":\"All assumptions verified within their review window and all Jira diligence checks on schedule.\"}],\"simulationMeta\":{\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"durationMs\":1177.08}}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 2,
      "thesisId": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "persisted": false,
      "appliedShock": {
        "nodeKey": "wacc",
        "label": "Discount Rate (WACC)",
        "unit": "percent",
        "mode": "absolute",
        "delta": 0.015,
        "baseValue": 0.0811,
        "baseFormatted": "8.1%",
        "shockedValue": 0.0961,
        "shockedFormatted": "9.6%"
      },
      "before": {
        "gateStatus": "CLEARED",
        "gateLabel": "Clears hurdle",
        "pHurdleMetPct": 92,
        "downsideCasePct": -17.03,
        "cvar5UpsidePct": -17.03,
        "p50Price": 92207.02,
        "p50UpsidePct": 32.86
      },
      "after": {
        "gateStatus": "DRIFT",
        "gateLabel": "At risk",
        "pHurdleMetPct": 64,
        "downsideCasePct": -31.21,
        "cvar5UpsidePct": -31.21,
        "p50Price": 73774.41,
        "p50UpsidePct": 6.3,
        "p10Price": 58791.02,
        "p90Price": 93543.42
      },
     
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 7. draft_ic_summary (AVGO-VMW)
- **HTTP Status:** `200` | **Latency:** `2951 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "method": "tools/call",
  "params": {
    "name": "draft_ic_summary",
    "arguments": {
      "thesisId": "AVGO-VMW"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":2,\"snapshotHashPrefix\":\"62960727d27c\",\"dealCode\":\"AVGO-VMW\",\"gateStatus\":\"CLEARED\",\"markdownSummary\":\"## Investment Committee Summary: Broadcom / VMware (AVGO-VMW)\\n- **Approval Gate Status:** Clears hurdle (Snapshot #2, verified `62960727d27c`)\\n- **Verdict:** Clears hurdle: ~90% chance of positive NPV (15.0% IRR vs 8.1% hurdle), downside case -17.0%, zero open blockers.\\n- **Deal Value vs Price Paid ($69.4B):** Median $92.2B (+32.9% NPV/Price), P10 to P90 range $71.8B to $121.7B.\\n- **Downside case (average of worst 5% of scenarios):** -17.0% (committee limit: -50%).\\n- **What Has to Be True:**\\n  - Deal fails if Discount Rate (WACC) rises above 10.1% (196 bps headroom).\\n  - Deal fails if 5Y Revenue Growth (CAGR) falls below -4.5% (1103 bps headroom).\\n  - Deal fails if Standalone EBITDA Margin (GAAP) falls below 17.5% (970 bps headroom).\\n- **Since Last Committee Review:** No material change since snapshot #1.\\n- **Decision Authority:** Draft summary for human Investment Committee sign-off.\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 2,
      "snapshotHashPrefix": "62960727d27c",
      "dealCode": "AVGO-VMW",
      "gateStatus": "CLEARED",
      "markdownSummary": "## Investment Committee Summary: Broadcom / VMware (AVGO-VMW)\n- **Approval Gate Status:** Clears hurdle (Snapshot #2, verified `62960727d27c`)\n- **Verdict:** Clears hurdle: ~90% chance of positive NPV (15.0% IRR vs 8.1% hurdle), downside case -17.0%, zero open blockers.\n- **Deal Value vs Price Paid ($69.4B):** Median $92.2B (+32.9% NPV/Price), P10 to P90 range $71.8B to $121.7B.\n- **Downside case (average of worst 5% of scenarios):** -17.0% (committee limit: -50%).\n- **What Has to Be True:**\n  - Deal fails if Discount Rate (WACC) rises above 10.1% (196 bps headroom).\n  - Deal fails if 5Y Revenue Growth (CAGR) falls below -4.5% (1103 bps headroom).\n  - Deal fails if Standalone EBITDA Margin (GAAP) falls below 17.5% (970 bps headroom).\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
    }
  }
}
```

## 8. commit_macro_shock (AVGO-VMW +0.5pp test)
- **HTTP Status:** `200` | **Latency:** `8309 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "method": "tools/call",
  "params": {
    "name": "commit_macro_shock",
    "arguments": {
      "thesisId": "AVGO-VMW",
      "nodeKey": "wacc",
      "delta": 0.005,
      "reason": "V6 live OAuth MCP tool verification (immediately reverted to baseline)"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":3,\"thesisId\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"persisted\":true,\"auditHashPrefix\":\"025fa30ed7feff59\",\"appliedShock\":{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"unit\":\"percent\",\"mode\":\"absolute\",\"delta\":0.005,\"baseValue\":0.0811,\"baseFormatted\":\"8.1%\",\"shockedValue\":0.08610000000000001,\"shockedFormatted\":\"8.6%\"},\"before\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":92,\"downsideCasePct\":-17.03,\"cvar5UpsidePct\":-17.03,\"p50Price\":92207.02,\"p50UpsidePct\":32.86},\"after\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":86,\"downsideCasePct\":-22.32,\"cvar5UpsidePct\":-22.32,\"p50Price\":85164.92,\"p50UpsidePct\":22.72,\"p10Price\":66895.14,\"p90Price\":110777.02},\"deltaImpact\":{\"gateTransition\":\"Clears hurdle (unchanged)\",\"pHurdleMetPctChange\":-6,\"cvar5UpsidePctChange\":-5.29,\"p50PriceChange\":-7042.1},\"topVarianceDrivers\":[{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"varianceSharePct\":38.37,\"rankCorrelation\":-0.6708,\"downsideImpactPct\":18.36,\"upsideImpactPct\":-14.2,\"deltaPerUnitText\":\"+100 bps -> -$11.36B NPV (-16.4%)\"},{\"nodeKey\":\"rev_cagr\",\"label\":\"5Y Revenue Growth (CAGR)\",\"varianceSharePct\":28.5,\"rankCorrelation\":0.5781,\"downsideImpactPct\":-8.63,\"upsideImpactPct\":9.52,\"deltaPerUnitText\":\"+100 bps -> +$2.34B NPV (+3.4%)\"},{\"nodeKey\":\"ebitda_margin\",\"label\":\"Standalone EBITDA Margin (GAAP)\",\"varianceSharePct\":17.44,\"rankCorrelation\":0.4522,\"downsideImpactPct\":-9.63,\"upsideImpactPct\":9.63,\"deltaPerUnitText\":\"+100 bps -> +$2.20B NPV (+3.2%)\"},{\"nodeKey\":\"synergy_realization\",\"label\":\"Synergy Plan Toward $8.5B EBITDA Target\",\"varianceSharePct\":6.61,\"rankCorrelation\":0.2783,\"downsideImpactPct\":-6.94,\"upsideImpactPct\":6.94,\"deltaPerUnitText\":\"+10 pp -> +$3.17B NPV (+4.6%)\"}],\"gateProofs\":[{\"id\":\"rule_hurdle_prob\",\"label\":\"Chance NPV is positive\",\"status\":\"pass\",\"actualText\":\"86%\",\"thresholdText\":\">= 70% (Blocked < 50%)\",\"detail\":\"Clears committee target (>= 70%) for positive NPV (IRR > 8.6% hurdle).\"},{\"id\":\"rule_cvar5\",\"label\":\"Downside case (worst 5% average)\",\"status\":\"pass\",\"actualText\":\"-22.3%\",\"thresholdText\":\">= -50.0%\",\"detail\":\"Average outcome across worst 5% of scenarios (-22.3%) stays within committee limit (-50.0%).\"},{\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"status\":\"pass\",\"actualText\":\"0 blockers\",\"thresholdText\":\"0 critical flagged\",\"detail\":\"Zero flagged Jira due-diligence blockers linked to model assumptions.\"},{\"id\":\"rule_freshness\",\"label\":\"Evidence freshness\",\"status\":\"pass\",\"actualText\":\"All current\",\"thresholdText\":\"0 stale, 0 overdue\",\"detail\":\"All assumptions verified within their review window and all Jira diligence checks on schedule.\"}],\"simulationMeta\":{\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"durationMs\":1165.1}}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 3,
      "thesisId": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "persisted": true,
      "auditHashPrefix": "025fa30ed7feff59",
      "appliedShock": {
        "nodeKey": "wacc",
        "label": "Discount Rate (WACC)",
        "unit": "percent",
        "mode": "absolute",
        "delta": 0.005,
        "baseValue": 0.0811,
        "baseFormatted": "8.1%",
        "shockedValue": 0.08610000000000001,
        "shockedFormatted": "8.6%"
      },
      "before": {
        "gateStatus": "CLEARED",
        "gateLabel": "Clears hurdle",
        "pHurdleMetPct": 92,
        "downsideCasePct": -17.03,
        "cvar5UpsidePct": -17.03,
        "p50Price": 92207.02,
        "p50UpsidePct": 32.86
      },
      "after": {
        "gateStatus": "CLEARED",
        "gateLabel": "Clears hurdle",
        "pHurdleMetPct": 86,
        "downsideCasePct": -22.32,
        "cvar5UpsidePct": -22.32,
  
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 8b. commit_macro_shock (revert AVGO-VMW to 0)
- **HTTP Status:** `200` | **Latency:** `4189 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "method": "tools/call",
  "params": {
    "name": "commit_macro_shock",
    "arguments": {
      "thesisId": "AVGO-VMW",
      "nodeKey": "wacc",
      "delta": 0,
      "reason": "Revert V6 live OAuth MCP verification shock to baseline"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":4,\"thesisId\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"persisted\":true,\"auditHashPrefix\":\"a46dd9ed458c61a9\",\"appliedShock\":{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"unit\":\"percent\",\"mode\":\"absolute\",\"delta\":0,\"baseValue\":0.0811,\"baseFormatted\":\"8.1%\",\"shockedValue\":0.0811,\"shockedFormatted\":\"8.1%\"},\"before\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":86,\"downsideCasePct\":-22.32,\"cvar5UpsidePct\":-22.32,\"p50Price\":85164.92,\"p50UpsidePct\":22.72},\"after\":{\"gateStatus\":\"CLEARED\",\"gateLabel\":\"Clears hurdle\",\"pHurdleMetPct\":92,\"downsideCasePct\":-17.03,\"cvar5UpsidePct\":-17.03,\"p50Price\":92207.02,\"p50UpsidePct\":32.86,\"p10Price\":71822.74,\"p90Price\":121745.37},\"deltaImpact\":{\"gateTransition\":\"Clears hurdle (unchanged)\",\"pHurdleMetPctChange\":6,\"cvar5UpsidePctChange\":5.29,\"p50PriceChange\":7042.1},\"topVarianceDrivers\":[{\"nodeKey\":\"wacc\",\"label\":\"Discount Rate (WACC)\",\"varianceSharePct\":40.83,\"rankCorrelation\":-0.6903,\"downsideImpactPct\":21.75,\"upsideImpactPct\":-16.45,\"deltaPerUnitText\":\"+100 bps -> -$13.15B NPV (-18.9%)\"},{\"nodeKey\":\"rev_cagr\",\"label\":\"5Y Revenue Growth (CAGR)\",\"varianceSharePct\":27.77,\"rankCorrelation\":0.5693,\"downsideImpactPct\":-9.49,\"upsideImpactPct\":10.47,\"deltaPerUnitText\":\"+100 bps -> +$2.57B NPV (+3.7%)\"},{\"nodeKey\":\"ebitda_margin\",\"label\":\"Standalone EBITDA Margin (GAAP)\",\"varianceSharePct\":16.32,\"rankCorrelation\":0.4363,\"downsideImpactPct\":-10.5,\"upsideImpactPct\":10.5,\"deltaPerUnitText\":\"+100 bps -> +$2.40B NPV (+3.5%)\"},{\"nodeKey\":\"synergy_realization\",\"label\":\"Synergy Plan Toward $8.5B EBITDA Target\",\"varianceSharePct\":5.96,\"rankCorrelation\":0.2636,\"downsideImpactPct\":-7.41,\"upsideImpactPct\":7.41,\"deltaPerUnitText\":\"+10 pp -> +$3.38B NPV (+4.9%)\"}],\"gateProofs\":[{\"id\":\"rule_hurdle_prob\",\"label\":\"Chance NPV is positive\",\"status\":\"pass\",\"actualText\":\"92%\",\"thresholdText\":\">= 70% (Blocked < 50%)\",\"detail\":\"Clears committee target (>= 70%) for positive NPV (IRR > 8.1% hurdle).\"},{\"id\":\"rule_cvar5\",\"label\":\"Downside case (worst 5% average)\",\"status\":\"pass\",\"actualText\":\"-17.0%\",\"thresholdText\":\">= -50.0%\",\"detail\":\"Average outcome across worst 5% of scenarios (-17.0%) stays within committee limit (-50.0%).\"},{\"id\":\"rule_critical_jira\",\"label\":\"Critical Jira Diligence Gate\",\"status\":\"pass\",\"actualText\":\"0 blockers\",\"thresholdText\":\"0 critical flagged\",\"detail\":\"Zero flagged Jira due-diligence blockers linked to model assumptions.\"},{\"id\":\"rule_freshness\",\"label\":\"Evidence freshness\",\"status\":\"pass\",\"actualText\":\"All current\",\"thresholdText\":\"0 stale, 0 overdue\",\"detail\":\"All assumptions verified within their review window and all Jira diligence checks on schedule.\"}],\"simulationMeta\":{\"trials\":5000,\"degreesOfFreedom\":5,\"seed\":20261222,\"durationMs\":1157.88}}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 4,
      "thesisId": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "persisted": true,
      "auditHashPrefix": "a46dd9ed458c61a9",
      "appliedShock": {
        "nodeKey": "wacc",
        "label": "Discount Rate (WACC)",
        "unit": "percent",
        "mode": "absolute",
        "delta": 0,
        "baseValue": 0.0811,
        "baseFormatted": "8.1%",
        "shockedValue": 0.0811,
        "shockedFormatted": "8.1%"
      },
      "before": {
        "gateStatus": "CLEARED",
        "gateLabel": "Clears hurdle",
        "pHurdleMetPct": 86,
        "downsideCasePct": -22.32,
        "cvar5UpsidePct": -22.32,
        "p50Price": 85164.92,
        "p50UpsidePct": 22.72
      },
      "after": {
        "gateStatus": "CLEARED",
        "gateLabel": "Clears hurdle",
        "pHurdleMetPct": 92,
        "downsideCasePct": -17.03,
        "cvar5UpsidePct": -17.03,
        "p50Price": 92207.02,
     
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```

## 9. create_diligence_task (AVGO-VMW test check)
- **HTTP Status:** `200` | **Latency:** `8839 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 12,
  "method": "tools/call",
  "params": {
    "name": "create_diligence_task",
    "arguments": {
      "thesisId": "AVGO-VMW",
      "nodeKey": "ebitda_margin",
      "summary": "V6 OAuth MCP live verification diligence check (low impact)",
      "impactLevel": "low",
      "isCritical": false
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 12,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":true,\"snapshotNumber\":5,\"thesisId\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"issueKey\":\"CD-239\",\"summary\":\"V6 OAuth MCP live verification diligence check (low impact)\",\"boundNodeKey\":\"ebitda_margin\",\"boundNodeLabel\":\"Standalone EBITDA Margin (GAAP)\",\"isCritical\":false,\"initialVarianceMultiplier\":1.25,\"gateTransition\":\"Clears hurdle (unchanged)\",\"metrics\":{\"pHurdleMetPct\":91,\"downsideCasePct\":-18.89,\"cvar5UpsidePct\":-18.89,\"cvar5ChangePct\":-1.86,\"openBlockerCount\":0},\"auditHashPrefix\":\"a773b13dc46ec8a3\",\"message\":\"Created Jira diligence task CD-239 bound to Standalone EBITDA Margin (GAAP) (ebitda_margin).\"}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": true,
      "snapshotNumber": 5,
      "thesisId": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "issueKey": "CD-239",
      "summary": "V6 OAuth MCP live verification diligence check (low impact)",
      "boundNodeKey": "ebitda_margin",
      "boundNodeLabel": "Standalone EBITDA Margin (GAAP)",
      "isCritical": false,
      "initialVarianceMultiplier": 1.25,
      "gateTransition": "Clears hurdle (unchanged)",
      "metrics": {
        "pHurdleMetPct": 91,
        "downsideCasePct": -18.89,
        "cvar5UpsidePct": -18.89,
        "cvar5ChangePct": -1.86,
        "openBlockerCount": 0
      },
      "auditHashPrefix": "a773b13dc46ec8a3",
      "message": "Created Jira diligence task CD-239 bound to Standalone EBITDA Margin (GAAP) (ebitda_margin)."
    }
  }
}
```

## 10. check_ic_gate (unknown deal AAPL-NFLX refusal)
- **HTTP Status:** `200` | **Latency:** `6456 ms`

**Request (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 13,
  "method": "tools/call",
  "params": {
    "name": "check_ic_gate",
    "arguments": {
      "thesisId": "AAPL-NFLX"
    }
  }
}
```

**Response (JSON-RPC 2.0):**
```json
{
  "jsonrpc": "2.0",
  "id": 13,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"ok\":false,\"code\":\"NOT_FOUND\",\"message\":\"No active deal matched \\\"AAPL-NFLX\\\". Active deals in Hurdle: Broadcom / VMware (AVGO-VMW), ADNOC (XRG) / Covestro (EUR) (ADNOC-COV), Adobe / Figma (ADBE-FIGMA), Amazon / iRobot (AMZN-IRBT), Cisco / Splunk (CSCO-SPLK), Mars / Kellanova (MARS-K), Microsoft / Activision Blizzard (MSFT-ATVI), Nippon Steel / U.S. Steel (Cross-Border JPY/USD) (NSC-USS), Novo Holdings / Catalent (Cross-Border FX) (NOVO-CTLT), Pfizer / Seagen (PFE-SGEN), Renesas / Altium (Cross-Border AUD/USD) (RNECY-ALU), Teladoc / Livongo (TDOC-LVGO).\",\"requestedDeal\":\"AAPL-NFLX\",\"activeDeals\":[{\"id\":\"deal-avgo-vmw\",\"code\":\"AVGO-VMW\",\"title\":\"Broadcom / VMware\",\"gateLabel\":\"Clears hurdle\"},{\"id\":\"deal-adnoc-cov\",\"code\":\"ADNOC-COV\",\"title\":\"ADNOC (XRG) / Covestro (EUR)\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-adbe-figma\",\"code\":\"ADBE-FIGMA\",\"title\":\"Adobe / Figma\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-amzn-irbt\",\"code\":\"AMZN-IRBT\",\"title\":\"Amazon / iRobot\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-csco-splk\",\"code\":\"CSCO-SPLK\",\"title\":\"Cisco / Splunk\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-mars-k\",\"code\":\"MARS-K\",\"title\":\"Mars / Kellanova\",\"gateLabel\":\"At risk\"},{\"id\":\"deal-msft-atvi\",\"code\":\"MSFT-ATVI\",\"title\":\"Microsoft / Activision Blizzard\",\"gateLabel\":\"Clears hurdle\"},{\"id\":\"deal-nsc-uss\",\"code\":\"NSC-USS\",\"title\":\"Nippon Steel / U.S. Steel (Cross-Border JPY/USD)\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-novo-ctlt\",\"code\":\"NOVO-CTLT\",\"title\":\"Novo Holdings / Catalent (Cross-Border FX)\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-pfe-sgen\",\"code\":\"PFE-SGEN\",\"title\":\"Pfizer / Seagen\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-rnecy-alu\",\"code\":\"RNECY-ALU\",\"title\":\"Renesas / Altium (Cross-Border AUD/USD)\",\"gateLabel\":\"Blocked\"},{\"id\":\"deal-tdoc-lvgo\",\"code\":\"TDOC-LVGO\",\"title\":\"Teladoc / Livongo\",\"gateLabel\":\"Blocked\"}]}"
      }
    ],
    "isError": false,
    "structuredContent": {
      "ok": false,
      "code": "NOT_FOUND",
      "message": "No active deal matched \"AAPL-NFLX\". Active deals in Hurdle: Broadcom / VMware (AVGO-VMW), ADNOC (XRG) / Covestro (EUR) (ADNOC-COV), Adobe / Figma (ADBE-FIGMA), Amazon / iRobot (AMZN-IRBT), Cisco / Splunk (CSCO-SPLK), Mars / Kellanova (MARS-K), Microsoft / Activision Blizzard (MSFT-ATVI), Nippon Steel / U.S. Steel (Cross-Border JPY/USD) (NSC-USS), Novo Holdings / Catalent (Cross-Border FX) (NOVO-CTLT), Pfizer / Seagen (PFE-SGEN), Renesas / Altium (Cross-Border AUD/USD) (RNECY-ALU), Teladoc / Livongo (TDOC-LVGO).",
      "requestedDeal": "AAPL-NFLX",
      "activeDeals": [
        {
          "id": "deal-avgo-vmw",
          "code": "AVGO-VMW",
          "title": "Broadcom / VMware",
          "gateLabel": "Clears hurdle"
        },
        {
          "id": "deal-adnoc-cov",
          "code": "ADNOC-COV",
          "title": "ADNOC (XRG) / Covestro (EUR)",
          "gateLabel": "Blocked"
        },
        {
          "id": "deal-adbe-figma",
          "code": "ADBE-FIGMA",
          "title": "Adobe / Figma",
          "gateLabel": "Blocked"
        },
        {
          "id": "deal-amzn-irbt",
          "code": "AMZN-IRBT",
          "title": "Amazon / iRobot",
          "gateLabel": "Blocked"
        },
        {
          "id": "deal-csco-splk",
          "code": "CSCO-SPLK",
          "title": "Cisco / Splunk",
          "gateLabel": "Blocked"
        },
        {
          "id": "deal-mars-k",
          "code": "MARS-K",
          "title": "Mars / Kellanova",
          "gateLabel": "At risk"
        },
        {
          "id": "deal-msft-atvi",
          "code": "MSFT-ATVI",
          "title": "Microsoft / Activision Blizzard",
          "gateLabel": "Clears hurdle"
        },
        {
          "id": "deal-nsc-uss",
          "code": "NSC-USS",
          "title": "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
          "gateLabel": "Blocked"
        },
        {
          "id": "deal
... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]
```
