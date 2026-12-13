# Part C Read-Only Audit Report: Hurdle (Backend, Rovo, Manifest, Storage, Tests)

## 1. Bugs, Race Conditions, KVS Limits, Forge Timeouts, Error Swallowing

### Confirmed Functional Bugs
- **Unassigned Jira tickets always saved as "Assigned"**: `C:\Users\josue\codegeist\hurdle\src\backend\jira.ts:124` sets `assigneeName = fields.assignee?.displayName?.trim() || 'Unassigned'`, so `classified.assigneeName` is always truthy. Then `jira.ts:177` runs `const privacySafeAssignee = classified.assigneeName ? 'Assigned' : 'Unassigned'`, turning every unassigned ticket into `'Assigned'` in KVS.
- **Workflow validator heartbeat write error turns BLOCKED into ALLOWED**: `C:\Users\josue\codegeist\hurdle\src\backend\validator.ts:122-151` calls `await orchestrator.store.recordValidatorHeartbeat(...)` inside the `try` block right before returning `{ result: false }`. If KVS throttles or errors on that non-critical heartbeat write, `catch` (lines 144-150) fails open and returns `{ result: true }`, approving a blocked deal.
- **Missing Confluence delete scope breaks demo reset on real Forge**: `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts:516-519` calls `DELETE /wiki/api/v2/pages/${pageId}`, which requires OAuth scope `delete:page:confluence`. `C:\Users\josue\codegeist\hurdle\manifest.yml:298-308` only declares `read:page:confluence` and `write:page:confluence`. On real Forge, every Confluence delete returns 403 and silently fails (`confluence.ts:520-523`).
- **`updateNodeAssumption` and `syncFromConfluenceMemo` silently wipe active committed shocks**: `C:\Users\josue\codegeist\hurdle\src\backend\orchestrator.ts:803` and `1277` pass `shocks: []`, while `createAndBindDiligenceTask` (`959`), `refreshJiraBindings` (`1084`), and `handleJiraIssueUpdatedEvent` (`1702`) preserve `latestPrev.appliedShocks`. Verifying a single driver erases committed stress scenarios without notice.
- **Wrong `snapshotNumber` in `runMacroShock` after audit rollover**: `C:\Users\josue\codegeist\hurdle\src\rovo\actions.ts:577-578` computes `persist ? bundle.auditTrail.length + 1 : ...` instead of reading `committed.auditTrail[committed.auditTrail.length - 1]?.sequence`. Once the audit array hits `MAX_AUDIT_SNAPSHOTS = 120` (`storage.ts:17, 220-224`), `snapshotNumber` freezes at `121` forever.
- **Auto-revert status matcher misfires on negative status names**: `C:\Users\josue\codegeist\hurdle\src\backend\orchestrator.ts:106-114` (`isDoneOrApprovalStatus`) checks `s.includes('approved') || s.includes('approve')`. Statuses like `"Disapproved"` or `"Not Approved"` trigger the auto-revert guard as if the deal was approved. Also `orchestrator.ts:1495` passes `undefined` for `fromStatus` category, so moving from a custom Done-category status (e.g. `"Shipped"`) to `"Done"` falsely triggers auto-revert.
- **Percentage and unit parsing bugs in spreadsheet and Confluence parsers**:
  - `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts:128`: `unit === 'percent' && Math.abs(num) > 1.5` turns a plain `1.2` (1.2% terminal growth without `%`) into `1.2` (120%). Same in `spreadsheetImport.ts:295, 349` where `1.0` (1.0% risk premium without `%`) becomes `1.0` (100%).
  - `C:\Users\josue\codegeist\hurdle\src\backend\spreadsheetImport.ts:318, 337-338, 355`: US 3-decimal billions like `"1.250B"` match the EU thousands regex `/^\d{1,3}(\.\d{3})+$/`, strip the dot to `1250`, then multiply by `1000` -> `$1.25T`. Also a cell `"$6,500M"` in a row labeled `"Offer Equity Value ($B)"` still triggers `labelSaysBillions` (`318`), turning `$6,500M` into `$6,500,000M`.
  - `C:\Users\josue\codegeist\hurdle\src\backend\spreadsheetImport.ts:367-370`: CSV delimiter detection only inspects line 0. A title line like `"Confidential Project Nova"` has zero `;` or `,`, defaulting EU `;` CSVs to `,`.
  - `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts:209-219`: When a `Key` column exists, `toSnakeKey(rawKey)` is used directly without falling back to `alias?.key` even when `alias` matched on lines 204-207.
  - `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts:63, 156`: `decodeHtmlEntities` ignores hex entities (`&#x2013;`); table regex `/<table[\s\S]*?<\/table>/gi` breaks on nested tables.
- **`draftIcSummary` and `buildConfluenceMemoXhtml` hardcode `$` and per-share price for private deals**: `C:\Users\josue\codegeist\hurdle\src\rovo\actions.ts:878` outputs `Offer $${currentPrice.toFixed(2)}` which prints `Offer $0.00` for imported private deals (`spreadsheetImport.ts:1082`) and ignores `€`/`£`. `confluence.ts:354` does the same, and `confluence.ts:352` prints `"Drift"` in Confluence memos despite prompt rules banning `"Drift"`.
- **Re-seeding leaks Atlassian artifacts**: `C:\Users\josue\codegeist\hurdle\src\backend\demoSeed.ts:89-95` wipes old demo deals from KVS and overwrites `demoRegistry` (`330-341`) without deleting prior Jira issues or Confluence pages, orphaning them permanently. Also `demoSeed.ts:281-285` uses `HHMM` minute suffix, causing Confluence 400 duplicate title errors if re-seeded within the same minute.
- **KVS orphan keys on delete and mapping collisions**: `C:\Users\josue\codegeist\hurdle\src\backend\storage.ts:356-388` (`deleteThesis`) never deletes `thesis:<id>:importMap` (`storage.ts:104`) or `guard:revert:<KEY>` (`storage.ts:108`). Also `map:issue:<KEY>` (`storage.ts:278-280`) only maps one thesis per Jira issue; binding the same ticket to two deals breaks triggers/validator for the first deal.
- **Inconsistent JQL entity property precision**: `C:\Users\josue\codegeist\hurdle\src\backend\resolvers.ts:593` writes integer `Math.round(pHurdleMet * 100)` for `chanceOfClearing`, whereas `orchestrator.ts:1785` and `demoSeed.ts:243` write 1-decimal `Math.round(pHurdleMet * 1000) / 10`.
- **Deal ID collisions & unguarded `undefined` crash on import**: `C:\Users\josue\codegeist\hurdle\src\backend\spreadsheetImport.ts:910, 914, 934` calls `input.dealCode.toLowerCase()` with no guard (throws `TypeError` if omitted) and uses `Date.now().toString(36).slice(-4)` (ignores `nowIso`, wraps every ~28 min).

### Race Conditions & State Corruption
- **Permanent SHA-256 audit chain corruption under concurrent writes**: `C:\Users\josue\codegeist\hurdle\src\backend\storage.ts:212-234` (`appendAuditSnapshot`) and `orchestrator.ts:1459-1728` do un-synchronized read-modify-write across KVS. If two Jira events fire concurrently for two diligence tickets on the same deal, both read snapshot `#N`, compute `#N+1` with identical `prevHash`, overwrite each other's `graph`, and append two `#N+1` entries to `thesis:<id>:audit`. `verifyAuditChain` (`audit.ts:247-265`) then fails permanently on that deal.
- **Non-atomic 4-key `saveBundle` writes**: `C:\Users\josue\codegeist\hurdle\src\backend\storage.ts:256-276` writes `meta`, `graph`, `latest`, and `audit` sequentially. A failure mid-sequence leaves mismatched state (e.g. `meta.activeOverride` saved without its matching audit snapshot).
- **Stale `meta` overwrite after Confluence HTTP call**: `C:\Users\josue\codegeist\hurdle\src\backend\orchestrator.ts:418-434, 509-526, 565-581` saves bundle, waits on Confluence HTTP requests in `tryUpsertDecisionRecordPage`, then calls `store.saveMeta({ ...nextMeta, decisionRecordPageId })` using the pre-request `nextMeta`, silently clobbering any concurrent change to `meta` (overrides, milestones, auto-revert toggle).
- **Lost updates on `index:theses` and `validatorHeartbeat`**: `storage.ts:143-146` and `344-354` use non-atomic read-modify-write.

### KVS Size Limit & Forge Timeout / Memory Risks
- **25-second synchronous Forge resolver timeout bomb in `seedDemoWorkspace` and `resetDemoWorkspace`**:
  - `C:\Users\josue\codegeist\hurdle\src\backend\demoSeed.ts:111-328` runs inside a synchronous resolver (`resolvers.ts:347-367`, 25s hard limit). It executes ~25+ sequential Jira/Confluence HTTP calls (11 `POST /issue`, multiple GET+POST transitions, 4 property PUTs, Confluence spaces + page POST), ~30 sequential KVS writes, and 4 full 5,000-trial Monte Carlo + breakeven runs in a single serial loop. Under normal Jira Cloud latency (500-900ms/create), this can easily breach 25s and leave half-seeded orphaned Jira issues.
  - `demoSeed.ts:414-434` (`resetDemoWorkspace`) deletes 11+ Jira issues and Confluence pages strictly sequentially inside a 25s sync resolver.
- **256 MB OOM crash risk on `.xlsx` parsing**: `C:\Users\josue\codegeist\hurdle\manifest.yml:312` sets `memoryMB: 256`. `jira.ts:748, 801-806` allows up to 10 MB attachments and buffers the entire file BEFORE checking size (`await res.arrayBuffer()`), then `spreadsheetImport.ts:551` loads the full XML DOM into ExcelJS with no decompressed size or zip-bomb guard. A 5-10 MB workbook (or tiny zip bomb) can OOM-crash the Lambda.
- **Audit KVS partition can breach 220 KiB permanently**: `C:\Users\josue\codegeist\hurdle\src\backend\storage.ts:16-17, 220-232` trims `thesis:<id>:audit` by count (`MAX_AUDIT_SNAPSHOTS = 120`), never by byte size. With long override reasons/summaries or many drivers/bindings (>1.9 KiB per snapshot), `assertSafeValueSize` throws >220 KiB and permanently bricks all writes to that deal. Same unbounded growth risk on `meta.postCloseMilestones` (`orchestrator.ts:1906`) and `index:theses` (`storage.ts:130`).
- **Bootstrap KVS fan-out**: `resolvers.ts:138-149` calls `listThesisSummaries` (`4 * N` KVS reads at `orchestrator.ts:248-258`) and then `resolveThesisId` which loops sequentially doing `getMeta` again (`orchestrator.ts:332-340`).

### Error Swallowing
- `orchestrator.ts:1038-1040`: `refreshJiraBindings` swallows all `getJiraIssue` errors (401/403/429) and reports `changed: false` as if Jira synced cleanly.
- `orchestrator.ts:1642-1646`: `handleJiraIssueUpdatedEvent` falls back to `event.issue` when `getJiraIssue` fails; Jira Forge event payloads often omit custom fields (such as native Flagged `customfield_*`), risking silent un-flagging of a blocker.
- `orchestrator.ts:1954-1956, 2030-2032`: `syncPostCloseMilestones` and `tryUpsertDecisionRecordPage` silently swallow all errors with zero logging (including Confluence 400 duplicate page title errors).
- `resolvers.ts:139, 552-554`: `getSiteBootstrap` swallows `discoverJiraProjects` errors; `commitImportedDeal` swallows Jira IC ticket creation failures so deals save silently without a gate ticket.
- `jira.ts:508-510, 546-548, 734-736` and `confluence.ts:521-523, 580-582`: silent failure booleans with no logging or retry on 429 rate limits.

---

## 2. Security, Authorization, Input Validation, Injection, and Zero-PII Audit

### CRITICAL: Complete `api.asApp()` Authorization Bypass (Confused Deputy)
- `C:\Users\josue\codegeist\hurdle\src\backend\jira.ts:17-22`: `createDefaultProductClient()` exclusively uses `api.asApp().requestJira` and `api.asApp().requestConfluence`. `api.asUser()` is never called anywhere in the codebase.
- **Cross-project data exfiltration by low-privilege users**:
  - `resolvers.ts:440-453` (`listJiraAttachments`) and `455-479` (`inspectSpreadsheetAttachment`) accept any `issueKey` or `attachmentId` and fetch it with `asApp()`. Any Jira user on the site can read confidential M&A Excel models attached to restricted projects they cannot view in Jira.
  - `resolvers.ts:481-496` (`inspectConfluencePageImport`) and `306-315` (`syncFromConfluence`) accept any Confluence `pageId` and read restricted Confluence pages via `asApp()`.
  - `resolvers.ts:138-140` (`getSiteBootstrap`) exposes all app-visible Jira projects and Confluence spaces to every caller.
  - `rovo/actions.ts:294-897` runs all 8 Rovo/MCP tools via `asApp()`, letting any user read all deals/blockers (`list_theses`, `get_thesis_state`), commit shocks (`run_macro_shock` with `persist: true`), or create Jira issues in restricted projects (`create_diligence_task`).
- **Unauthenticated / unprivileged gate bypass & destructive mutations**:
  - Zero role, group, or Jira permission checks exist in `resolvers.ts` or `orchestrator.ts`.
  - Any user on the site can call `recordCommitteeOverride` (`resolvers.ts:414-424`) to bypass both the Jira Workflow Validator and Auto-Revert Guard.
  - Any user can call `setAutoRevertGuard({ thesisId: 'all', enabled: false })` (`resolvers.ts:624-632`) to disable auto-revert site-wide.
  - Any user can call `resetDemoWorkspace` (`resolvers.ts:370-381`) to delete Jira issues and Confluence pages via `asApp()`, or mutate any deal's assumptions/shocks/milestones.

### Input Validation & DoS Gaps
- `resolvers.ts:198-250`: `runShockPreview` and `commitShock` pass user-supplied `trials` and `degreesOfFreedom` directly to `runSimulation` with no bounds clamping (`trials: 10000000` causes CPU/OOM DoS).
- `resolvers.ts:519-622`: `commitImportedDeal` performs zero runtime schema/bounds validation on `payload` (missing required strings crash; negative/NaN financials enter the model).
- `resolvers.ts:414-424` / `orchestrator.ts:443`: `recordCommitteeOverride` throws `TypeError` if `reason` is missing/non-string and has no max length cap (large string can blow KVS size limit).
- `resolvers.ts:290-303`: `createAndBindDiligenceTask` does not validate non-empty or <=255 char `summary`.
- `jira.ts:788-808`: `downloadJiraAttachmentBuffer` loads full body into RAM via `arrayBuffer()` before checking the 10 MB limit, allowing huge attachments to OOM the 256 MB runtime.

### Zero-PII Claim Verification (Violations Found)
- Claimed in `audit.ts:16-17` ("stores zero personal data") and `section3-features.test.ts:179`.
- **Violation 1 (`audit.ts:19-39`)**: `sanitizeActorReference` only redacts strings with `@`, `:`, hex/UUID >=16 chars, or length >24. Any human name up to 24 characters (e.g. `"John Smith"`, `"Jane Doe"`, `"josue"`) passes through verbatim on line 38 into Forge KVS (`auditTrail[].actor`, `meta.activeOverride.actor`) and Confluence Decision Record pages (`orchestrator.ts:423, 514, 570`). In Rovo (`rovo/actions.ts:121-122`), `payload.actor` accepts arbitrary strings straight into `sanitizeActorReference`.
- **Violation 2 (Free-text PII persisted in KVS)**: `jiraBindings[].summary` (`jira.ts:188`), `meta.activeOverride.reason` (`orchestrator.ts:479`), `auditTrail[].summary` (`orchestrator.ts:471`), `postCloseMilestones[].notes` (`orchestrator.ts:1898`), and `sourceFilename` (`resolvers.ts:562`) are persisted verbatim in KVS without PII scrubbing.
- **Clean checks**: `confluence.ts` consistently uses `escapeXml()` on all XHTML writes; `@forge/api` `route` templates prevent URL/path injection; no raw JQL string building exists; template `.xlsx` export (`spreadsheetImport.ts:716-897`) only writes static constants (no CSV/Excel formula injection on export).

---

## 3. Dead Code, Duplication, and Fragile Assumptions

### Dead / Unused Code & Mismatches
- `C:\Users\josue\codegeist\hurdle\package.json:18`: `"@forge/events": "^2.0.5"` is in production `dependencies` and never imported anywhere.
- `C:\Users\josue\codegeist\hurdle\src\backend\orchestrator.ts:1988-2001`: `tryUpsertDecisionRecordPage` fetches `getConfluencePage` only to reuse `existing.id`, then `updateConfluencePage` (`confluence.ts:475`) fetches the exact same Confluence page a second time.
- `C:\Users\josue\codegeist\hurdle\src\backend\resolvers.ts:577-607`: Redundantly calls `mapIssueToThesis` and `mapPageToThesis` immediately after `store.saveBundle` -> `store.saveMeta` already wrote them (`storage.ts:147-152`).
- `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts:527`: `buildGateFooterCommentHtml` takes `dealTitle` and never uses it.
- `C:\Users\josue\codegeist\hurdle\src\shared\types.ts:36`: `TriggerSource` contains `'live_fx'`, unused anywhere.
- `C:\Users\josue\codegeist\hurdle\src\rovo\actions.ts:286`: Comment says `"5 shared Rovo Agent & Forge MCP Server action handlers"` when there are 8.
- `C:\Users\josue\codegeist\hurdle\src\backend\resolvers.ts:48` vs `package.json:3`: `APP_VERSION = '3.0.0'` disagrees with `package.json` `"version": "0.1.0"`.

### Duplication
- Gate status label mapping (`CLEARED` -> `Clears hurdle`, `DRIFT` -> `At risk`, `BLOCKED` -> `Blocked`) is duplicated 6 times: `demoSeed.ts:48-52`, `jira.ts:399-403`, `orchestrator.ts:128-132`, `validator.ts:23-27`, `rovo/actions.ts:66-70` (plus inline again at `867-872`), `resolvers.ts:582-587`.
- HTML stripping/entity decoding duplicated in `confluence.ts:55-70` and `spreadsheetImport.ts:1155-1163` (the second copy misses `&quot;`, `&#39;`, `&apos;`, numeric entities).
- Value formatters duplicated across `confluence.ts:286-300`, `orchestrator.ts:159-165`, `rovo/actions.ts:72-80` with inconsistent `ratio` formatting.
- Confluence space selection duplicated in `demoSeed.ts:256-267` and `orchestrator.ts:2007-2017`.

### Fragile Assumptions
- **Hardcoded demo deal in production sorting**: `orchestrator.ts:295-298` always pins `code === 'AVGO-VMW'` to position 0.
- **Hardcoded fallback Jira project keys**: `resolvers.ts:332` falls back to `'KAN'`; `resolvers.ts:527` falls back to `'CD'`.
- **Hardcoded English Jira status strings**: `jira.ts:69-75, 148-153` and `orchestrator.ts:106-114, 1595-1599` rely on English names. Moving an IC ticket to `"In Progress"` (`orchestrator.ts:1598`) unexpectedly tags a formal Committee Review and creates/updates a Confluence Decision Record page.
- **Done + `flagged` label stays blocked forever**: `jira.ts:140-154` checks `FLAGGED_LABELS` before `statusCategoryKey === 'done'`. Closing a ticket without manually removing its `'flagged'` label leaves it permanently `flagged` (2.0x variance + critical gate lock).
- **Unpaginated Atlassian discovery**: `confluence.ts:373` only fetches 25 spaces (`limit=25`); `jira.ts:203` only fetches 50 projects (`maxResults=50`). Enterprise sites miss spaces/projects.
- **Workflow validator ignores `event.transition`**: `validator.ts:38-152` never inspects `event.transition`. If attached to a global transition or non-approval transition, it blocks moving a Blocked deal anywhere (even backward to In Progress or Rejected).
- **No 429 retry/backoff**: `jira.ts` and `confluence.ts` have zero rate-limit retry logic.
- **Formula cells without cached results silently drop**: `spreadsheetImport.ts:258-260` relies solely on `cell.result`, so spreadsheets saved without cached formula values fail to import.
- **Hardcoded 60%/75% band in prompts**: `manifest.yml:90-91` and `skills/hurdle-red-team/SKILL.md:22` hardcode 60%/75% regardless of per-deal `GateThresholds`. Also `SKILL.md:15` (`mode: "bps" or "absolute"`) slightly conflicts with `SKILL.md:24` (`mode: "percentage_points"`).

---

## 4. Manifest Audit (`C:\Users\josue\codegeist\hurdle\manifest.yml`)

- **Missing required scope (`delete:page:confluence`)**: `manifest.yml:299-308` omits `delete:page:confluence`, which Confluence Cloud REST API v2 requires for `DELETE /wiki/api/v2/pages/{id}` (`confluence.ts:517`).
- **Unused over-privileged scope (`read:comment:confluence`)**: `manifest.yml:306` declares `read:comment:confluence`, though Hurdle never reads Confluence comments (only posts footer comments via `write:comment:confluence`).
- **Classic coarse Jira scopes (`read:jira-work`, `write:jira-work`)**: `manifest.yml:301-302` uses classic coarse scopes instead of granular Jira scopes. Combined with 100% `api.asApp()`, Forge security reviewers will flag broad write/delete power over the entire Jira site.
- **Rovo action verb ambiguity**: `run_macro_shock` (`manifest.yml:173-204`) declares `actionVerb: TRIGGER` for both read-only previews (`persist=false`) and KVS/Jira/Confluence mutations (`persist=true`). Splitting preview (`GET`) vs commit (`TRIGGER`) is cleaner and safer for Rovo confirmation flows.
- **Rovo metadata & schemas**: `app.rovo` (`manifest.yml:314-320`: tag `hurdle` 6 chars <= 8, description 87 chars <= 100, keywords 20 chars <= 50), `rovo:mcp` (`name` 18 chars <= 30), and `rovo:skill` (`skills/hurdle-red-team/SKILL.md` exists, `name: hurdle-red-team` 15 chars <= 55) conform to Forge preview schema limits. All 8 action keys match `modules.action`, `rovo:agent`, `rovo:skill`, `rovo:mcp`, `modules.function`, and `src/index.ts` exports.
- **Runs on Atlassian eligibility**: No `permissions.external`, no `remotes`, no Connect modules, uses `storage:app` + `nodejs24.x` (`arm64`), and no external fetch calls in backend code. Qualifies structurally for Runs on Atlassian on the backend/manifest side.
- **Runtime memory sizing**: `memoryMB: 256` (`manifest.yml:312`) is tight for ExcelJS parsing of 10 MB `.xlsx` files.
- **CSP**: No `permissions.content` block is declared (fine if `static/hurdle-ui/dist` avoids inline scripts/styles; verify UI build does not need `styles: ['unsafe-inline']`).

---

## 5. Test Audit

### Critical Untested Behaviors
- **Audit chain edge cases**: No tests for `MAX_AUDIT_SNAPSHOTS = 120` truncation + `anchorPrevHash` verification, sequence gap detection, genesis `prevHash` tampering, or concurrent writes.
- **Workflow validator edge cases**: No tests for stale override invalidation on `validateDealApprovalTransition`, child diligence ticket pass-through (`FIN-2`/`FIN-3`), `DRIFT` (`At risk`) allowance, missing `event.issue.key`, KVS failure fail-open, or heartbeat write failure.
- **4 untested resolvers**: `resolvers.test.ts` claims to exercise "all 23" resolvers (`resolvers.ts` actually defines 24), yet NEVER calls `syncFromConfluence`, `setAutoRevertGuard`, `savePostCloseMilestone`, or `syncPostCloseMilestones`.
- **Zero resolver error-path tests**: `resolvers.test.ts` never tests missing payloads, unknown `thesisId`, 401/403/404/429 calm error wrapping (`resolvers.ts:106-115`), or >10 MB attachment rejection (`jira.ts:802`).
- **Unassigned Jira ticket handling**: No test passes `assignee: null` into `refreshJiraBindings` or `handleJiraIssueUpdatedEvent` (which missed the `jira.ts:177` bug).
- **Decision Record update path**: `section3-features.test.ts:167` claims to test Decision Record update on `clearCommitteeOverride`, yet never calls `clearCommitteeOverride`.
- **Auto-revert gaps**: No tests for `setAutoRevertGuard('all', ...)`, auto-tagging Committee Review on `"In Review"`/`"In Progress"`, `POST /transitions` failure, empty `nonDone` transitions, or `"Disapproved"` status names.
- **Spreadsheet parser gaps**: No tests for Excel formula cells (with or without cached `result`), `richText` cells, corrupt `.xlsx` buffers, >5 sheets warning, vertical table fallback, or invalid inputs to `buildAcquirerDealFromInputs`.
- **Rovo gaps**: No tests for `src/rovo/index.ts` or `src/index.ts`, `mode: "percentage_points"`, `INVALID_DELTA`, `MISSING_SUMMARY`, `draftIcSummary` on private/non-USD deals, or `payload.actor` PII strings.

### Weak / Mock-Heavy Tests That Mask Real Forge Failures
- **`backend.test.ts:283-286` & `resolvers.test.ts:148-150`**: Mocks return `204` on `DELETE /wiki/api/v2/pages/{id}`, completely masking the missing `delete:page:confluence` scope in `manifest.yml`.
- **`section3-features.test.ts:69, 192`**: Mock always supplies a non-empty `assignee.displayName` and test asserts `a === 'Assigned' || a === 'Unassigned'`, hiding the bug where unassigned tickets become `'Assigned'`.
- **`resolvers.test.ts:163-170`**: Invokes internal `(resolver as any).functions` directly and only asserts `res.ok === true` on most resolvers without verifying persisted state, KVS writes, or Forge `Resolver.getDefinitions()` invocation shape.
- **All 6 test files**: Use in-memory `createMemoryKvs()` and synchronous mock clients with zero network latency, zero 429s, zero Forge 25s timeout enforcement, zero 256 MB memory pressure, and zero Jira/Confluence permission enforcement (`asApp()` vs `asUser()`).

---

## 6. Files Read (100% Coverage Confirmation)
1. `C:\Users\josue\codegeist\hurdle\manifest.yml` (lines 1-326)
2. `C:\Users\josue\codegeist\hurdle\package.json` (lines 1-30)
3. `C:\Users\josue\codegeist\hurdle\src\index.ts` (lines 1-47)
4. `C:\Users\josue\codegeist\hurdle\src\shared\types.ts` (lines 1-523)
5. `C:\Users\josue\codegeist\hurdle\src\backend\index.ts` (lines 1-9)
6. `C:\Users\josue\codegeist\hurdle\src\backend\audit.ts` (lines 1-284)
7. `C:\Users\josue\codegeist\hurdle\src\backend\confluence.ts` (lines 1-638)
8. `C:\Users\josue\codegeist\hurdle\src\backend\demoSeed.ts` (lines 1-444)
9. `C:\Users\josue\codegeist\hurdle\src\backend\jira.ts` (lines 1-808)
10. `C:\Users\josue\codegeist\hurdle\src\backend\orchestrator.ts` (lines 1-2064)
11. `C:\Users\josue\codegeist\hurdle\src\backend\resolvers.ts` (lines 1-676)
12. `C:\Users\josue\codegeist\hurdle\src\backend\spreadsheetImport.ts` (lines 1-1221)
13. `C:\Users\josue\codegeist\hurdle\src\backend\storage.ts` (lines 1-389)
14. `C:\Users\josue\codegeist\hurdle\src\backend\validator.ts` (lines 1-152)
15. `C:\Users\josue\codegeist\hurdle\src\rovo\index.ts` (lines 1-65)
16. `C:\Users\josue\codegeist\hurdle\src\rovo\actions.ts` (lines 1-898)
17. `C:\Users\josue\codegeist\hurdle\src\backend\__tests__\auto-revert-guard.test.ts` (lines 1-255)
18. `C:\Users\josue\codegeist\hurdle\src\backend\__tests__\backend.test.ts` (lines 1-716)
19. `C:\Users\josue\codegeist\hurdle\src\backend\__tests__\resolvers.test.ts` (lines 1-323)
20. `C:\Users\josue\codegeist\hurdle\src\backend\__tests__\section3-features.test.ts` (lines 1-200)
21. `C:\Users\josue\codegeist\hurdle\src\backend\__tests__\spreadsheet-import.test.ts` (lines 1-219)
22. `C:\Users\josue\codegeist\hurdle\src\rovo\__tests__\rovo.test.ts` (lines 1-302)
23. `C:\Users\josue\codegeist\hurdle\skills\hurdle-red-team\SKILL.md` (lines 1-27, extra check for manifest `rovo:skill`)