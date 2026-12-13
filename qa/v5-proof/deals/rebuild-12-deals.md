# Independent 12-Deal Rebuild Verification Report

Every deal below was independently rebuilt from raw case inputs (`qa/v5-proof/deals/rebuild-12-deals.ts`) without calling `src/engine/valuation.ts`, then compared against Hurdle (`runSimulation`, 5,000 correlated Student-t trials, df=5).

| Code | Deal | Region | Announced | Price Paid | Standalone (Engine / Rebuild) | PV Synergies | Acquirer NPV | Parity Diff | Base IRR / WACC | P(NPV>0) | Downside CVaR 5% | Point-in-Time Gate | What Happened Next |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AVGO-VMW | Broadcom / VMware | North America | 2022-05-26 | $69,400M | $59,131M / $59,131M | $32,835M | +$22,566M | 0.0025M | 15% / 8.11% | 92% | -16.53% | **CLEARED** | Closed (value created) |
| PFE-SGEN | Pfizer / Seagen | North America | 2023-03-13 | $43,350M | $20,428M / $20,428M | $7,272M | $-15,650M | 0.0007M | 3.2% / 9.32% | 14% | -76.1% | **BLOCKED** | Closed (early / mixed) |
| MSFT-ATVI | Microsoft / Activision Blizzard | North America | 2022-01-18 | $69,000M | $97,355M / $97,355M | $16,654M | +$45,008M | 0.0033M | 19.7% / 7.31% | 95% | -18.38% | **BLOCKED** | Closed after remedies |
| NOVO-CTLT | Novo Holdings / Catalent (Cross-Border FX) | Europe | 2024-02-05 | $16,700M | $7,695M / $7,695M | $3,600M | $-5,404M | 0.0046M | -0.6% / 7.83% | 16% | -88.69% | **BLOCKED** | Closed (carve-out) |
| ADBE-FIGMA | Adobe / Figma | North America | 2022-09-15 | $19,950M | $7,905M / $7,905M | $2,524M | $-9,522M | 0.0039M | -0.9% / 9.05% | 8% | -82.44% | **BLOCKED** | Terminated (antitrust) |
| TDOC-LVGO | Teladoc / Livongo | North America | 2020-08-05 | $18,258M | $3,084M / $3,084M | $1,372M | $-13,802M | 0.0014M | -12.2% / 7.12% | 2% | -98.2% | **BLOCKED** | Closed ($13.4B write-down) |
| CSCO-SPLK | Cisco / Splunk | North America | 2023-09-21 | $30,118M | $21,218M / $21,218M | $4,638M | $-4,261M | 0.0043M | 6% / 9.54% | 28% | -54.25% | **BLOCKED** | Closed (on schedule) |
| NSC-USS | Nippon Steel / U.S. Steel (Cross-Border JPY/USD) | Asia-Pacific | 2023-12-18 | $15,050M | $3,971M / $3,971M | $2,117M | $-8,962M | 0.0027M | -9.6% / 9.86% | 10% | -137.1% | **BLOCKED** | Blocked then closed (NSA) |
| ADNOC-COV | ADNOC (XRG) / Covestro (EUR) | Middle East & Europe | 2024-10-01 | €14,900M | €14,372M / €14,372M | €2,812M | +€2,284M | 0.0036M | 11.7% / 8.25% | 65% | -68.26% | **BLOCKED** | Closed (EU FSR) |
| RNECY-ALU | Renesas / Altium (Cross-Border AUD/USD) | Asia-Pacific | 2024-02-15 | $5,815M | $2,585M / $2,585M | $712M | $-2,518M | 0.0038M | 0.1% / 9.28% | 4% | -71.46% | **BLOCKED** | Closed (fast, high multiple) |
| AMZN-IRBT | Amazon / iRobot | North America | 2022-08-05 | $1,740M | $748M / $748M | $465M | $-527M | 0.0037M | 0.5% / 8.42% | 20% | -88.39% | **BLOCKED** | Terminated (EU antitrust) |
| MARS-K | Mars / Kellanova | North America | 2024-08-14 | $36,150M | $32,034M / $32,034M | $4,922M | +$806M | 0.0047M | 7.7% / 7.18% | 55% | -36.57% | **BLOCKED** | Closed (unconditional) |

Max absolute parity difference across all 12 deals: **0.0047M** (all <= 0.05M rounding tolerance).