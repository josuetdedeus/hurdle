# Hurdle Local Tool Handler Test Log (Archived v5 Reference)

> **Note:** This file is a local Node.js direct-handler test log invoking `src/rovo/actions.ts` functions directly (not a live Rovo chat session and not a live OAuth MCP session). For the **real live browser Rovo chat transcript** on production, see [qa/rovo-transcript.md](rovo-transcript.md). For the **real live OAuth 2.1 PKCE MCP client transcript** on production, see [qa/mcp-transcript.md](mcp-transcript.md).

---

# Hurdle Rovo Agent Verification Transcript (v5 / Production v3.0.0)

- **Agent:** `Hurdle Deal Assistant` (`hurdle-analyst-agent`)
- **Portfolio:** 12 international point-in-time public acquisitions (`AVGO-VMW`, `PFE-SGEN`, `MSFT-ATVI`, `NOVO-CTLT`, `ADBE-FIGMA`, `TDOC-LVGO`, `CSCO-SPLK`, `NSC-USS`, `ADNOC-COV`, `RNECY-ALU`, `AMZN-IRBT`, `MARS-K`)
- **Recorded:** 2026-12-13 against production v3.0.0 action handlers (`src/rovo/actions.ts`)
- **Questions tested:** 25 (covering all 12 deals, all 9 tools, read-only shock preview vs confirmed save, cross-border FX, and strict unknown-deal refusal)

## Q1: Which deals in our portfolio are blocked or cleared right now?
- **Tool invoked:** `list_theses`
- **Arguments:** `{}`

```json
{
  "ok": true,
  "count": 12,
  "gateThresholdGuide": "Each deal has a gate band: below the minimum chance (typically 60%) is Blocked; between minimum and target (60% to 75%) is At risk; at or above target (75%+) Clears hurdle if downside case is within limit and no critical check is flagged.",
  "theses": [
    {
      "id": "deal-adnoc-cov",
      "code": "ADNOC-COV",
      "title": "ADNOC (XRG) / Covestro (EUR)",
      "sector": "Chemical (Diversified)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-120",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 65,
      "downsideCasePct": -68.26,
      "cvar5UpsidePct": -68.26,
      "baseUpsidePct": 15.33,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-adbe-figma",
      "code": "ADBE-FIGMA",
      "title": "Adobe / Figma",
      "sector": "Software (System & Application)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-112",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 8,
      "downsideCasePct": -82.44,
      "cvar5UpsidePct": -82.44,
      "baseUpsidePct": -47.73,
      "openBlockerCount": 1,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-amzn-irbt",
      "code": "AMZN-IRBT",
      "title": "Amazon / iRobot",
      "sector": "Electronics (Consumer & Office)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-124",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 20,
      "downsideCasePct": -88.39,
      "cvar5UpsidePct": -88.39,
      "baseUpsidePct": -30.29,
      "openBlockerCount": 1,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "title": "Broadcom / VMware",
      "sector": "Software (System & Application)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-101",
      "confluencePageId": null,
      "gateStatus": "CLEARED",
      "gateLabel": "Clears hurdle",
      "pHurdleMetPct": 91,
      "downsideCasePct": -20.5,
      "cvar5UpsidePct": -20.5,
      "baseUpsidePct": 32.52,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-csco-splk",
      "code": "CSCO-SPLK",
      "title": "Cisco / Splunk",
      "sector": "Software (System & Application)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-116",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 29,
      "downsideCasePct": -56.63,
      "cvar5UpsidePct": -56.63,
      "baseUpsidePct": -14.15,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-mars-k",
      "code": "MARS-K",
      "title": "Mars / Kellanova",
      "sector": "Food Processing",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-126",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 56,
      "downsideCasePct": -36.72,
      "cvar5UpsidePct": -36.72,
      "baseUpsidePct": 2.23,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-msft-atvi",
      "code": "MSFT-ATVI",
      "title": "Microsoft / Activision Blizzard",
      "sector": "Software (Entertainment)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-107",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 94,
      "downsideCasePct": -22.14,
      "cvar5UpsidePct": -22.14,
      "baseUpsidePct": 65.23,
      "openBlockerCount": 1,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-nsc-uss",
      "code": "NSC-USS",
      "title": "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
      "sector": "Steel",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-118",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 10,
      "downsideCasePct": -137.1,
      "cvar5UpsidePct": -137.1,
      "baseUpsidePct": -59.55,
      "openBlockerCount": 1,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-novo-ctlt",
      "code": "NOVO-CTLT",
      "title": "Novo Holdings / Catalent (Cross-Border FX)",
      "sector": "Drugs (Pharmaceutical)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-110",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 21,
      "downsideCasePct": -107.5,
      "cvar5UpsidePct": -107.5,
      "baseUpsidePct": -32.36,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-pfe-sgen",
      "code": "PFE-SGEN",
      "title": "Pfizer / Seagen",
      "sector": "Drugs (Biotechnology)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-104",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 15,
      "downsideCasePct": -76.87,
      "cvar5UpsidePct": -76.87,
      "baseUpsidePct": -36.1,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-rnecy-alu",
      "code": "RNECY-ALU",
      "title": "Renesas / Altium (Cross-Border AUD/USD)",
      "sector": "Software (System & Application)",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-122",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 6,
      "downsideCasePct": -73.18,
      "cvar5UpsidePct": -73.18,
      "baseUpsidePct": -43.3,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    },
    {
      "id": "deal-tdoc-lvgo",
      "code": "TDOC-LVGO",
      "title": "Teladoc / Livongo",
      "sector": "Healthcare Information and Technology",
      "template": "ma_acquirer",
      "projectKey": "CD",
      "icIssueKey": "CD-114",
      "confluencePageId": null,
      "gateStatus": "BLOCKED",
      "gateLabel": "Blocked",
      "pHurdleMetPct": 2,
      "downsideCasePct": -98.2,
      "cvar5UpsidePct": -98.2,
      "baseUpsidePct": -75.59,
      "openBlockerCount": 0,
      "staleNodeCount": 0,
      "updatedAt": "2026-12-13T14:00:00.000Z"
    }
  ]
}
```

## Q2: Give me the full status of Broadcom / VMware (AVGO-VMW).
- **Tool invoked:** `get_thesis_state`
- **Arguments:** `{"thesisId":"AVGO-VMW"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesis": {
    "id": "deal-avgo-vmw",
    "code": "AVGO-VMW",
    "title": "Broadcom / VMware",
    "sector": "Software (System & Application)",
    "template": "ma_acquirer",
    "projectKey": "CD",
    "icIssueKey": "CD-101",
    "confluencePageId": null,
    "currentPrice": 142.5,
    "currencyPair": "DOMESTIC",
    "updatedAt": "2026-12-13T14:00:00.000Z"
  },
  "verdict": {
    "gateStatus": "CLEARED",
    "gateLabel": "Clears hurdle",
    "pHurdleMetPct": 91,
    "probabilityEstimate": {
      "exactPct": 90.8,
      "rounded5Pct": 90,
      "bandLowPct": 85,
      "bandHighPct": 95,
      "standardErrorPct": 0.41,
      "displayText": "~90% (85% to 95%, model estimate)"
    },
    "acquirerMetrics": {
      "totalPricePaidM": 69400,
      "equityPurchasePriceM": 61000,
      "netDebtAssumedM": 8000,
      "transactionFeesM": 400,
      "standaloneValueM": 59131.36,
      "pvSynergiesM": 32834.54,
      "npvToAcquirerM": 22565.9,
      "npvPctOfPrice": 32.52,
      "pNpvPositive": 0.9078,
      "pIrrBeatsHurdle": 0.9078,
      "baseDealIrr": 0.15,
      "p50DealIrr": 0.1592,
      "wacc": 0.0811,
      "hurdleRate": 0.0811,
      "year3Roic": 0.077,
      "year3RoicSpreadVsWacc": -0.0041,
      "premiumPaidM": 10268.64,
      "synergiesNeededM": 10268.64,
      "synergyCoverageRatio": 3.1976,
      "synergyCoverageSentence": "Paying $10.3B over standalone value; risk-adjusted synergies cover 320% ($32.8B).",
      "cvar5NpvM": -14224.51,
      "epsAccretionY1Pct": null,
      "epsAccretionY2Pct": null,
      "isPublicTarget": true,
      "currencySymbol": "$"
    },
    "uncorrelatedSensitivity": {
      "pHurdleMet": 0.9226,
      "pNpvPositive": 0.9226,
      "cvar5UpsidePct": -12.05,
      "rounded5Pct": 90,
      "summarySentence": "With correlations off: ~90% chance of clearing, -12.1% downside case."
    },
    "downsideCasePct": -20.5,
    "cvar5UpsidePct": -20.5,
    "baseTargetPrice": 91965.9,
    "baseUpsidePct": 32.52,
    "p10Price": 70134.62,
    "p50Price": 91652.34,
    "p90Price": 121520.39,
    "p10UpsidePct": 1.06,
    "p50UpsidePct": 32.06,
    "p90UpsidePct": 75.1,
    "openBlockerCount": 0,
    "staleNodeCount": 0,
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "matrixRepaired": false,
    "durationMs": 154.5
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "assumptions": [
    {
      "key": "rev_cagr",
      "label": "5Y Revenue Growth (CAGR)",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.065,
      "baseFormatted": "6.5%",
      "downsideValue": 0.02,
      "upsideValue": 0.11,
      "effectiveStdDev": 0.0274,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "ebitda_margin",
      "label": "Standalone EBITDA Margin (GAAP)",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.2723,
      "baseFormatted": "27.2%",
      "downsideValue": 0.22,
      "upsideValue": 0.32,
      "effectiveStdDev": 0.0304,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "wacc",
      "label": "Discount Rate (WACC)",
      "kind": "macro",
      "unit": "percent",
      "baseValue": 0.0811,
      "baseFormatted": "8.1%",
      "downsideValue": 0.098,
      "upsideValue": 0.07,
      "effectiveStdDev": 0.0085,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "synergy_realization",
      "label": "Synergy Plan Toward $8.5B EBITDA Target",
      "kind": "operating",
      "unit": "ratio",
      "baseValue": 1,
      "baseFormatted": "1.00x",
      "downsideValue": 0.65,
      "upsideValue": 1.15,
      "effectiveStdDev": 0.19,
      "uncertaintyRangeMultiplier": 1.25,
      "varianceMultiplier": 1.25,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": [
        {
          "issueKey": "CD-102",
          "summary": "Audit Year-3 $8.5B pro forma EBITDA bridge (SG&A consolidation and R&D focus)",
          "jiraStatus": "To Do",
          "statusName": "To Do",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "in_progress",
          "diligenceState": "in_progress",
          "isCritical": false,
          "uncertaintyRangeMultiplier": 1.25,
          "varianceMultiplier": 1.25
        }
      ]
    },
    {
      "key": "customer_retention",
      "label": "Enterprise Subscription Renewal Rate",
      "kind": "operating",
      "unit": "ratio",
      "baseValue": 1,
      "baseFormatted": "1.00x",
      "downsideValue": 0.88,
      "upsideValue": 1.05,
      "effectiveStdDev": 0.1034,
      "uncertaintyRangeMultiplier": 2,
      "varianceMultiplier": 2,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": [
        {
          "issueKey": "CD-103",
          "summary": "Assess top-500 enterprise renewal risk on perpetual-to-subscription shift",
          "jiraStatus": "To Do",
          "statusName": "To Do",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "in_progress",
          "diligenceState": "in_progress",
          "isCritical": true,
          "uncertaintyRangeMultiplier": 1.25,
          "varianceMultiplier": 1.25
        }
      ]
    },
    {
      "key": "term_growth",
      "label": "Terminal Growth Rate",
      "kind": "valuation",
      "unit": "percent",
      "baseValue": 0.025,
      "baseFormatted": "2.5%",
      "downsideValue": 0.015,
      "upsideValue": 0.032,
      "effectiveStdDev": 0.0052,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 90,
      "jiraBindings": []
    }
  ],
  "topVarianceDrivers": [
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 37.84,
      "rankCorrelation": -0.6619,
      "downsideImpactPct": 21.7,
      "upsideImpactPct": -16.41,
      "deltaPerUnitText": "+100 bps -> -$13.12B NPV (-18.9%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Revenue Growth (CAGR)",
      "varianceSharePct": 25.04,
      "rankCorrelation": 0.5385,
      "downsideImpactPct": -9.33,
      "upsideImpactPct": 10.27,
      "deltaPerUnitText": "+100 bps -> +$2.52B NPV (+3.6%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "Standalone EBITDA Margin (GAAP)",
      "varianceSharePct": 14.76,
      "rankCorrelation": 0.4134,
      "downsideImpactPct": -10.5,
      "upsideImpactPct": 10.5,
      "deltaPerUnitText": "+100 bps -> +$2.40B NPV (+3.5%)"
    },
    {
      "nodeKey": "customer_retention",
      "label": "Enterprise Subscription Renewal Rate",
      "varianceSharePct": 9.51,
      "rankCorrelation": 0.3318,
      "downsideImpactPct": -8.81,
      "upsideImpactPct": 8.52,
      "deltaPerUnitText": "+10 pp -> +$5.91B NPV (+8.5%)"
    },
    {
      "nodeKey": "synergy_realization",
      "label": "Synergy Plan Toward $8.5B EBITDA Target",
      "varianceSharePct": 9.3,
      "rankCorrelation": 0.3282,
      "downsideImpactPct": -9.26,
      "upsideImpactPct": 9.26,
      "deltaPerUnitText": "+10 pp -> +$3.38B NPV (+4.9%)"
    }
  ],
  "whatHasToBeTrue": [
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0811,
      "threshold": 0.0854,
      "statement": "Deal fails if Discount Rate (WACC) rises above 8.5% (43 bps headroom)."
    },
    {
      "driver": "5Y Revenue Growth (CAGR)",
      "key": "rev_cagr",
      "today": 0.065,
      "threshold": 0.0414,
      "statement": "Deal fails if 5Y Revenue Growth (CAGR) falls below 4.1% (236 bps headroom)."
    },
    {
      "driver": "Standalone EBITDA Margin (GAAP)",
      "key": "ebitda_margin",
      "today": 0.2723,
      "threshold": 0.2512,
      "statement": "Deal fails if Standalone EBITDA Margin (GAAP) falls below 25.1% (211 bps headroom)."
    },
    {
      "driver": "Enterprise Subscription Renewal Rate",
      "key": "customer_retention",
      "today": 1,
      "threshold": 0.899,
      "statement": "Deal fails if Enterprise Subscription Renewal Rate falls below 0.90x (10.1% headroom)."
    },
    {
      "driver": "Synergy Plan Toward $8.5B EBITDA Target",
      "key": "synergy_realization",
      "today": 1,
      "threshold": 0.8905,
      "statement": "Deal fails if Synergy Plan Toward $8.5B EBITDA Target falls below 0.89x (10.9% headroom)."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.025,
      "threshold": 0.015,
      "statement": "Deal fails if Terminal Growth Rate falls below 1.5% (100 bps headroom)."
    }
  ],
  "correlations": [
    {
      "fromKey": "rev_cagr",
      "toKey": "ebitda_margin",
      "rho": 0.35,
      "rationale": "Subscription software operating leverage raises margins as top-line scales."
    },
    {
      "fromKey": "customer_retention",
      "toKey": "synergy_realization",
      "rho": 0.3,
      "rationale": "Aggressive pricing/cost rationalization must balance enterprise renewal rates."
    },
    {
      "fromKey": "wacc",
      "toKey": "rev_cagr",
      "rho": -0.25,
      "rationale": "Higher enterprise financing costs slow IT infrastructure spending."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "6c1e1deb15a1af89"
  },
  "availableShockKeys": [
    "rev_cagr",
    "ebitda_margin",
    "wacc",
    "synergy_realization",
    "customer_retention",
    "term_growth"
  ],
  "humanReviewNote": "Quantitative diagnostics for human reviewers; all capital approval decisions remain with the Investment Committee."
}
```

## Q3: Why is Microsoft / Activision Blizzard (MSFT-ATVI) blocked?
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"MSFT-ATVI"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-msft-atvi",
  "code": "MSFT-ATVI",
  "title": "Microsoft / Activision Blizzard",
  "icIssueKey": "CD-107",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 1 failing check(s) and 1 warning(s).",
  "metrics": {
    "pHurdleMetPct": 94,
    "downsideCasePct": -22.14,
    "cvar5UpsidePct": -22.14,
    "p50TargetPrice": 113195.57,
    "p50UpsidePct": 64.05,
    "openBlockerCount": 1,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "pass",
      "actualText": "94%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Clears committee target (>= 75%) for positive NPV (IRR > 7.8% hurdle)."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "warn",
      "actualText": "-22.1%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-22.1%) sits within 3 points of loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "fail",
      "actualText": "1 critical flagged",
      "thresholdText": "0 critical flagged",
      "detail": "1 critical Jira diligence issue(s) flagged (CD-109), widening assumption variance and locking approval.",
      "linkedIssueKeys": [
        "CD-109"
      ]
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "a9012337c1845a2c"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q4: What would it take to clear Microsoft / Activision Blizzard?
- **Tool invoked:** `path_to_clear`
- **Arguments:** `{"thesisId":"MSFT-ATVI"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "a9012337c184",
  "dealCode": "MSFT-ATVI",
  "dealTitle": "Microsoft / Activision Blizzard",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Approval blocked: critical diligence ticket CD-109 is flagged.",
  "chanceOfClearingPct": 94,
  "requiredChancePct": 60,
  "targetChancePct": 75,
  "downsideCasePct": -22.14,
  "worst5PctAverage": -22.14,
  "openDiligenceIssues": [
    {
      "issueKey": "CD-109",
      "summary": "Review UK CMA cloud gaming remedy and Ubisoft streaming rights carve-out",
      "nodeLabel": "Regulatory Remedy & Console Access Retention",
      "jiraStatus": "Flagged",
      "jiraAssignee": "Unassigned",
      "hurdleDiligenceState": "flagged",
      "state": "flagged",
      "isCritical": true,
      "uncertaintyRangeMultiplier": 2,
      "varianceMultiplier": 2
    }
  ],
  "whatHasToBeTrue": [
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0731,
      "todayFormatted": "7.3%",
      "threshold": 0.0753,
      "thresholdFormatted": "7.5%",
      "direction": "above",
      "headroomPct": 3,
      "varianceSharePct": 38,
      "statement": "Deal fails if Discount Rate (WACC) rises above 7.5% (22 bps headroom)."
    },
    {
      "driver": "5Y Revenue Growth (CAGR)",
      "key": "rev_cagr",
      "today": 0.09,
      "todayFormatted": "9.0%",
      "threshold": 0.079,
      "thresholdFormatted": "7.9%",
      "direction": "below",
      "headroomPct": -12,
      "varianceSharePct": 36,
      "statement": "Deal fails if 5Y Revenue Growth (CAGR) falls below 7.9% (110 bps headroom)."
    },
    {
      "driver": "EBITDA Margin",
      "key": "ebitda_margin",
      "today": 0.4221,
      "todayFormatted": "42.2%",
      "threshold": 0.4072,
      "thresholdFormatted": "40.7%",
      "direction": "below",
      "headroomPct": -4,
      "varianceSharePct": 13,
      "statement": "Deal fails if EBITDA Margin falls below 40.7% (149 bps headroom)."
    },
    {
      "driver": "Regulatory Remedy & Console Access Retention",
      "key": "customer_retention",
      "today": 1,
      "todayFormatted": "1.00x",
      "threshold": 0.9523,
      "thresholdFormatted": "0.95x",
      "direction": "below",
      "headroomPct": -5,
      "varianceSharePct": 6,
      "statement": "Deal fails if Regulatory Remedy & Console Access Retention falls below 0.95x (4.8% headroom)."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.03,
      "todayFormatted": "3.0%",
      "threshold": 0.027,
      "thresholdFormatted": "2.7%",
      "direction": "below",
      "headroomPct": -10,
      "varianceSharePct": 4,
      "statement": "Deal fails if Terminal Growth Rate falls below 2.7% (30 bps headroom)."
    },
    {
      "driver": "Game Pass & Cloud Synergy Realization",
      "key": "synergy_realization",
      "today": 1,
      "todayFormatted": "1.00x",
      "threshold": 0.8405,
      "thresholdFormatted": "0.84x",
      "direction": "below",
      "headroomPct": -16,
      "varianceSharePct": 2,
      "statement": "Deal fails if Game Pass & Cloud Synergy Realization falls below 0.84x (15.9% headroom)."
    }
  ],
  "citationNote": "All thresholds computed from saved check #1 (Snapshot #1)."
}
```

## Q5: What is the biggest risk on Broadcom / VMware right now?
- **Tool invoked:** `biggest_risk`
- **Arguments:** `{"thesisId":"AVGO-VMW"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "6c1e1deb15a1",
  "dealCode": "AVGO-VMW",
  "dealTitle": "Broadcom / VMware",
  "gateStatus": "CLEARED",
  "gateLabel": "Clears hurdle",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Clears hurdle: ~90% chance of positive NPV (15.0% IRR vs 8.1% hurdle), downside case -20.5%, zero open blockers.",
  "topRiskDrivers": [
    {
      "driver": "Discount Rate (WACC)",
      "riskSharePct": 38,
      "breakevenStatement": "Deal fails if Discount Rate (WACC) rises above 8.5% (43 bps headroom).",
      "unitSensitivity": "+100 bps -> -$13.12B NPV (-18.9%)"
    },
    {
      "driver": "5Y Revenue Growth (CAGR)",
      "riskSharePct": 25,
      "breakevenStatement": "Deal fails if 5Y Revenue Growth (CAGR) falls below 4.1% (236 bps headroom).",
      "unitSensitivity": "+100 bps -> +$2.52B NPV (+3.6%)"
    },
    {
      "driver": "Standalone EBITDA Margin (GAAP)",
      "riskSharePct": 15,
      "breakevenStatement": "Deal fails if Standalone EBITDA Margin (GAAP) falls below 25.1% (211 bps headroom).",
      "unitSensitivity": "+100 bps -> +$2.40B NPV (+3.5%)"
    }
  ],
  "tailRiskComparison": {
    "downsideCasePct": -20.5,
    "correlatedStudentTCvar5Pct": -20.5,
    "independentNormalDownsidePct": -12.75,
    "naiveIndependentNormalCvar5Pct": -12.75,
    "extraDownsideWhenRisksCombinePp": 7.75,
    "additionalTailDownsidePp": 7.75,
    "explanation": "Because bad outcomes tend to happen together, the downside case is 7.8 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model)."
  },
  "flaggedDiligenceTickets": [],
  "citationNote": "Computed from saved check #1 (Snapshot #1). Final risk sign-off stays with human reviewers."
}
```

## Q6: Preview a +150 bps WACC shock on Broadcom / VMware without saving.
- **Tool invoked:** `preview_macro_shock`
- **Arguments:** `{"thesisId":"AVGO-VMW","nodeKey":"wacc","delta":150,"mode":"bps"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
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
    "pHurdleMetPct": 91,
    "downsideCasePct": -20.5,
    "cvar5UpsidePct": -20.5,
    "p50Price": 91652.34,
    "p50UpsidePct": 32.06
  },
  "after": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 63,
    "downsideCasePct": -34.43,
    "cvar5UpsidePct": -34.43,
    "p50Price": 73198.86,
    "p50UpsidePct": 5.47,
    "p10Price": 57109.18,
    "p90Price": 93537.48
  },
  "deltaImpact": {
    "gateTransition": "Clears hurdle -> Blocked",
    "pHurdleMetPctChange": -28,
    "cvar5UpsidePctChange": -13.93,
    "p50PriceChange": -18453.48
  },
  "topVarianceDrivers": [
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 30.98,
      "rankCorrelation": -0.6024,
      "downsideImpactPct": 13.58,
      "upsideImpactPct": -10.88,
      "deltaPerUnitText": "+100 bps -> -$8.73B NPV (-12.6%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Revenue Growth (CAGR)",
      "varianceSharePct": 26.04,
      "rankCorrelation": 0.5523,
      "downsideImpactPct": -7.16,
      "upsideImpactPct": 7.87,
      "deltaPerUnitText": "+100 bps -> +$1.93B NPV (+2.8%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "Standalone EBITDA Margin (GAAP)",
      "varianceSharePct": 17.19,
      "rankCorrelation": 0.4487,
      "downsideImpactPct": -8.25,
      "upsideImpactPct": 8.25,
      "deltaPerUnitText": "+100 bps -> +$1.88B NPV (+2.7%)"
    },
    {
      "nodeKey": "synergy_realization",
      "label": "Synergy Plan Toward $8.5B EBITDA Target",
      "varianceSharePct": 11.98,
      "rankCorrelation": 0.3746,
      "downsideImpactPct": -7.69,
      "upsideImpactPct": 7.69,
      "deltaPerUnitText": "+10 pp -> +$2.81B NPV (+4.0%)"
    }
  ],
  "gateProofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "warn",
      "actualText": "63%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Inside At risk band (60% to 75%). Review required before approval."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-34.4%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-34.4%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "simulationMeta": {
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "durationMs": 125.33
  }
}
```

## Q7: Preview a -200 bps EBITDA margin drop on Broadcom / VMware.
- **Tool invoked:** `preview_macro_shock`
- **Arguments:** `{"thesisId":"AVGO-VMW","nodeKey":"ebitda_margin","delta":-2,"mode":"percentage_points"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-avgo-vmw",
  "code": "AVGO-VMW",
  "persisted": false,
  "appliedShock": {
    "nodeKey": "ebitda_margin",
    "label": "Standalone EBITDA Margin (GAAP)",
    "unit": "percent",
    "mode": "absolute",
    "delta": -0.02,
    "baseValue": 0.2723,
    "baseFormatted": "27.2%",
    "shockedValue": 0.25229999999999997,
    "shockedFormatted": "25.2%",
    "inputNote": "Interpreted -2 as -2 percentage points (-2.0 pp)."
  },
  "before": {
    "gateStatus": "CLEARED",
    "gateLabel": "Clears hurdle",
    "pHurdleMetPct": 91,
    "downsideCasePct": -20.5,
    "cvar5UpsidePct": -20.5,
    "p50Price": 91652.34,
    "p50UpsidePct": 32.06
  },
  "after": {
    "gateStatus": "DRIFT",
    "gateLabel": "At risk",
    "pHurdleMetPct": 86,
    "downsideCasePct": -24.78,
    "cvar5UpsidePct": -24.78,
    "p50Price": 86930.61,
    "p50UpsidePct": 25.26,
    "p10Price": 66564.51,
    "p90Price": 115125.47
  },
  "deltaImpact": {
    "gateTransition": "Clears hurdle -> At risk",
    "pHurdleMetPctChange": -5,
    "cvar5UpsidePctChange": -4.28,
    "p50PriceChange": -4721.73
  },
  "topVarianceDrivers": [
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 37.09,
      "rankCorrelation": -0.6548,
      "downsideImpactPct": 20.45,
      "upsideImpactPct": -15.48,
      "deltaPerUnitText": "+100 bps -> -$12.38B NPV (-17.8%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Revenue Growth (CAGR)",
      "varianceSharePct": 24.52,
      "rankCorrelation": 0.5324,
      "downsideImpactPct": -8.57,
      "upsideImpactPct": 9.44,
      "deltaPerUnitText": "+100 bps -> +$2.32B NPV (+3.3%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "Standalone EBITDA Margin (GAAP)",
      "varianceSharePct": 15.73,
      "rankCorrelation": 0.4264,
      "downsideImpactPct": -10.5,
      "upsideImpactPct": 10.5,
      "deltaPerUnitText": "+100 bps -> +$2.40B NPV (+3.5%)"
    },
    {
      "nodeKey": "synergy_realization",
      "label": "Synergy Plan Toward $8.5B EBITDA Target",
      "varianceSharePct": 9.98,
      "rankCorrelation": 0.3397,
      "downsideImpactPct": -9.23,
      "upsideImpactPct": 9.23,
      "deltaPerUnitText": "+10 pp -> +$3.37B NPV (+4.9%)"
    }
  ],
  "gateProofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "pass",
      "actualText": "86%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Clears committee target (>= 75%) for positive NPV (IRR > 8.1% hurdle)."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "warn",
      "actualText": "-24.8%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-24.8%) sits within 3 points of loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "simulationMeta": {
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "durationMs": 135.56
  }
}
```

## Q8: Draft an investment committee summary for Broadcom / VMware.
- **Tool invoked:** `draft_ic_summary`
- **Arguments:** `{"thesisId":"AVGO-VMW"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "6c1e1deb15a1",
  "dealCode": "AVGO-VMW",
  "gateStatus": "CLEARED",
  "markdownSummary": "## Investment Committee Summary: Broadcom / VMware (AVGO-VMW)\n- **Approval Gate Status:** Clears hurdle (Snapshot #1, verified `6c1e1deb15a1`)\n- **Verdict:** Clears hurdle: ~90% chance of positive NPV (15.0% IRR vs 8.1% hurdle), downside case -20.5%, zero open blockers.\n- **Deal Value vs Price Paid ($69.4B):** Median $91.7B (+32.1% NPV/Price), P10 to P90 range $70.1B to $121.5B.\n- **Downside case (average of worst 5% of scenarios):** -20.5% (committee limit: -25%).\n- **What Has to Be True:**\n  - Deal fails if Discount Rate (WACC) rises above 8.5% (43 bps headroom).\n  - Deal fails if 5Y Revenue Growth (CAGR) falls below 4.1% (236 bps headroom).\n  - Deal fails if Standalone EBITDA Margin (GAAP) falls below 25.1% (211 bps headroom).\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
}
```

## Q9: Check the approval gate for Teladoc / Livongo (TDOC-LVGO).
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"TDOC-LVGO"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-tdoc-lvgo",
  "code": "TDOC-LVGO",
  "title": "Teladoc / Livongo",
  "icIssueKey": "CD-114",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 2 failing check(s) and 0 warning(s).",
  "metrics": {
    "pHurdleMetPct": 2,
    "downsideCasePct": -98.2,
    "cvar5UpsidePct": -98.2,
    "p50TargetPrice": 4451.97,
    "p50UpsidePct": -75.62,
    "openBlockerCount": 0,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "2%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (2% < 60%) for positive NPV (IRR > 7.6% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-98.2%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-98.2%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "fb95d7650523812c"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q10: What is the biggest risk on Teladoc / Livongo?
- **Tool invoked:** `biggest_risk`
- **Arguments:** `{"thesisId":"TDOC-LVGO"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "fb95d7650523",
  "dealCode": "TDOC-LVGO",
  "dealTitle": "Teladoc / Livongo",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Approval blocked: ~0% chance of positive NPV (committee minimum is 60%); downside case averages -98.2% (limit is -25%).",
  "topRiskDrivers": [
    {
      "driver": "7Y Chronic-Care Revenue CAGR",
      "riskSharePct": 43,
      "breakevenStatement": "7Y Chronic-Care Revenue CAGR alone cannot clear the hurdle within its modeled range.",
      "unitSensitivity": "+100 bps -> +$154M NPV (+0.8%)"
    },
    {
      "driver": "Mature Digital Health EBITDA Margin",
      "riskSharePct": 38,
      "breakevenStatement": "Mature Digital Health EBITDA Margin alone cannot clear the hurdle within its modeled range.",
      "unitSensitivity": "+100 bps -> +$259M NPV (+1.4%)"
    },
    {
      "driver": "Cross-Sell Revenue Synergy Realization",
      "riskSharePct": 10,
      "breakevenStatement": "Cross-Sell Revenue Synergy Realization alone cannot clear the hurdle within its modeled range.",
      "unitSensitivity": "+10 pp -> +$148M NPV (+0.8%)"
    }
  ],
  "tailRiskComparison": {
    "downsideCasePct": -98.2,
    "correlatedStudentTCvar5Pct": -98.2,
    "independentNormalDownsidePct": -96.56,
    "naiveIndependentNormalCvar5Pct": -96.56,
    "extraDownsideWhenRisksCombinePp": 1.64,
    "additionalTailDownsidePp": 1.64,
    "explanation": "Because bad outcomes tend to happen together, the downside case is 1.6 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model)."
  },
  "flaggedDiligenceTickets": [],
  "citationNote": "Computed from saved check #1 (Snapshot #1). Final risk sign-off stays with human reviewers."
}
```

## Q11: Check the approval gate for Adobe / Figma (ADBE-FIGMA).
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"ADBE-FIGMA"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-adbe-figma",
  "code": "ADBE-FIGMA",
  "title": "Adobe / Figma",
  "icIssueKey": "CD-112",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 3 failing check(s) and 0 warning(s).",
  "metrics": {
    "pHurdleMetPct": 8,
    "downsideCasePct": -82.44,
    "cvar5UpsidePct": -82.44,
    "p50TargetPrice": 10246.84,
    "p50UpsidePct": -48.64,
    "openBlockerCount": 1,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "8%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (8% < 60%) for positive NPV (IRR > 9.6% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-82.4%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-82.4%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "fail",
      "actualText": "1 critical flagged",
      "thresholdText": "0 critical flagged",
      "detail": "1 critical Jira diligence issue(s) flagged (CD-113), widening assumption variance and locking approval.",
      "linkedIssueKeys": [
        "CD-113"
      ]
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "3a930c81a71be4b4"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q12: What would it take to clear Adobe / Figma?
- **Tool invoked:** `path_to_clear`
- **Arguments:** `{"thesisId":"ADBE-FIGMA"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "3a930c81a71b",
  "dealCode": "ADBE-FIGMA",
  "dealTitle": "Adobe / Figma",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Approval blocked: ~10% chance of positive NPV (committee minimum is 60%); downside case averages -82.4% (limit is -25%); critical diligence ticket CD-113 is flagged.",
  "chanceOfClearingPct": 8,
  "requiredChancePct": 60,
  "targetChancePct": 75,
  "downsideCasePct": -82.44,
  "worst5PctAverage": -82.44,
  "openDiligenceIssues": [
    {
      "issueKey": "CD-113",
      "summary": "Assess UK CMA and EC Phase 2 antitrust risk on Adobe XD / Figma design overlap",
      "nodeLabel": "Antitrust Clearance & Product Overlap Factor",
      "jiraStatus": "Flagged",
      "jiraAssignee": "Unassigned",
      "hurdleDiligenceState": "flagged",
      "state": "flagged",
      "isCritical": true,
      "uncertaintyRangeMultiplier": 2,
      "varianceMultiplier": 2
    }
  ],
  "whatHasToBeTrue": [
    {
      "driver": "7Y ARR & Revenue Growth (CAGR)",
      "key": "rev_cagr",
      "today": 0.32,
      "todayFormatted": "32.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 51,
      "statement": "7Y ARR & Revenue Growth (CAGR) alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Mature SaaS EBITDA Margin",
      "key": "ebitda_margin",
      "today": 0.35,
      "todayFormatted": "35.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 23,
      "statement": "Mature SaaS EBITDA Margin alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0905,
      "todayFormatted": "9.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 21,
      "statement": "Discount Rate (WACC) alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Antitrust Clearance & Product Overlap Factor",
      "key": "customer_retention",
      "today": 1,
      "todayFormatted": "1.00x",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 3,
      "statement": "Antitrust Clearance & Product Overlap Factor alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.03,
      "todayFormatted": "3.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 1,
      "statement": "Terminal Growth Rate alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Creative Cloud Cross-Sell Synergy",
      "key": "synergy_realization",
      "today": 1,
      "todayFormatted": "1.00x",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 1,
      "statement": "Creative Cloud Cross-Sell Synergy alone cannot clear the hurdle within its modeled range."
    }
  ],
  "citationNote": "All thresholds computed from saved check #1 (Snapshot #1)."
}
```

## Q13: Check Pfizer / Seagen (PFE-SGEN) deal state and hurdle odds.
- **Tool invoked:** `get_thesis_state`
- **Arguments:** `{"thesisId":"PFE-SGEN"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesis": {
    "id": "deal-pfe-sgen",
    "code": "PFE-SGEN",
    "title": "Pfizer / Seagen",
    "sector": "Drugs (Biotechnology)",
    "template": "ma_acquirer",
    "projectKey": "CD",
    "icIssueKey": "CD-104",
    "confluencePageId": null,
    "currentPrice": 229,
    "currencyPair": "DOMESTIC",
    "updatedAt": "2026-12-13T14:00:00.000Z"
  },
  "verdict": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 15,
    "probabilityEstimate": {
      "exactPct": 15.1,
      "rounded5Pct": 15,
      "bandLowPct": 10,
      "bandHighPct": 20,
      "standardErrorPct": 0.51,
      "displayText": "~15% (10% to 20%, model estimate)"
    },
    "acquirerMetrics": {
      "totalPricePaidM": 43350,
      "equityPurchasePriceM": 43000,
      "netDebtAssumedM": 0,
      "transactionFeesM": 350,
      "standaloneValueM": 20427.89,
      "pvSynergiesM": 7271.67,
      "npvToAcquirerM": -15650.44,
      "npvPctOfPrice": -36.1,
      "pNpvPositive": 0.1514,
      "pIrrBeatsHurdle": 0.1514,
      "baseDealIrr": 0.0316,
      "p50DealIrr": 0.0263,
      "wacc": 0.0932,
      "hurdleRate": 0.0982,
      "year3Roic": 0.024,
      "year3RoicSpreadVsWacc": -0.0692,
      "premiumPaidM": 22922.11,
      "synergiesNeededM": 22922.11,
      "synergyCoverageRatio": 0.3172,
      "synergyCoverageSentence": "Paying $22.9B over standalone value; modeled synergies cover 32% ($7.3B vs $22.9B needed).",
      "cvar5NpvM": -33321.91,
      "epsAccretionY1Pct": null,
      "epsAccretionY2Pct": null,
      "isPublicTarget": true,
      "currencySymbol": "$"
    },
    "uncorrelatedSensitivity": {
      "pHurdleMet": 0.1082,
      "pNpvPositive": 0.1082,
      "cvar5UpsidePct": -72.48,
      "rounded5Pct": 10,
      "summarySentence": "With correlations off: ~10% chance of clearing, -72.5% downside case."
    },
    "downsideCasePct": -76.87,
    "cvar5UpsidePct": -76.87,
    "baseTargetPrice": 27699.56,
    "baseUpsidePct": -36.1,
    "p10Price": 15624.46,
    "p50Price": 27363.62,
    "p90Price": 49589.02,
    "p10UpsidePct": -63.96,
    "p50UpsidePct": -36.88,
    "p90UpsidePct": 14.39,
    "openBlockerCount": 0,
    "staleNodeCount": 0,
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "matrixRepaired": false,
    "durationMs": 57.17
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "assumptions": [
    {
      "key": "rev_cagr",
      "label": "8Y Oncology Revenue CAGR (FY22 to 2030)",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.226,
      "baseFormatted": "22.6%",
      "downsideValue": 0.13,
      "upsideValue": 0.29,
      "effectiveStdDev": 0.0486,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "ebitda_margin",
      "label": "Mature Commercial Oncology EBITDA Margin",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.3359,
      "baseFormatted": "33.6%",
      "downsideValue": 0.22,
      "upsideValue": 0.44,
      "effectiveStdDev": 0.0669,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "wacc",
      "label": "Discount Rate (WACC)",
      "kind": "macro",
      "unit": "percent",
      "baseValue": 0.0932,
      "baseFormatted": "9.3%",
      "downsideValue": 0.112,
      "upsideValue": 0.078,
      "effectiveStdDev": 0.012875000000000001,
      "uncertaintyRangeMultiplier": 1.25,
      "varianceMultiplier": 1.25,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": [
        {
          "issueKey": "CD-105",
          "summary": "Verify $31B acquisition debt tranche covenant headroom and rating-agency impact",
          "jiraStatus": "To Do",
          "statusName": "To Do",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "in_progress",
          "diligenceState": "in_progress",
          "isCritical": false,
          "uncertaintyRangeMultiplier": 1.25,
          "varianceMultiplier": 1.25
        }
      ]
    },
    {
      "key": "synergy_realization",
      "label": "Cost & Commercial Synergy Realization",
      "kind": "operating",
      "unit": "ratio",
      "baseValue": 1,
      "baseFormatted": "1.00x",
      "downsideValue": 0.6,
      "upsideValue": 1.2,
      "effectiveStdDev": 0.1824,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "customer_retention",
      "label": "Clinical Pipeline & Padcev/Adcetris Probability",
      "kind": "binary_catalyst",
      "unit": "ratio",
      "baseValue": 1,
      "baseFormatted": "1.00x",
      "downsideValue": 0.72,
      "upsideValue": 1.15,
      "effectiveStdDev": 0.19605,
      "uncertaintyRangeMultiplier": 1.5,
      "varianceMultiplier": 1.5,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": [
        {
          "issueKey": "CD-106",
          "summary": "Review Phase 3 EV-302 Padcev first-line bladder cancer data and FTC divestiture scope",
          "jiraStatus": "To Do",
          "statusName": "To Do",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "in_progress",
          "diligenceState": "in_progress",
          "isCritical": false,
          "uncertaintyRangeMultiplier": 1.25,
          "varianceMultiplier": 1.25
        }
      ]
    },
    {
      "key": "term_growth",
      "label": "Terminal Growth Rate",
      "kind": "valuation",
      "unit": "percent",
      "baseValue": 0.025,
      "baseFormatted": "2.5%",
      "downsideValue": 0.01,
      "upsideValue": 0.035,
      "effectiveStdDev": 0.006,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 90,
      "jiraBindings": []
    }
  ],
  "topVarianceDrivers": [
    {
      "nodeKey": "rev_cagr",
      "label": "8Y Oncology Revenue CAGR (FY22 to 2030)",
      "varianceSharePct": 42.97,
      "rankCorrelation": 0.7718,
      "downsideImpactPct": -12.34,
      "upsideImpactPct": 16,
      "deltaPerUnitText": "+100 bps -> +$1.29B NPV (+3.0%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "Mature Commercial Oncology EBITDA Margin",
      "varianceSharePct": 21.28,
      "rankCorrelation": 0.5432,
      "downsideImpactPct": -12.6,
      "upsideImpactPct": 12.6,
      "deltaPerUnitText": "+100 bps -> +$816M NPV (+1.9%)"
    },
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 17.85,
      "rankCorrelation": -0.4974,
      "downsideImpactPct": 17.42,
      "upsideImpactPct": -11.98,
      "deltaPerUnitText": "+100 bps -> -$4.18B NPV (-9.6%)"
    },
    {
      "nodeKey": "customer_retention",
      "label": "Clinical Pipeline & Padcev/Adcetris Probability",
      "varianceSharePct": 16.66,
      "rankCorrelation": 0.4806,
      "downsideImpactPct": -9.24,
      "upsideImpactPct": 9.24,
      "deltaPerUnitText": "+10 pp -> +$2.04B NPV (+4.7%)"
    },
    {
      "nodeKey": "term_growth",
      "label": "Terminal Growth Rate",
      "varianceSharePct": 0.8,
      "rankCorrelation": 0.1054,
      "downsideImpactPct": -3.33,
      "upsideImpactPct": 3.97,
      "deltaPerUnitText": "+100 bps -> +$3.07B NPV (+7.1%)"
    }
  ],
  "whatHasToBeTrue": [
    {
      "driver": "8Y Oncology Revenue CAGR (FY22 to 2030)",
      "key": "rev_cagr",
      "today": 0.226,
      "threshold": null,
      "statement": "8Y Oncology Revenue CAGR (FY22 to 2030) alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Mature Commercial Oncology EBITDA Margin",
      "key": "ebitda_margin",
      "today": 0.3359,
      "threshold": null,
      "statement": "Mature Commercial Oncology EBITDA Margin alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0932,
      "threshold": null,
      "statement": "Discount Rate (WACC) alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Clinical Pipeline & Padcev/Adcetris Probability",
      "key": "customer_retention",
      "today": 1,
      "threshold": null,
      "statement": "Clinical Pipeline & Padcev/Adcetris Probability alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.025,
      "threshold": null,
      "statement": "Terminal Growth Rate alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Cost & Commercial Synergy Realization",
      "key": "synergy_realization",
      "today": 1,
      "threshold": null,
      "statement": "Cost & Commercial Synergy Realization alone cannot clear the hurdle within its modeled range."
    }
  ],
  "correlations": [
    {
      "fromKey": "customer_retention",
      "toKey": "rev_cagr",
      "rho": 0.5,
      "rationale": "Oncology clinical label expansions directly drive 2030 revenue trajectory."
    },
    {
      "fromKey": "rev_cagr",
      "toKey": "ebitda_margin",
      "rho": 0.4,
      "rationale": "High gross-margin oncology drugs scale EBITDA margin rapidly with volume."
    },
    {
      "fromKey": "wacc",
      "toKey": "rev_cagr",
      "rho": -0.15,
      "rationale": "Higher financing costs weigh on R&D reinvestment capacity."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "8ebafd364c13e4d0"
  },
  "availableShockKeys": [
    "rev_cagr",
    "ebitda_margin",
    "wacc",
    "synergy_realization",
    "customer_retention",
    "term_growth"
  ],
  "humanReviewNote": "Quantitative diagnostics for human reviewers; all capital approval decisions remain with the Investment Committee."
}
```

## Q14: Preview a +10% EUR/USD FX shock on Novo Holdings / Catalent (NOVO-CTLT).
- **Tool invoked:** `preview_macro_shock`
- **Arguments:** `{"thesisId":"NOVO-CTLT","nodeKey":"fx_rate","delta":10,"mode":"relative_pct"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-novo-ctlt",
  "code": "NOVO-CTLT",
  "persisted": false,
  "appliedShock": {
    "nodeKey": "fx_rate",
    "label": "EUR/USD Exchange Rate",
    "unit": "fx_rate",
    "mode": "relative_pct",
    "delta": 10,
    "baseValue": 1.0746,
    "baseFormatted": "1.07",
    "shockedValue": 1.18206,
    "shockedFormatted": "1.18"
  },
  "before": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 21,
    "downsideCasePct": -107.5,
    "cvar5UpsidePct": -107.5,
    "p50Price": 11307.53,
    "p50UpsidePct": -32.29
  },
  "after": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 22,
    "downsideCasePct": -107.68,
    "cvar5UpsidePct": -107.68,
    "p50Price": 11584.73,
    "p50UpsidePct": -30.63,
    "p10Price": 4049.6,
    "p90Price": 22046.26
  },
  "deltaImpact": {
    "gateTransition": "Blocked (unchanged)",
    "pHurdleMetPctChange": 1,
    "cvar5UpsidePctChange": -0.18,
    "p50PriceChange": 277.2
  },
  "topVarianceDrivers": [
    {
      "nodeKey": "ebitda_margin",
      "label": "CDMO Adjusted EBITDA Margin",
      "varianceSharePct": 72.9,
      "rankCorrelation": 0.9359,
      "downsideImpactPct": -38.87,
      "upsideImpactPct": 38.87,
      "deltaPerUnitText": "+100 bps -> +$1.07B NPV (+6.4%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Fill-Finish Revenue Growth (CAGR)",
      "varianceSharePct": 21.05,
      "rankCorrelation": 0.5028,
      "downsideImpactPct": -6.43,
      "upsideImpactPct": 7.25,
      "deltaPerUnitText": "+100 bps -> +$293M NPV (+1.8%)"
    },
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 4.1,
      "rankCorrelation": -0.2221,
      "downsideImpactPct": 12.04,
      "upsideImpactPct": -9.03,
      "deltaPerUnitText": "+100 bps -> -$1.79B NPV (-10.7%)"
    },
    {
      "nodeKey": "term_growth",
      "label": "Terminal Growth Rate",
      "varianceSharePct": 0.97,
      "rankCorrelation": 0.108,
      "downsideImpactPct": -4.48,
      "upsideImpactPct": 5.61,
      "deltaPerUnitText": "+100 bps -> +$1.70B NPV (+10.2%)"
    }
  ],
  "gateProofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "22%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (22% < 60%) for positive NPV (IRR > 8.3% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-107.7%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-107.7%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "simulationMeta": {
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "durationMs": 28.18
  }
}
```

## Q15: What is the biggest risk on Nippon Steel / U.S. Steel (NSC-USS)?
- **Tool invoked:** `biggest_risk`
- **Arguments:** `{"thesisId":"NSC-USS"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "4befb0e5e7ae",
  "dealCode": "NSC-USS",
  "dealTitle": "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Approval blocked: ~10% chance of positive NPV (committee minimum is 60%); downside case averages -137.1% (limit is -25%); critical diligence ticket CD-119 is flagged.",
  "topRiskDrivers": [
    {
      "driver": "Through-Cycle Steel EBITDA Margin",
      "riskSharePct": 73,
      "breakevenStatement": "Needs Through-Cycle Steel EBITDA Margin above 23.9% to clear (today 11.8%).",
      "unitSensitivity": "+100 bps -> +$1.89B NPV (+12.6%)"
    },
    {
      "driver": "5Y Steel Revenue Growth (CAGR)",
      "riskSharePct": 25,
      "breakevenStatement": "5Y Steel Revenue Growth (CAGR) alone cannot clear the hurdle within its modeled range.",
      "unitSensitivity": "+100 bps -> +$54M NPV (+0.4%)"
    },
    {
      "driver": "Discount Rate (WACC)",
      "riskSharePct": 1,
      "breakevenStatement": "Discount Rate (WACC) alone cannot clear the hurdle within its modeled range.",
      "unitSensitivity": "+100 bps -> -$677M NPV (-4.5%)"
    }
  ],
  "tailRiskComparison": {
    "downsideCasePct": -137.1,
    "correlatedStudentTCvar5Pct": -137.1,
    "independentNormalDownsidePct": -150.48,
    "naiveIndependentNormalCvar5Pct": -150.48,
    "extraDownsideWhenRisksCombinePp": -13.38,
    "additionalTailDownsidePp": -13.38,
    "explanation": "Because bad outcomes tend to happen together, the downside case is -13.4 percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model)."
  },
  "flaggedDiligenceTickets": [
    {
      "issueKey": "CD-119",
      "summary": "Clear CFIUS national security review and United Steelworkers labor agreement",
      "driver": "CFIUS & Union Commitment Scope",
      "jiraStatus": "Flagged",
      "jiraAssignee": "Unassigned",
      "hurdleDiligenceState": "flagged",
      "isCritical": true,
      "effect": "Widens CFIUS & Union Commitment Scope uncertainty range by 2x and blocks approval"
    }
  ],
  "citationNote": "Computed from saved check #1 (Snapshot #1). Final risk sign-off stays with human reviewers."
}
```

## Q16: Check the approval gate for ADNOC (XRG) / Covestro (ADNOC-COV).
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"ADNOC-COV"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-adnoc-cov",
  "code": "ADNOC-COV",
  "title": "ADNOC (XRG) / Covestro (EUR)",
  "icIssueKey": "CD-120",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 1 failing check(s) and 1 warning(s).",
  "metrics": {
    "pHurdleMetPct": 65,
    "downsideCasePct": -68.26,
    "cvar5UpsidePct": -68.26,
    "p50TargetPrice": 17247.37,
    "p50UpsidePct": 15.75,
    "openBlockerCount": 0,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "warn",
      "actualText": "65%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Inside At risk band (60% to 75%). Review required before approval."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-68.3%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-68.3%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "f6916a29ed71e7e6"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q17: Draft an IC summary for ADNOC / Covestro (EUR-denominated deal).
- **Tool invoked:** `draft_ic_summary`
- **Arguments:** `{"thesisId":"ADNOC-COV"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "f6916a29ed71",
  "dealCode": "ADNOC-COV",
  "gateStatus": "BLOCKED",
  "markdownSummary": "## Investment Committee Summary: ADNOC (XRG) / Covestro (EUR) (ADNOC-COV)\n- **Approval Gate Status:** Blocked (Snapshot #1, verified `f6916a29ed71`)\n- **Verdict:** Approval blocked: downside case averages -68.3% (limit is -25%).\n- **Deal Value vs Price Paid (€14.9B):** Median €17.2B (+15.8% NPV/Price), P10 to P90 range €9.8B to €27.8B.\n- **Downside case (average of worst 5% of scenarios):** -68.3% (committee limit: -25%).\n- **What Has to Be True:**\n  - Needs Mid-Cycle Chemicals EBITDA Margin above 18.6% to clear (today 13.5%).\n  - 5Y Specialty Polymers Revenue CAGR alone cannot clear the hurdle within its modeled range.\n  - Discount Rate (WACC) alone cannot clear the hurdle within its modeled range.\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
}
```

## Q18: Check Renesas / Altium (RNECY-ALU) deal state.
- **Tool invoked:** `get_thesis_state`
- **Arguments:** `{"thesisId":"RNECY-ALU"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesis": {
    "id": "deal-rnecy-alu",
    "code": "RNECY-ALU",
    "title": "Renesas / Altium (Cross-Border AUD/USD)",
    "sector": "Software (System & Application)",
    "template": "ma_acquirer",
    "projectKey": "CD",
    "icIssueKey": "CD-122",
    "confluencePageId": null,
    "currentPrice": 44.5,
    "currencyPair": "AUD/USD",
    "updatedAt": "2026-12-13T14:00:00.000Z"
  },
  "verdict": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 6,
    "probabilityEstimate": {
      "exactPct": 6.1,
      "rounded5Pct": 5,
      "bandLowPct": 0,
      "bandHighPct": 10,
      "standardErrorPct": 0.34,
      "displayText": "~5% (0% to 10%, model estimate)"
    },
    "acquirerMetrics": {
      "totalPricePaidM": 5815,
      "equityPurchasePriceM": 5915,
      "netDebtAssumedM": -200,
      "transactionFeesM": 100,
      "standaloneValueM": 2585.35,
      "pvSynergiesM": 711.53,
      "npvToAcquirerM": -2518.12,
      "npvPctOfPrice": -43.3,
      "pNpvPositive": 0.0608,
      "pIrrBeatsHurdle": 0.0608,
      "baseDealIrr": 0.0008,
      "p50DealIrr": -0.0036,
      "wacc": 0.0928,
      "hurdleRate": 0.0928,
      "year3Roic": 0.0272,
      "year3RoicSpreadVsWacc": -0.0656,
      "premiumPaidM": 3229.65,
      "synergiesNeededM": 3229.65,
      "synergyCoverageRatio": 0.2203,
      "synergyCoverageSentence": "Paying $3.2B over standalone value; modeled synergies cover 22% ($712M vs $3.2B needed).",
      "cvar5NpvM": -4255.28,
      "epsAccretionY1Pct": null,
      "epsAccretionY2Pct": null,
      "isPublicTarget": true,
      "currencySymbol": "$"
    },
    "uncorrelatedSensitivity": {
      "pHurdleMet": 0.0428,
      "pNpvPositive": 0.0428,
      "cvar5UpsidePct": -70.31,
      "rounded5Pct": 5,
      "summarySentence": "With correlations off: ~5% chance of clearing, -70.3% downside case."
    },
    "downsideCasePct": -73.18,
    "cvar5UpsidePct": -73.18,
    "baseTargetPrice": 3296.88,
    "baseUpsidePct": -43.3,
    "p10Price": 2186.26,
    "p50Price": 3307.65,
    "p90Price": 5107.37,
    "p10UpsidePct": -62.4,
    "p50UpsidePct": -43.12,
    "p90UpsidePct": -12.17,
    "openBlockerCount": 0,
    "staleNodeCount": 0,
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "matrixRepaired": false,
    "durationMs": 29.46
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "assumptions": [
    {
      "key": "rev_cagr",
      "label": "7Y PCB & Cloud EDA Revenue CAGR",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.18,
      "baseFormatted": "18.0%",
      "downsideValue": 0.1,
      "upsideValue": 0.26,
      "effectiveStdDev": 0.06075,
      "uncertaintyRangeMultiplier": 1.25,
      "varianceMultiplier": 1.25,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": [
        {
          "issueKey": "CD-123",
          "summary": "Verify FIRB / CFIUS clearance and Altium 365 cloud enterprise renewal rates",
          "jiraStatus": "To Do",
          "statusName": "To Do",
          "jiraAssignee": "Unassigned",
          "hurdleDiligenceState": "in_progress",
          "diligenceState": "in_progress",
          "isCritical": false,
          "uncertaintyRangeMultiplier": 1.25,
          "varianceMultiplier": 1.25
        }
      ]
    },
    {
      "key": "ebitda_margin",
      "label": "EDA Software EBITDA Margin",
      "kind": "operating",
      "unit": "percent",
      "baseValue": 0.365,
      "baseFormatted": "36.5%",
      "downsideValue": 0.3,
      "upsideValue": 0.43,
      "effectiveStdDev": 0.0395,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "wacc",
      "label": "Discount Rate (WACC)",
      "kind": "macro",
      "unit": "percent",
      "baseValue": 0.0928,
      "baseFormatted": "9.3%",
      "downsideValue": 0.11,
      "upsideValue": 0.078,
      "effectiveStdDev": 0.0097,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "fx_rate",
      "label": "AUD/USD Exchange Rate",
      "kind": "macro",
      "unit": "fx_rate",
      "baseValue": 0.65,
      "baseFormatted": "0.65",
      "downsideValue": 0.58,
      "upsideValue": 0.72,
      "effectiveStdDev": 0.0426,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "synergy_realization",
      "label": "Embedded Silicon & EDA Cross-Sell",
      "kind": "operating",
      "unit": "ratio",
      "baseValue": 1,
      "baseFormatted": "1.00x",
      "downsideValue": 0.55,
      "upsideValue": 1.3,
      "effectiveStdDev": 0.228,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 30,
      "jiraBindings": []
    },
    {
      "key": "term_growth",
      "label": "Terminal Growth Rate",
      "kind": "valuation",
      "unit": "percent",
      "baseValue": 0.03,
      "baseFormatted": "3.0%",
      "downsideValue": 0.02,
      "upsideValue": 0.035,
      "effectiveStdDev": 0.0046,
      "uncertaintyRangeMultiplier": 1,
      "varianceMultiplier": 1,
      "isStale": false,
      "ttlDays": 90,
      "jiraBindings": []
    }
  ],
  "topVarianceDrivers": [
    {
      "nodeKey": "rev_cagr",
      "label": "7Y PCB & Cloud EDA Revenue CAGR",
      "varianceSharePct": 51.11,
      "rankCorrelation": 0.7577,
      "downsideImpactPct": -12.39,
      "upsideImpactPct": 16.55,
      "deltaPerUnitText": "+100 bps -> +$140M NPV (+2.4%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "EDA Software EBITDA Margin",
      "varianceSharePct": 23.33,
      "rankCorrelation": 0.512,
      "downsideImpactPct": -6.23,
      "upsideImpactPct": 6.23,
      "deltaPerUnitText": "+100 bps -> +$92M NPV (+1.6%)"
    },
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 19.59,
      "rankCorrelation": -0.4691,
      "downsideImpactPct": 11.31,
      "upsideImpactPct": -8.29,
      "deltaPerUnitText": "+100 bps -> -$495M NPV (-8.5%)"
    },
    {
      "nodeKey": "synergy_realization",
      "label": "Embedded Silicon & EDA Cross-Sell",
      "varianceSharePct": 2.22,
      "rankCorrelation": 0.158,
      "downsideImpactPct": -3.01,
      "upsideImpactPct": 3.01,
      "deltaPerUnitText": "+10 pp -> +$77M NPV (+1.3%)"
    },
    {
      "nodeKey": "fx_rate",
      "label": "AUD/USD Exchange Rate",
      "varianceSharePct": 2.04,
      "rankCorrelation": 0.1515,
      "downsideImpactPct": -1.3,
      "upsideImpactPct": 1.3,
      "deltaPerUnitText": "+0.10 FX -> +$178M NPV (+3.1%)"
    }
  ],
  "whatHasToBeTrue": [
    {
      "driver": "7Y PCB & Cloud EDA Revenue CAGR",
      "key": "rev_cagr",
      "today": 0.18,
      "threshold": null,
      "statement": "7Y PCB & Cloud EDA Revenue CAGR alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "EDA Software EBITDA Margin",
      "key": "ebitda_margin",
      "today": 0.365,
      "threshold": null,
      "statement": "EDA Software EBITDA Margin alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0928,
      "threshold": null,
      "statement": "Discount Rate (WACC) alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Embedded Silicon & EDA Cross-Sell",
      "key": "synergy_realization",
      "today": 1,
      "threshold": null,
      "statement": "Embedded Silicon & EDA Cross-Sell alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "AUD/USD Exchange Rate",
      "key": "fx_rate",
      "today": 0.65,
      "threshold": null,
      "statement": "AUD/USD Exchange Rate alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.03,
      "threshold": null,
      "statement": "Terminal Growth Rate alone cannot clear the hurdle within its modeled range."
    }
  ],
  "correlations": [
    {
      "fromKey": "rev_cagr",
      "toKey": "ebitda_margin",
      "rho": 0.35,
      "rationale": "Recurring SaaS PCB seats expand margin as cloud adoption grows."
    },
    {
      "fromKey": "wacc",
      "toKey": "fx_rate",
      "rho": -0.25,
      "rationale": "Higher US rates strengthen USD against AUD."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "d51066c6dc9ce1f8"
  },
  "availableShockKeys": [
    "rev_cagr",
    "ebitda_margin",
    "wacc",
    "fx_rate",
    "synergy_realization",
    "term_growth"
  ],
  "humanReviewNote": "Quantitative diagnostics for human reviewers; all capital approval decisions remain with the Investment Committee."
}
```

## Q19: Check the approval gate for Amazon / iRobot (AMZN-IRBT).
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"AMZN-IRBT"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-amzn-irbt",
  "code": "AMZN-IRBT",
  "title": "Amazon / iRobot",
  "icIssueKey": "CD-124",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 3 failing check(s) and 0 warning(s).",
  "metrics": {
    "pHurdleMetPct": 20,
    "downsideCasePct": -88.39,
    "cvar5UpsidePct": -88.39,
    "p50TargetPrice": 1181.21,
    "p50UpsidePct": -32.11,
    "openBlockerCount": 1,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "20%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (20% < 60%) for positive NPV (IRR > 8.9% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-88.4%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-88.4%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "fail",
      "actualText": "1 critical flagged",
      "thresholdText": "0 critical flagged",
      "detail": "1 critical Jira diligence issue(s) flagged (CD-125), widening assumption variance and locking approval.",
      "linkedIssueKeys": [
        "CD-125"
      ]
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "1d3dcf8fb8b792bd"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q20: Check Cisco / Splunk (CSCO-SPLK) path to clear.
- **Tool invoked:** `path_to_clear`
- **Arguments:** `{"thesisId":"CSCO-SPLK"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "e8ef35e8b360",
  "dealCode": "CSCO-SPLK",
  "dealTitle": "Cisco / Splunk",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "verdict": "Approval blocked: ~30% chance of positive NPV (committee minimum is 60%); downside case averages -56.6% (limit is -25%).",
  "chanceOfClearingPct": 29,
  "requiredChancePct": 60,
  "targetChancePct": 75,
  "downsideCasePct": -56.63,
  "worst5PctAverage": -56.63,
  "openDiligenceIssues": [],
  "whatHasToBeTrue": [
    {
      "driver": "5Y Security & Observability CAGR",
      "key": "rev_cagr",
      "today": 0.14,
      "todayFormatted": "14.0%",
      "threshold": 0.3154,
      "thresholdFormatted": "31.5%",
      "direction": "above",
      "headroomPct": 125,
      "varianceSharePct": 48,
      "statement": "Needs 5Y Security & Observability CAGR above 31.5% to clear (today 14.0%)."
    },
    {
      "driver": "Steady-State Software EBITDA Margin",
      "key": "ebitda_margin",
      "today": 0.3,
      "todayFormatted": "30.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 27,
      "statement": "Steady-State Software EBITDA Margin alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Discount Rate (WACC)",
      "key": "wacc",
      "today": 0.0954,
      "todayFormatted": "9.5%",
      "threshold": 0.0617,
      "thresholdFormatted": "6.2%",
      "direction": "below",
      "headroomPct": -35,
      "varianceSharePct": 23,
      "statement": "Needs Discount Rate (WACC) below 6.2% to clear (today 9.5%)."
    },
    {
      "driver": "Terminal Growth Rate",
      "key": "term_growth",
      "today": 0.03,
      "todayFormatted": "3.0%",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 2,
      "statement": "Terminal Growth Rate alone cannot clear the hurdle within its modeled range."
    },
    {
      "driver": "Go-to-Market & G&A Synergy Realization",
      "key": "synergy_realization",
      "today": 1,
      "todayFormatted": "1.00x",
      "threshold": null,
      "thresholdFormatted": null,
      "direction": "none",
      "headroomPct": null,
      "varianceSharePct": 1,
      "statement": "Go-to-Market & G&A Synergy Realization alone cannot clear the hurdle within its modeled range."
    }
  ],
  "citationNote": "All thresholds computed from saved check #1 (Snapshot #1)."
}
```

## Q21: Check Mars / Kellanova (MARS-K) gate status and why it is close to clearing.
- **Tool invoked:** `check_ic_gate`
- **Arguments:** `{"thesisId":"MARS-K"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "thesisId": "deal-mars-k",
  "code": "MARS-K",
  "title": "Mars / Kellanova",
  "icIssueKey": "CD-126",
  "gateStatus": "BLOCKED",
  "gateLabel": "Blocked",
  "gateThresholdBand": "Below 60% chance of clearing is Blocked; 60% to 75% is At risk; 75% or above Clears hurdle (assuming downside case is within -25% and no critical diligence issue is flagged).",
  "summary": "Blocked: 2 failing check(s) and 0 warning(s).",
  "metrics": {
    "pHurdleMetPct": 56,
    "downsideCasePct": -36.72,
    "cvar5UpsidePct": -36.72,
    "p50TargetPrice": 37050.53,
    "p50UpsidePct": 2.49,
    "openBlockerCount": 0,
    "staleNodeCount": 0
  },
  "thresholds": {
    "targetUpsidePct": 0,
    "minHurdleProbability": 0.6,
    "driftHurdleProbability": 0.75,
    "maxCvar5LossPct": 25,
    "blockOnCriticalJira": true,
    "requirePositiveNpv": true,
    "diligenceRules": {
      "low": 1.25,
      "medium": 1.5,
      "high": 2,
      "staleWideningEnabled": false,
      "staleWideningFactor": 1.15
    }
  },
  "proofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "56%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (56% < 60%) for positive NPV (IRR > 7.2% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-36.7%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-36.7%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "auditIntegrity": {
    "valid": true,
    "snapshotCount": 1,
    "headHashPrefix": "3117577f7a3619f9"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Q22: Draft an IC summary for Mars / Kellanova.
- **Tool invoked:** `draft_ic_summary`
- **Arguments:** `{"thesisId":"MARS-K"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "3117577f7a36",
  "dealCode": "MARS-K",
  "gateStatus": "BLOCKED",
  "markdownSummary": "## Investment Committee Summary: Mars / Kellanova (MARS-K)\n- **Approval Gate Status:** Blocked (Snapshot #1, verified `3117577f7a36`)\n- **Verdict:** Approval blocked: ~55% chance of positive NPV (committee minimum is 60%); downside case averages -36.7% (limit is -25%).\n- **Deal Value vs Price Paid ($36.1B):** Median $37.1B (+2.5% NPV/Price), P10 to P90 range $28.5B to $48.6B.\n- **Downside case (average of worst 5% of scenarios):** -36.7% (committee limit: -25%).\n- **What Has to Be True:**\n  - Needs Discount Rate (WACC) below 6.3% to clear (today 7.2%).\n  - Needs Snacking Adjusted EBITDA Margin above 19.8% to clear (today 17.5%).\n  - Needs 5Y Global Snacking Revenue CAGR above 9.4% to clear (today 4.5%).\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
}
```

## Q23: What is the status of Apple / Netflix (unknown deal test)?
- **Tool invoked:** `get_thesis_state`
- **Arguments:** `{"thesisId":"APPLE-NFLX"}`

```json
{
  "ok": false,
  "code": "NOT_FOUND",
  "message": "No active deal matched \"APPLE-NFLX\". Active deals in Hurdle: ADNOC (XRG) / Covestro (EUR) (ADNOC-COV), Adobe / Figma (ADBE-FIGMA), Amazon / iRobot (AMZN-IRBT), Broadcom / VMware (AVGO-VMW), Cisco / Splunk (CSCO-SPLK), Mars / Kellanova (MARS-K), Microsoft / Activision Blizzard (MSFT-ATVI), Nippon Steel / U.S. Steel (Cross-Border JPY/USD) (NSC-USS), Novo Holdings / Catalent (Cross-Border FX) (NOVO-CTLT), Pfizer / Seagen (PFE-SGEN), Renesas / Altium (Cross-Border AUD/USD) (RNECY-ALU), Teladoc / Livongo (TDOC-LVGO).",
  "requestedDeal": "APPLE-NFLX",
  "activeDeals": [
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
      "id": "deal-avgo-vmw",
      "code": "AVGO-VMW",
      "title": "Broadcom / VMware",
      "gateLabel": "Clears hurdle"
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
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-msft-atvi",
      "code": "MSFT-ATVI",
      "title": "Microsoft / Activision Blizzard",
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-nsc-uss",
      "code": "NSC-USS",
      "title": "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-novo-ctlt",
      "code": "NOVO-CTLT",
      "title": "Novo Holdings / Catalent (Cross-Border FX)",
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-pfe-sgen",
      "code": "PFE-SGEN",
      "title": "Pfizer / Seagen",
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-rnecy-alu",
      "code": "RNECY-ALU",
      "title": "Renesas / Altium (Cross-Border AUD/USD)",
      "gateLabel": "Blocked"
    },
    {
      "id": "deal-tdoc-lvgo",
      "code": "TDOC-LVGO",
      "title": "Teladoc / Livongo",
      "gateLabel": "Blocked"
    }
  ]
}
```

## Q24: Save a +50 bps WACC stress scenario on Mars / Kellanova.
- **Tool invoked:** `commit_macro_shock`
- **Arguments:** `{"thesisId":"MARS-K","nodeKey":"wacc","delta":50,"mode":"bps"}`

```json
{
  "ok": true,
  "snapshotNumber": 2,
  "thesisId": "deal-mars-k",
  "code": "MARS-K",
  "persisted": true,
  "auditHashPrefix": "2eed4a8a1e8934b5",
  "appliedShock": {
    "nodeKey": "wacc",
    "label": "Discount Rate (WACC)",
    "unit": "percent",
    "mode": "absolute",
    "delta": 0.005,
    "baseValue": 0.0718,
    "baseFormatted": "7.2%",
    "shockedValue": 0.07680000000000001,
    "shockedFormatted": "7.7%"
  },
  "before": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 56,
    "downsideCasePct": -36.72,
    "cvar5UpsidePct": -36.72,
    "p50Price": 37050.53,
    "p50UpsidePct": 2.49
  },
  "after": {
    "gateStatus": "BLOCKED",
    "gateLabel": "Blocked",
    "pHurdleMetPct": 34,
    "downsideCasePct": -41.85,
    "cvar5UpsidePct": -41.85,
    "p50Price": 33514.71,
    "p50UpsidePct": -7.29,
    "p10Price": 26010.25,
    "p90Price": 43396.47
  },
  "deltaImpact": {
    "gateTransition": "Blocked (unchanged)",
    "pHurdleMetPctChange": -22,
    "cvar5UpsidePctChange": -5.13,
    "p50PriceChange": -3535.82
  },
  "topVarianceDrivers": [
    {
      "nodeKey": "ebitda_margin",
      "label": "Snacking Adjusted EBITDA Margin",
      "varianceSharePct": 33.71,
      "rankCorrelation": 0.6162,
      "downsideImpactPct": -11.39,
      "upsideImpactPct": 11.39,
      "deltaPerUnitText": "+100 bps -> +$2.26B NPV (+6.3%)"
    },
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 32.46,
      "rankCorrelation": -0.6046,
      "downsideImpactPct": 13.46,
      "upsideImpactPct": -10.46,
      "deltaPerUnitText": "+100 bps -> -$5.35B NPV (-14.8%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Global Snacking Revenue CAGR",
      "varianceSharePct": 26.81,
      "rankCorrelation": 0.5495,
      "downsideImpactPct": -5.91,
      "upsideImpactPct": 6.3,
      "deltaPerUnitText": "+100 bps -> +$1.23B NPV (+3.4%)"
    },
    {
      "nodeKey": "term_growth",
      "label": "Terminal Growth Rate",
      "varianceSharePct": 5.93,
      "rankCorrelation": 0.2585,
      "downsideImpactPct": -5.2,
      "upsideImpactPct": 6.14,
      "deltaPerUnitText": "+100 bps -> +$5.87B NPV (+16.2%)"
    }
  ],
  "gateProofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "34%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (34% < 60%) for positive NPV (IRR > 7.7% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-41.9%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-41.9%) breaches committee loss limit (-25.0%)."
    },
    {
      "id": "rule_critical_jira",
      "label": "Critical Jira Diligence Gate",
      "status": "pass",
      "actualText": "0 blockers",
      "thresholdText": "0 critical flagged",
      "detail": "Zero flagged Jira due-diligence blockers linked to model assumptions."
    },
    {
      "id": "rule_freshness",
      "label": "Evidence freshness",
      "status": "pass",
      "actualText": "All current",
      "thresholdText": "0 stale, 0 overdue",
      "detail": "All assumptions verified within their review window and all Jira diligence checks on schedule."
    }
  ],
  "simulationMeta": {
    "trials": 5000,
    "degreesOfFreedom": 5,
    "seed": 20261222,
    "durationMs": 83.2
  }
}
```

## Q25: Create a critical Jira diligence ticket on Broadcom / VMware for VCF customer retention.
- **Tool invoked:** `create_diligence_task`
- **Arguments:** `{"thesisId":"AVGO-VMW","nodeKey":"rev_cagr","summary":"Verify top-20 VMware VCF enterprise contract renewals","isCritical":"true"}`

```json
{
  "ok": true,
  "snapshotNumber": 2,
  "thesisId": "deal-avgo-vmw",
  "code": "AVGO-VMW",
  "issueKey": "CD-128",
  "summary": "Verify top-20 VMware VCF enterprise contract renewals",
  "boundNodeKey": "rev_cagr",
  "boundNodeLabel": "5Y Revenue Growth (CAGR)",
  "isCritical": true,
  "initialVarianceMultiplier": 1.25,
  "gateTransition": "Clears hurdle -> At risk",
  "metrics": {
    "pHurdleMetPct": 90,
    "downsideCasePct": -22.13,
    "cvar5UpsidePct": -22.13,
    "cvar5ChangePct": -1.63,
    "openBlockerCount": 0
  },
  "auditHashPrefix": "5e322ecb95db50f6",
  "message": "Created Jira diligence task CD-128 bound to 5Y Revenue Growth (CAGR) (rev_cagr)."
}
```
