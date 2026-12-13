# F-13 Method Sensitivity Report (Textbook Corporate Finance)

Changes applied to `src/engine/valuation.ts` (`ma_acquirer`):
1. Standalone operating FCF and standalone terminal value discount at target `WACC` (not `WACC + hurdleRiskPremium`).
2. Cost synergies do not grow forever in perpetuity (`0%` terminal growth: `lastSteadyCostSynFcf / hurdleRate`).
3. Revenue synergies deduct proportional Capex (`revSyn * capexPct`) and incremental working capital (`deltaRevSyn * nwcPct`), and grow at `termGrowth` in perpetuity.

## Exact Impact on the 4 Baseline Cases (Same Case Inputs, Before F-15 Input Reconciliation)

| Deal | Standalone Value ($M) Before -> After | PV Synergies ($M) Before -> After | Acquirer NPV ($M) Before -> After | Base IRR Before -> After | P(NPV > 0) Before -> After | Downside CVaR 5% Before -> After | Gate Before -> After |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `AVGO-VMW` | `54,465` -> `54,465` | `36,072` -> `28,141` (`-7,931`) | `+21,137` -> `+13,206` | `15.96%` -> `13.67%` | `90.8%` -> `81.8%` | `-19.3%` -> `-26.0%` | `CLEARED` -> `BLOCKED` |
| `PFE-SGEN` | `25,407` -> `27,837` (`+2,431`) | `14,535` -> `11,599` (`-2,936`) | `-3,408` -> `-3,914` | `7.60%` -> `7.04%` | `39.0%` -> `38.2%` | `-56.0%` -> `-58.8%` | `BLOCKED` -> `BLOCKED` |
| `MSFT-ATVI` | `57,671` -> `63,103` (`+5,432`) | `14,367` -> `11,791` (`-2,576`) | `+3,038` -> `+5,894` | `9.97%` -> `10.47%` | `56.0%` -> `61.5%` | `-44.8%` -> `-43.8%` | `BLOCKED` -> `BLOCKED` |
| `NOVO-CTLT` | `12,727` -> `13,957` (`+1,230`) | `6,315` -> `4,321` (`-1,995`) | `+2,343` -> `+1,578` | `11.44%` -> `10.08%` | `67.8%` -> `61.7%` | `-47.8%` -> `-54.6%` | `BLOCKED` -> `BLOCKED` |

Source snapshots: `qa/v5-proof/F-13/before.json`, `qa/v5-proof/F-13/after-f13.json`.
