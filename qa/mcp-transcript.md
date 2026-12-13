# Hurdle Forge MCP Server Transcript (v5 / Production v3.0.0)

- **Server:** `Hurdle Risk Engine` (`hurdle-mcp-server`)
- **Endpoint:** `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`
- **Tools verified:** 9 / 9 (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `preview_macro_shock`, `commit_macro_shock`, `create_diligence_task`, `draft_ic_summary`)
- **Portfolio:** 12 international point-in-time acquisitions
- **Recorded:** 2026-12-13 against production v3.0.0

## Tool 1/9: `list_theses` (GET)
- **Request payload:** `{}`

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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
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
      "updatedAt": "2026-12-13T14:05:00.000Z"
    }
  ]
}
```

## Tool 2/9: `get_thesis_state` (GET)
- **Request payload:** `{"thesisId":"AVGO-VMW"}`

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
    "updatedAt": "2026-12-13T14:05:00.000Z"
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
    "durationMs": 130.72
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
    "headHashPrefix": "29dc7da7af6ad8a0"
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

## Tool 3/9: `check_ic_gate` (GET)
- **Request payload:** `{"thesisId":"TDOC-LVGO"}`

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
    "headHashPrefix": "e8ae1e6eae5b4088"
  },
  "humanReviewNote": "Rule checklist provided for human Investment Committee sign-off."
}
```

## Tool 4/9: `path_to_clear` (GET)
- **Request payload:** `{"thesisId":"MSFT-ATVI"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "344ac104636d",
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

## Tool 5/9: `biggest_risk` (GET)
- **Request payload:** `{"thesisId":"NSC-USS"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "729a38cc8ae2",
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

## Tool 6/9: `preview_macro_shock` (GET (read-only))
- **Request payload:** `{"thesisId":"AVGO-VMW","nodeKey":"wacc","delta":150,"mode":"bps"}`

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
    "durationMs": 99.03
  }
}
```

## Tool 7/9: `commit_macro_shock` (TRIGGER (confirmed write))
- **Request payload:** `{"thesisId":"MARS-K","nodeKey":"wacc","delta":25,"mode":"bps"}`

```json
{
  "ok": true,
  "snapshotNumber": 2,
  "thesisId": "deal-mars-k",
  "code": "MARS-K",
  "persisted": true,
  "auditHashPrefix": "2e19c966fba18274",
  "appliedShock": {
    "nodeKey": "wacc",
    "label": "Discount Rate (WACC)",
    "unit": "percent",
    "mode": "absolute",
    "delta": 0.0025,
    "baseValue": 0.0718,
    "baseFormatted": "7.2%",
    "shockedValue": 0.0743,
    "shockedFormatted": "7.4%"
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
    "pHurdleMetPct": 44,
    "downsideCasePct": -39.38,
    "cvar5UpsidePct": -39.38,
    "p50Price": 35214.81,
    "p50UpsidePct": -2.59,
    "p10Price": 27197.54,
    "p90Price": 45876.15
  },
  "deltaImpact": {
    "gateTransition": "Blocked (unchanged)",
    "pHurdleMetPctChange": -12,
    "cvar5UpsidePctChange": -2.66,
    "p50PriceChange": -1835.72
  },
  "topVarianceDrivers": [
    {
      "nodeKey": "wacc",
      "label": "Discount Rate (WACC)",
      "varianceSharePct": 33.97,
      "rankCorrelation": -0.6172,
      "downsideImpactPct": 14.93,
      "upsideImpactPct": -11.45,
      "deltaPerUnitText": "+100 bps -> -$5.84B NPV (-16.2%)"
    },
    {
      "nodeKey": "ebitda_margin",
      "label": "Snacking Adjusted EBITDA Margin",
      "varianceSharePct": 32.32,
      "rankCorrelation": 0.602,
      "downsideImpactPct": -11.98,
      "upsideImpactPct": 11.98,
      "deltaPerUnitText": "+100 bps -> +$2.38B NPV (+6.6%)"
    },
    {
      "nodeKey": "rev_cagr",
      "label": "5Y Global Snacking Revenue CAGR",
      "varianceSharePct": 26.29,
      "rankCorrelation": 0.5429,
      "downsideImpactPct": -6.23,
      "upsideImpactPct": 6.65,
      "deltaPerUnitText": "+100 bps -> +$1.30B NPV (+3.6%)"
    },
    {
      "nodeKey": "term_growth",
      "label": "Terminal Growth Rate",
      "varianceSharePct": 6.4,
      "rankCorrelation": 0.2679,
      "downsideImpactPct": -5.77,
      "upsideImpactPct": 6.88,
      "deltaPerUnitText": "+100 bps -> +$6.62B NPV (+18.3%)"
    }
  ],
  "gateProofs": [
    {
      "id": "rule_hurdle_prob",
      "label": "Chance NPV is positive",
      "status": "fail",
      "actualText": "44%",
      "thresholdText": ">= 75% (Blocked < 60%)",
      "detail": "Below committee minimum (44% < 60%) for positive NPV (IRR > 7.4% hurdle). Deal blocked."
    },
    {
      "id": "rule_cvar5",
      "label": "Downside case (worst 5% average)",
      "status": "fail",
      "actualText": "-39.4%",
      "thresholdText": ">= -25.0%",
      "detail": "Downside case (-39.4%) breaches committee loss limit (-25.0%)."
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
    "durationMs": 76.22
  }
}
```

## Tool 8/9: `create_diligence_task` (CREATE)
- **Request payload:** `{"thesisId":"ADBE-FIGMA","nodeKey":"rev_cagr","summary":"Verify UK CMA Phase 2 remedy timeline","isCritical":"true"}`

```json
{
  "ok": true,
  "snapshotNumber": 2,
  "thesisId": "deal-adbe-figma",
  "code": "ADBE-FIGMA",
  "issueKey": "CD-128",
  "summary": "Verify UK CMA Phase 2 remedy timeline",
  "boundNodeKey": "rev_cagr",
  "boundNodeLabel": "7Y ARR & Revenue Growth (CAGR)",
  "isCritical": true,
  "initialVarianceMultiplier": 1.25,
  "gateTransition": "Blocked (unchanged)",
  "metrics": {
    "pHurdleMetPct": 10,
    "downsideCasePct": -83.89,
    "cvar5UpsidePct": -83.89,
    "cvar5ChangePct": -1.45,
    "openBlockerCount": 1
  },
  "auditHashPrefix": "2b531f7dae0ffb59",
  "message": "Created Jira diligence task CD-128 bound to 7Y ARR & Revenue Growth (CAGR) (rev_cagr)."
}
```

## Tool 9/9: `draft_ic_summary` (GET)
- **Request payload:** `{"thesisId":"AVGO-VMW"}`

```json
{
  "ok": true,
  "snapshotNumber": 1,
  "snapshotHashPrefix": "29dc7da7af6a",
  "dealCode": "AVGO-VMW",
  "gateStatus": "CLEARED",
  "markdownSummary": "## Investment Committee Summary: Broadcom / VMware (AVGO-VMW)\n- **Approval Gate Status:** Clears hurdle (Snapshot #1, verified `29dc7da7af6a`)\n- **Verdict:** Clears hurdle: ~90% chance of positive NPV (15.0% IRR vs 8.1% hurdle), downside case -20.5%, zero open blockers.\n- **Deal Value vs Price Paid ($69.4B):** Median $91.7B (+32.1% NPV/Price), P10 to P90 range $70.1B to $121.5B.\n- **Downside case (average of worst 5% of scenarios):** -20.5% (committee limit: -25%).\n- **What Has to Be True:**\n  - Deal fails if Discount Rate (WACC) rises above 8.5% (43 bps headroom).\n  - Deal fails if 5Y Revenue Growth (CAGR) falls below 4.1% (236 bps headroom).\n  - Deal fails if Standalone EBITDA Margin (GAAP) falls below 25.1% (211 bps headroom).\n- **Since Last Committee Review:** No material change since snapshot #1.\n- **Decision Authority:** Draft summary for human Investment Committee sign-off."
}
```
