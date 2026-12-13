# Hurdle: independent deep audit (read-only)

You are reviewing Hurdle as if it were a final graduate project being defended in front of a panel, and as a Codegeist 2026 entry that must place in the top 1 to 5 percent. The panel has six people. Review the project through each of their eyes, one at a time:

1. **Graduate thesis committee chair (quantitative finance).** Is the method sound, sourced, reproducible and honest about its limits?
2. **Head of corporate development at a large public company.** Would my team use this on a real deal? Does it match how deals are actually approved?
3. **Venture partner at a top seed fund.** Is the problem real, is there evidence, who pays, why now, why this team?
4. **Senior Atlassian Forge engineer.** Is it built properly on Forge? Is it robust, secure, scalable and native to Jira and Confluence?
5. **Product design lead.** Is it clear, readable, consistent, accessible and polished on every screen and state?
6. **Codegeist judge.** Does it meet every rule, install cleanly, work exactly as described, and stand out from past winners?

This is an **audit only**. Do not fix anything yet.

## Hard rules

- **Do not change** code, data models, the manifest, docs, assets or the video. Do not deploy. Do not commit or push.
- The only files you may create are `qa/T3_AUDIT.md` and screenshots or scratch files inside `qa/t3-audit/`. Scratch scripts for checking numbers go in `qa/t3-audit/scripts/` and must not be imported by the app.
- You may use the live app on `https://one-atlas-zqwo.atlassian.net` the way a user or judge would: click, load and reset the demo, move tickets, ask Rovo, call MCP tools. Before you finish, put the site back to a clean demo state and say what you changed.
- **Never invent** sources, numbers, quotes, people or results. Every source needs a working URL and the exact claim it supports. If you cannot verify something, write "unverified".
- Plain words. No em dashes.
- Take your time. Thoroughness matters more than speed here. Do not stop early, do not summarise before every section below is complete, and do not skip a step because it looks fine.
- Every finding must have evidence: a screenshot path, a file and line number, a URL, a command output or a recomputed number. A finding without evidence does not count. Do not pad with trivial findings either.

## Part A: Use it like a first-time judge

1. Read the README and the Devpost text as a stranger would. Then follow the judge instructions **exactly as written**, step by step, from a clean state. Note every place the instructions and the real app disagree, and every moment of confusion.
2. Do it again in a different order: start with "New deal" or the spreadsheet import before loading the demo. Then try Reset, Load again, and every other order a curious judge might try. Note what breaks.
3. Visit **every** screen, tab, button, modal, empty state, loading state, error state and dark mode, for **every** deal. Screenshot each one into `qa/t3-audit/`.
4. Check every surface outside the main page: the Jira ticket panel and context, the Confluence macro and byline, the Rovo agent, the MCP server, JQL search, the workflow validator and the auto-revert guard.
5. Ask the Rovo agent at least 25 different questions, including vague ones, wrong ones, follow-ups, questions about deals that don't exist, and requests it should refuse. Record each answer and grade it.
6. Call every MCP tool with normal, edge-case and invalid inputs. Record the results.
7. Test the spreadsheet import with at least 8 different files you create: the template, a messy real-world layout, missing fields, wrong units, a CSV, a file with extra sheets, and so on.
8. Time everything a judge waits for. Note anything slower than 2 seconds.

## Part B: Check every number and claim

1. For **every** demo deal, rebuild the key outputs independently in a separate scratch script (NPV, IRR, ROIC, synergy coverage, chance of clearing, downside case, breakevens) and compare them with what the app shows. List every mismatch.
2. Check every input of every deal against its original public source (filings, announcements, Damodaran tables). Open the actual source. Record whether each citation supports the exact number and the exact measure it is used for.
3. Check every factual claim in the README, the Devpost text, the docs, the screenshots, the diagrams and the video script against a real source. Include claims about people, companies, Atlassian and the market.
4. Read docs/METHODOLOGY.md as the finance professor. Where would you push back? Which defaults or rules need a justification or a source? What is missing that a graduate-level method section must have (assumptions, sensitivity, validation, limitations, comparison with standard practice)?

## Part C: Read the whole codebase

1. Read every source file in `src/` and `static/hurdle-ui/src/`, not just the large ones. Note bugs, state problems, unhandled cases, security issues, permission and data-handling problems, dead code, duplication and anything that would embarrass the author in a code review.
2. Read every test. Which important behaviours have no test? Which tests would still pass if the code were wrong?
3. Check the manifest: scopes, modules, eligibility for Runs on Atlassian, and anything Forge reviewers would flag.

## Part D: Research (the evidence a top project needs)

Do real web research, and cite everything.

1. **Proof the problem is real.** Find several independent, credible sources showing that acquisitions go wrong because diligence findings, changing assumptions or market moves were not reflected in the decision. Look for documented deal failures and write-downs, studies and surveys from consulting firms and academics, regulator or court findings, and statements from corporate development leaders. For each, note what it proves and how strongly.
2. **Proof the users exist on Atlassian.** Find public evidence of corporate development, M&A, private equity or integration teams that use Jira or Confluence for deal work, and of how Atlassian itself runs its own deals. Check who each person is and their current role.
3. **The market.** Who already sells deal management, diligence or valuation-risk tools (inside and outside the Atlassian Marketplace)? What do they cost, what do they do, and where is Hurdle different or weaker?
4. **The benchmark.** Find past Codegeist and other Atlassian hackathon winners (especially for specialized industries, Rovo agents and MCP). What did the top entries have in their app, video, Devpost page and evidence that Hurdle lacks?
5. **More deals.** Propose at least 12 real public acquisitions for the demo portfolio, spread across regions (Americas, Europe, Asia-Pacific, Middle East or Africa), industries, sizes, cash and stock structures, cross-border currency cases, and outcomes (approved and successful, approved and later written down, blocked or abandoned by regulators). For each one give the public filings or announcements you would build it from, the key numbers available, and why it makes a strong demo case.
6. **Graduate-level standard.** What exactly separates a strong student hackathon project from a graduate-level or professional product here? Look at what serious financial tools and academic work do: validation against known results, sensitivity analysis, backtesting on historical deals, documented assumptions, user evidence. List what Hurdle would need to meet that bar.

## Part E: The report

Write everything to `qa/T3_AUDIT.md`, in this order:

1. **Verdict.** Where Hurdle stands today, honestly, against the top 1 to 5 percent, and the single biggest reason it is not there yet.
2. **Scorecard.** A score out of 10 from each of the six panel members, with two sentences of reasoning each.
3. **Findings table.** One row per finding: ID, area, severity (critical / high / medium / low), what is wrong, evidence (path, line, URL or screenshot), which panel member cares, and why it matters.
4. **Improvement ideas.** Things that are not broken but would lift the project to the top tier, each with the reason, the expected effect on judges and the rough effort.
5. **Fix options.** For every critical and high finding, one or two ways to fix it, the trade-offs, and which one you recommend. Do not apply them.
6. **Research appendix.** Every source from Part D, with URL, date, what it says in your own words, and how strong it is.
7. **Deal shortlist.** The 12 or more proposed deals as a table with sources.
8. **Coverage checklist.** Every step in Parts A to D marked done, with a pointer to its evidence. Anything you could not do, with the reason.
9. **Site state.** What you changed on the demo site during testing and how you restored it.

When the report is complete, reply with only: the path to the report, the verdict in three sentences, and the number of findings by severity. Then stop and wait. Do not start fixing.
