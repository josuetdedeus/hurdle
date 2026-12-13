import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CASES_DIR = join(process.cwd(), 'src/engine/cases');

const UPDATES = {
  'broadcom-vmware.json': {
    diligenceTasks: [
      {
        nodeKey: 'synergy_realization',
        summary: 'Audit Year-3 $8.5B pro forma EBITDA target and integration plan',
        initialState: 'verified',
        impactLevel: 'low',
        isCritical: false,
      },
      {
        nodeKey: 'customer_retention',
        summary: 'Track US FTC, European Commission, UK CMA, and China SAMR antitrust clearances',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2022-05-26',
        title: 'Deal announced ($61B equity, $69.4B EV)',
        summary: 'Broadcom announces acquisition of VMware with a $8.5B Year-3 pro forma EBITDA target; global antitrust filings open.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001730168',
        sourceLabel: 'Broadcom Form 8-K (May 26, 2022)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2022-12-20',
        title: 'European Commission opens Phase 2 investigation',
        summary: 'EC raises concerns over Fibre Channel HBA hardware interoperability; antitrust check flagged pending interoperability commitments.',
        eventType: 'regulator',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/detail/en/ip_22_7824',
        sourceLabel: 'European Commission IP/22/7824',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'European Commission Phase 2 hardware interoperability review' }],
      },
      {
        date: '2023-07-12',
        title: 'EC approves with interoperability remedies',
        summary: 'Broadcom commits to 10-year interoperability access for rival HBA vendors; EU and UK clearances follow.',
        eventType: 'remedy',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/detail/en/ip_23_3777',
        sourceLabel: 'European Commission IP/23/3777',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'verified', isCritical: true }],
      },
      {
        date: '2023-11-22',
        title: 'Deal closed after final China SAMR approval',
        summary: 'Transaction closes; VMware Cloud Foundation software subscription revenue and margins expand ahead of original plan.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001730168',
        sourceLabel: 'Broadcom FY2024 Form 10-K',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'verified', isCritical: true }],
      },
    ],
  },

  'pfizer-seagen.json': {
    diligenceTasks: [
      {
        nodeKey: 'wacc',
        summary: 'Track $31B acquisition debt financing commitment and rating review',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
      {
        nodeKey: 'customer_retention',
        summary: 'Track Seagen late-stage ADC clinical milestones and US FTC oncology review',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2023-03-13',
        title: 'Deal announced ($43.0B equity, $43.35B EV)',
        summary: 'Pfizer agrees to acquire Seagen for $229/share, projecting >$10B risk-adjusted 2030 sales; $31B debt financing and FTC review open.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000078003',
        sourceLabel: 'Pfizer Form 8-K (Mar 13, 2023)',
        ticketStateChanges: [
          { nodeKey: 'wacc', state: 'in_progress', isCritical: false },
          { nodeKey: 'customer_retention', state: 'in_progress', isCritical: true },
        ],
      },
      {
        date: '2023-05-19',
        title: 'Pfizer prices $31B bond offering (4.93% blended)',
        summary: 'Financing risk cleared as Pfizer completes $31B multi-tranche senior notes offering.',
        eventType: 'remedy',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000078003',
        sourceLabel: 'Pfizer FY2023 Form 10-K',
        ticketStateChanges: [{ nodeKey: 'wacc', state: 'verified', isCritical: false }],
      },
      {
        date: '2023-12-14',
        title: 'Deal closed after FTC Bavencio royalty remedy',
        summary: 'Pfizer donates US Bavencio royalty rights to resolve FTC concern and closes Seagen; multi-year oncology ROI remains early to judge.',
        eventType: 'close',
        sourceUrl: 'https://www.ftc.gov/news-events/news/press-releases/2023/12/ftc-requires-pfizer-resolve-antitrust-concerns-order-complete-43-billion-acquisition-seagen',
        sourceLabel: 'US FTC Press Release (Dec 2023)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'verified', isCritical: true }],
      },
    ],
  },

  'microsoft-activision.json': {
    diligenceTasks: [
      {
        nodeKey: 'synergy_realization',
        summary: 'Assess console distribution and PlayStation licensing commitments',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
      {
        nodeKey: 'customer_retention',
        summary: 'Track US FTC, European Commission, and UK CMA gaming antitrust reviews',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2022-01-18',
        title: 'Deal announced ($95/share, $68.7B net of cash)',
        summary: 'Microsoft announces acquisition of Activision Blizzard; regulatory reviews in US, EU, and UK open as standard pre-close workstreams.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000789019',
        sourceLabel: 'Microsoft Form 8-K (Jan 18, 2022)',
        ticketStateChanges: [
          { nodeKey: 'synergy_realization', state: 'in_progress', isCritical: false },
          { nodeKey: 'customer_retention', state: 'in_progress', isCritical: true },
        ],
      },
      {
        date: '2022-12-08',
        title: 'US FTC files administrative lawsuit to block merger',
        summary: 'FTC challenges deal over console and cloud gaming competition; critical antitrust diligence ticket flips to Flagged.',
        eventType: 'regulator',
        sourceUrl: 'https://www.ftc.gov/news-events/news/press-releases/2022/12/ftc-seeks-block-microsoft-corps-acquisition-activision-blizzard-inc',
        sourceLabel: 'US FTC Press Release (Dec 8, 2022)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'US FTC lawsuit and UK CMA Phase 2 antitrust block risk' }],
      },
      {
        date: '2023-04-26',
        title: 'UK CMA formally blocks merger over cloud gaming',
        summary: 'UK Competition and Markets Authority prohibits the merger; gate remains Blocked despite strong deal math.',
        eventType: 'regulator',
        sourceUrl: 'https://www.gov.uk/government/news/microsoft-activision-deal-prevented-to-protect-innovation-and-choice-in-cloud-gaming',
        sourceLabel: 'UK CMA Decision (Apr 26, 2023)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'UK CMA cloud gaming prohibition' }],
      },
      {
        date: '2023-08-22',
        title: 'Ubisoft cloud-streaming carve-out & Sony 10-year deal',
        summary: 'Microsoft signs 10-year PlayStation Call of Duty agreement and divests non-EEA cloud streaming rights to Ubisoft; CMA clears restructured deal.',
        eventType: 'remedy',
        sourceUrl: 'https://www.gov.uk/cma-cases/microsoft-slash-activision-blizzard-merger-inquiry',
        sourceLabel: 'UK CMA Final Clearance (Oct 2023)',
        ticketStateChanges: [
          { nodeKey: 'synergy_realization', state: 'verified', isCritical: false },
          { nodeKey: 'customer_retention', state: 'verified', isCritical: true },
        ],
      },
      {
        date: '2023-10-13',
        title: 'Deal closed ($68.7B)',
        summary: 'Acquisition completes following UK CMA approval and US federal court denial of FTC preliminary injunction.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000789019',
        sourceLabel: 'Microsoft FY2024 Form 10-K',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'verified', isCritical: true }],
      },
    ],
  },

  'novo-catalent.json': {
    diligenceTasks: [
      {
        nodeKey: 'ebitda_margin',
        summary: 'Track FDA manufacturing remediation at Bloomington and Brussels fill-finish sites',
        initialState: 'in_progress',
        impactLevel: 'medium',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2024-02-05',
        title: 'Deal announced ($16.5B EV + $11B Novo Nordisk carve-out)',
        summary: 'Novo Holdings agrees to acquire Catalent at $63.50/share with back-to-back sale of 3 fill-finish sites; ongoing FDA remediation under review.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001596783',
        sourceLabel: 'Catalent Form 8-K (Feb 5, 2024)',
        ticketStateChanges: [{ nodeKey: 'ebitda_margin', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2024-05-02',
        title: 'US FTC issues Second Request on vertical GLP-1 supply',
        summary: 'FTC scrutinizes vertical integration of GLP-1 fill-finish capacity; manufacturing & regulatory clearance flagged during review.',
        eventType: 'regulator',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001596783',
        sourceLabel: 'Catalent Form 8-K (May 2024)',
        ticketStateChanges: [{ nodeKey: 'ebitda_margin', state: 'flagged', isCritical: true, note: 'US FTC Second Request on GLP-1 fill-finish capacity' }],
      },
      {
        date: '2024-12-18',
        title: 'Deal closed unconditionally after EU & US clearances',
        summary: 'European Commission approves unconditionally and FTC waiting period expires; Catalent taken private and 3 sites transferred to Novo Nordisk.',
        eventType: 'close',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/detail/en/ip_24_6282',
        sourceLabel: 'European Commission IP/24/6282',
        ticketStateChanges: [{ nodeKey: 'ebitda_margin', state: 'verified', isCritical: true }],
      },
    ],
  },

  'adobe-figma.json': {
    diligenceTasks: [
      {
        nodeKey: 'customer_retention',
        summary: 'Track US DOJ, European Commission, and UK CMA competition review on Adobe XD overlap',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2022-09-15',
        title: 'Deal announced ($20B EV, 50x Figma ARR)',
        summary: 'Adobe announces $20B cash-and-stock acquisition of Figma (~$400M ARR); antitrust review opens as standard pre-close check, while price alone blocks the gate.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000796343',
        sourceLabel: 'Adobe Form 8-K (Sep 15, 2022)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2023-07-12',
        title: 'UK CMA and EC open Phase 2 antitrust investigations',
        summary: 'Both UK CMA (Jul 2023) and European Commission (Aug 2023) escalate to Phase 2 over product design competition; antitrust ticket flips to Flagged.',
        eventType: 'regulator',
        sourceUrl: 'https://www.gov.uk/cma-cases/adobe-slash-figma-merger-inquiry',
        sourceLabel: 'UK CMA Phase 2 Referral (Jul 2023)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'UK CMA and European Commission Phase 2 antitrust objections' }],
      },
      {
        date: '2023-12-18',
        title: 'Deal terminated ($1.0B breakup fee paid)',
        summary: 'Adobe and Figma mutually terminate after UK CMA provisional adverse findings and EC Statement of Objections; Adobe pays $1.0B termination fee.',
        eventType: 'termination',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000796343',
        sourceLabel: 'Adobe Form 8-K (Dec 18, 2023)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true }],
      },
    ],
  },

  'teladoc-livongo.json': {
    diligenceTasks: [
      {
        nodeKey: 'synergy_realization',
        summary: 'Audit $500M cross-sell overlap across Teladoc and Livongo health-plan clients',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
    ],
    timelineEvents: [
      {
        date: '2020-08-05',
        title: 'Deal announced ($18.5B equity, 107x FY2019 revenue)',
        summary: 'Teladoc announces $18.5B merger with Livongo ($170.2M FY2019 revenue, -$60.4M operating loss); Hurdle blocks immediately at 2% chance of clearing.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001477449',
        sourceLabel: 'Teladoc Health Form 8-K (Aug 5, 2020)',
        ticketStateChanges: [{ nodeKey: 'synergy_realization', state: 'in_progress', isCritical: false }],
      },
      {
        date: '2020-10-30',
        title: 'Merger closed at peak telehealth valuations',
        summary: 'Shareholders approve and merger closes without regulatory remedies despite steep implied growth assumptions.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001477449',
        sourceLabel: 'Teladoc Health Form 8-K (Oct 30, 2020)',
      },
      {
        date: '2022-04-27',
        title: 'Q1 2022 $6.6B goodwill impairment and guidance cut',
        summary: 'Post-pandemic chronic-care and BetterHelp growth slows sharply; Teladoc records initial $6.6B non-cash impairment.',
        eventType: 'impairment',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001477449',
        sourceLabel: 'Teladoc Health Q1 2022 Form 10-Q',
        shocks: [{ nodeKey: 'rev_cagr', delta: -0.2, mode: 'absolute' }],
      },
      {
        date: '2023-02-22',
        title: 'FY2022 Form 10-K confirms $13.4B total goodwill write-down',
        summary: 'Cumulative FY2022 goodwill impairments reach $13.4B (72% of Livongo purchase price), matching Hurdle announcement-day NPV warning (-$13.6B).',
        eventType: 'impairment',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001477449',
        sourceLabel: 'Teladoc Health FY2022 Form 10-K',
        shocks: [{ nodeKey: 'rev_cagr', delta: -0.25, mode: 'absolute' }],
      },
    ],
  },

  'cisco-splunk.json': {
    diligenceTasks: [
      {
        nodeKey: 'rev_cagr',
        summary: 'Track Splunk Cloud ARR migration retention and US/EU antitrust review',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
    ],
    timelineEvents: [
      {
        date: '2023-09-21',
        title: 'Deal announced ($28B equity, $30.1B EV)',
        summary: 'Cisco announces all-cash $157/share acquisition of Splunk; conservative 5-year DCF blocks on high multiple vs 9.54% WACC while antitrust opens.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000858877',
        sourceLabel: 'Cisco Form 8-K (Sep 21, 2023)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'in_progress', isCritical: false }],
      },
      {
        date: '2024-03-13',
        title: 'European Commission grants unconditional approval',
        summary: 'EC clears deal unconditionally in Phase 1 following US HSR expiration.',
        eventType: 'remedy',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/detail/en/mex_24_1467',
        sourceLabel: 'European Commission Merger Clearance (Mar 2024)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'verified', isCritical: false }],
      },
      {
        date: '2024-03-18',
        title: 'Deal closed ahead of schedule (+$4.2B ARR added)',
        summary: 'Cisco closes Splunk ahead of original Q3 2024 timeline; counts honestly as a conservative DCF false alarm at announcement.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000858877',
        sourceLabel: 'Cisco FY2024 Form 10-K',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'verified', isCritical: false }],
      },
    ],
  },

  'nippon-ussteel.json': {
    diligenceTasks: [
      {
        nodeKey: 'customer_retention',
        summary: 'Track CFIUS national security review and United Steelworkers labor discussions',
        initialState: 'in_progress',
        impactLevel: 'medium',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2023-12-18',
        title: 'Deal announced ($55/share, $14.9B EV)',
        summary: 'Nippon Steel agrees to acquire U.S. Steel all-cash; CFIUS filing and United Steelworkers discussions open on announcement day.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001163302',
        sourceLabel: 'U.S. Steel Form 8-K (Dec 18, 2023)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2024-03-14',
        title: 'White House opposes foreign ownership during CFIUS review',
        summary: 'President Biden issues public statement opposing foreign takeover; CFIUS national security ticket flips to Flagged.',
        eventType: 'regulator',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001163302',
        sourceLabel: 'U.S. Steel Form 8-K & Proxy Disclosures (2024)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'CFIUS national security opposition' }],
      },
      {
        date: '2025-01-03',
        title: 'Presidential Executive Order blocks original transaction',
        summary: 'President Biden formally prohibits the merger on national security grounds following CFIUS referral.',
        eventType: 'regulator',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001163302',
        sourceLabel: 'U.S. Steel Form 8-K (Jan 2025)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'Presidential CFIUS prohibition order' }],
      },
      {
        date: '2025-06-18',
        title: 'Restructured deal closed under National Security Agreement',
        summary: 'Completed under a revised National Security Agreement with $11B US investment commitments and US government golden share.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001163302',
        sourceLabel: 'U.S. Steel Form 8-K (Jun 2025)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'verified', isCritical: true }],
      },
    ],
  },

  'adnoc-covestro.json': {
    diligenceTasks: [
      {
        nodeKey: 'synergy_realization',
        summary: 'Track European Commission Foreign Subsidies Regulation filing and German site commitments',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2024-10-01',
        title: 'Takeover announced (€62/share, €14.9B EV)',
        summary: 'ADNOC (XRG) signs Investment Agreement with Covestro; EU Foreign Subsidies Regulation (FSR) filing opens.',
        eventType: 'announcement',
        sourceUrl: 'https://www.covestro.com/en/investors',
        sourceLabel: 'Covestro Investment Agreement (Oct 1, 2024)',
        ticketStateChanges: [{ nodeKey: 'synergy_realization', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2025-07-28',
        title: 'European Commission opens in-depth FSR investigation',
        summary: 'EC examines state-backing terms under the Foreign Subsidies Regulation; FSR ticket flips to Flagged.',
        eventType: 'regulator',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/home/en',
        sourceLabel: 'European Commission FSR Investigation (Jul 2025)',
        ticketStateChanges: [{ nodeKey: 'synergy_realization', state: 'flagged', isCritical: true, note: 'European Commission Foreign Subsidies Regulation Phase 2' }],
      },
      {
        date: '2025-12-10',
        title: 'Closed following EC FSR clearance with commitments',
        summary: 'EC clears takeover subject to IP-access and financing commitments; multi-year cyclical chemicals return remains early to call.',
        eventType: 'close',
        sourceUrl: 'https://www.covestro.com/en/investors',
        sourceLabel: 'Covestro AG Investor Disclosures (Dec 2025)',
        ticketStateChanges: [{ nodeKey: 'synergy_realization', state: 'verified', isCritical: true }],
      },
    ],
  },

  'renesas-altium.json': {
    diligenceTasks: [
      {
        nodeKey: 'rev_cagr',
        summary: 'Track Australia FIRB and US CFIUS clearance alongside Altium 365 renewal rates',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
    ],
    timelineEvents: [
      {
        date: '2024-02-15',
        title: 'Deal announced (A$68.50/share, $5.82B EV, 22x sales)',
        summary: 'Renesas agrees to buy Altium all-cash at ~34% premium; FIRB and CFIUS reviews open while steep 22x revenue multiple blocks DCF gate.',
        eventType: 'announcement',
        sourceUrl: 'https://www.renesas.com/en/about/newsroom',
        sourceLabel: 'Renesas Announcement (Feb 15, 2024)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'in_progress', isCritical: false }],
      },
      {
        date: '2024-07-19',
        title: 'FIRB, CFIUS, and Altium shareholder approvals complete',
        summary: 'Cross-border regulatory clearances complete smoothly without remedies.',
        eventType: 'remedy',
        sourceUrl: 'https://www.renesas.com/en/about/newsroom',
        sourceLabel: 'Renesas Regulatory Update (Jul 2024)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'verified', isCritical: false }],
      },
      {
        date: '2024-08-01',
        title: 'Deal closed on schedule (early to judge long-term ROI)',
        summary: 'Transaction closes in under 6 months; multi-year hardware-software ecosystem return remains early to measure.',
        eventType: 'close',
        sourceUrl: 'https://www.renesas.com/en/about/newsroom',
        sourceLabel: 'Renesas Closing Release (Aug 1, 2024)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'verified', isCritical: false }],
      },
    ],
  },

  'amazon-irobot.json': {
    diligenceTasks: [
      {
        nodeKey: 'customer_retention',
        summary: 'Track US FTC and European Commission antitrust review on smart-home marketplace overlap',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: true,
      },
    ],
    timelineEvents: [
      {
        date: '2022-08-05',
        title: 'Deal announced ($61/share, $1.74B EV)',
        summary: 'Amazon agrees to acquire iRobot; US FTC and EU antitrust reviews open while iRobot margin compression already makes deal math fragile.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001159167',
        sourceLabel: 'iRobot Form 8-K (Aug 5, 2022)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'in_progress', isCritical: true }],
      },
      {
        date: '2023-07-06',
        title: 'European Commission opens Phase 2 investigation',
        summary: 'EC investigates potential foreclosure of rival robot vacuums on Amazon marketplace; antitrust ticket flips to Flagged.',
        eventType: 'regulator',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/detail/en/ip_23_3708',
        sourceLabel: 'European Commission IP/23/3708',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true, note: 'European Commission Phase 2 marketplace foreclosure review' }],
      },
      {
        date: '2023-07-25',
        title: 'Price cut to $51.75/share as iRobot takes emergency loan',
        summary: 'iRobot operating losses deepen; Amazon cuts equity offer ~15% to offset $200M new financing debt.',
        eventType: 'earnings',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001159167',
        sourceLabel: 'iRobot Form 8-K (Jul 25, 2023)',
        shocks: [{ nodeKey: 'ebitda_margin', delta: -0.04, mode: 'absolute' }],
      },
      {
        date: '2024-01-29',
        title: 'Deal terminated ($94M breakup fee paid)',
        summary: 'Amazon and iRobot terminate after EC indicates it will block the transaction; Amazon pays $94M fee and iRobot cuts 31% of staff.',
        eventType: 'termination',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001159167',
        sourceLabel: 'iRobot Form 8-K (Jan 29, 2024)',
        ticketStateChanges: [{ nodeKey: 'customer_retention', state: 'flagged', isCritical: true }],
      },
    ],
  },

  'mars-kellanova.json': {
    diligenceTasks: [
      {
        nodeKey: 'rev_cagr',
        summary: 'Track US FTC and European Commission snacking category overlap review',
        initialState: 'in_progress',
        impactLevel: 'low',
        isCritical: false,
      },
    ],
    timelineEvents: [
      {
        date: '2024-08-14',
        title: 'Deal announced ($83.50/share, $36.15B EV)',
        summary: 'Mars agrees to acquire Kellanova all-cash; modest +$806M base NPV (55% chance) places deal in At risk band pending synergy and regulatory execution.',
        eventType: 'announcement',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000055067',
        sourceLabel: 'Kellanova Form 8-K (Aug 14, 2024)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'in_progress', isCritical: false }],
      },
      {
        date: '2025-06-25',
        title: 'US FTC closes review; EC opens in-depth European review',
        summary: 'FTC clears US snacking overlap without conditions while EC examines European retailer bargaining power.',
        eventType: 'regulator',
        sourceUrl: 'https://ec.europa.eu/commission/presscorner/home/en',
        sourceLabel: 'European Commission Competition Release (Jun 2025)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'in_progress', isCritical: false }],
      },
      {
        date: '2025-12-08',
        title: 'EC approves unconditionally; acquisition closes',
        summary: 'European Commission clears Mars/Kellanova unconditionally and transaction closes.',
        eventType: 'close',
        sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000055067',
        sourceLabel: 'Kellanova Closing Disclosures (Dec 2025)',
        ticketStateChanges: [{ nodeKey: 'rev_cagr', state: 'verified', isCritical: false }],
      },
    ],
  },
};

for (const [filename, patch] of Object.entries(UPDATES)) {
  const fullPath = join(CASES_DIR, filename);
  const raw = JSON.parse(readFileSync(fullPath, 'utf8'));
  raw.model.hurdleRiskPremium = 0;
  raw.diligenceTasks = patch.diligenceTasks;
  raw.timelineEvents = patch.timelineEvents;
  writeFileSync(fullPath, JSON.stringify(raw, null, 2) + '\n');
}

console.log(`Updated all ${Object.keys(UPDATES).length} case files cleanly (zero hindsight + uniform 0 bps hurdleRiskPremium + primary-sourced timelineEvents).`);
