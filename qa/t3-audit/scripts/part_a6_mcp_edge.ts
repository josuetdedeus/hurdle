import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  seedDemoWorkspace,
} from '../../../src/backend/index.ts';
import { createRovoActionHandlers } from '../../../src/rovo/actions.ts';

// Minimal mock Atlassian client for exhaustive edge/invalid-input stress testing of all 8 MCP tools
function makeMockClient() {
  let seq = 100;
  return {
    async requestJira(routeObj: any, init?: any) {
      const path = String(routeObj?.value ?? routeObj);
      const m = (init?.method || 'GET').toUpperCase();
      if (path.includes('/createmeta')) {
        return { ok: true, status: 200, json: async () => ({ issueTypes: [{ id: '10001', name: 'Task', subtask: false }] }), text: async () => '' };
      }
      if (m === 'POST' && path.includes('/issue') && !path.includes('/comment') && !path.includes('/transitions')) {
        seq++;
        return { ok: true, status: 201, json: async () => ({ id: String(seq), key: `CD-${seq}` }), text: async () => '' };
      }
      if (path.includes('/project')) {
        return { ok: true, status: 200, json: async () => ({ values: [{ key: 'CD', name: 'Corporate Development', style: 'classic' }] }), text: async () => '' };
      }
      if (path.includes('/transitions')) {
        return { ok: true, status: 200, json: async () => ({ transitions: [{ id: '11', name: 'Done', to: { name: 'Done', statusCategory: { key: 'done' } } }, { id: '12', name: 'Backlog', to: { name: 'Backlog', statusCategory: { key: 'new' } } }] }), text: async () => '' };
      }
      return { ok: true, status: 200, json: async () => ({}), text: async () => '' };
    },
    async requestConfluence() {
      return { ok: true, status: 200, json: async () => ({ results: [] }), text: async () => '' };
    },
  };
}

async function main() {
  const kvs = createMemoryKvs();
  const client = makeMockClient() as any;
  const store = new HurdleStore(kvs);
  const orch = new HurdleOrchestrator({ store, client });
  await seedDemoWorkspace({ projectKey: 'CD', createConfluence: false }, 'analyst', { store, client });
  const h = createRovoActionHandlers(orch);

  const cases: Array<{ tool: string; label: string; fn: () => Promise<any> }> = [
    // 1. list_theses
    { tool: 'list_theses', label: 'normal (empty payload)', fn: () => h.listTheses({}) },
    { tool: 'list_theses', label: 'edge (null/undefined payload)', fn: () => h.listTheses(undefined as any) },

    // 2. get_thesis_state
    { tool: 'get_thesis_state', label: 'normal (MSFT-ATVI)', fn: () => h.getThesisState({ thesisId: 'MSFT-ATVI' }) },
    { tool: 'get_thesis_state', label: 'edge (fuzzy partial name "broadcom")', fn: () => h.getThesisState({ thesisId: 'broadcom' }) },
    { tool: 'get_thesis_state', label: 'invalid (non-existent deal "Apple / Netflix")', fn: () => h.getThesisState({ thesisId: 'Apple / Netflix' }) },
    { tool: 'get_thesis_state', label: 'invalid (empty string)', fn: () => h.getThesisState({ thesisId: '' }) },

    // 3. check_ic_gate
    { tool: 'check_ic_gate', label: 'normal (AVGO-VMW)', fn: () => h.checkIcGate({ thesisId: 'AVGO-VMW' }) },
    { tool: 'check_ic_gate', label: 'normal (MSFT-ATVI blocked)', fn: () => h.checkIcGate({ thesisId: 'MSFT-ATVI' }) },
    { tool: 'check_ic_gate', label: 'invalid (unknown deal)', fn: () => h.checkIcGate({ thesisId: 'DOES-NOT-EXIST' }) },

    // 4. path_to_clear
    { tool: 'path_to_clear', label: 'normal (MSFT-ATVI blocked)', fn: () => h.pathToClear({ thesisId: 'MSFT-ATVI' }) },
    { tool: 'path_to_clear', label: 'normal (AVGO-VMW already cleared)', fn: () => h.pathToClear({ thesisId: 'AVGO-VMW' }) },
    { tool: 'path_to_clear', label: 'edge (NOVO-CTLT FX)', fn: () => h.pathToClear({ thesisId: 'NOVO-CTLT' }) },
    { tool: 'path_to_clear', label: 'invalid (unknown deal)', fn: () => h.pathToClear({ thesisId: 'FAKE-999' }) },

    // 5. biggest_risk
    { tool: 'biggest_risk', label: 'normal (PFE-SGEN)', fn: () => h.biggestRisk({ thesisId: 'PFE-SGEN' }) },
    { tool: 'biggest_risk', label: 'edge (omitted thesisId)', fn: () => h.biggestRisk({}) },
    { tool: 'biggest_risk', label: 'invalid (unknown deal)', fn: () => h.biggestRisk({ thesisId: 'NOPE' }) },

    // 6. run_macro_shock
    { tool: 'run_macro_shock', label: 'normal preview (wacc +150 bps)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', delta: 150, mode: 'bps', persist: false }) },
    { tool: 'run_macro_shock', label: 'edge (rev_cagr -2 pp)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'rev_cagr', delta: -2, mode: 'percentage_points', persist: false }) },
    { tool: 'run_macro_shock', label: 'invalid (delta = NaN)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', delta: Number.NaN, mode: 'bps', persist: false }) },
    { tool: 'run_macro_shock', label: 'invalid (delta = Infinity)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', delta: Number.POSITIVE_INFINITY, mode: 'bps', persist: false }) },
    { tool: 'run_macro_shock', label: 'invalid (unknown nodeKey)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'nonexistent_driver', delta: 100, mode: 'bps', persist: false }) },
    { tool: 'run_macro_shock', label: 'edge (extreme delta +999999 bps)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', delta: 999999, mode: 'bps', persist: false }) },
    { tool: 'run_macro_shock', label: 'edge (PII actor "John Smith" with persist=true)', fn: () => h.runMacroShock({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', delta: 50, mode: 'bps', persist: true, actor: 'John Smith' }) },

    // 7. create_diligence_task
    { tool: 'create_diligence_task', label: 'normal', fn: () => h.createDiligenceTask({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', summary: 'Verify debt syndicate pricing', isCritical: false }) },
    { tool: 'create_diligence_task', label: 'invalid (empty summary)', fn: () => h.createDiligenceTask({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', summary: '   ' }) },
    { tool: 'create_diligence_task', label: 'invalid (unknown nodeKey)', fn: () => h.createDiligenceTask({ thesisId: 'AVGO-VMW', nodeKey: 'fake_key', summary: 'Check something' }) },
    { tool: 'create_diligence_task', label: 'edge (500-char summary)', fn: () => h.createDiligenceTask({ thesisId: 'AVGO-VMW', nodeKey: 'wacc', summary: 'X'.repeat(500) }) },

    // 8. draft_ic_summary
    { tool: 'draft_ic_summary', label: 'normal (AVGO-VMW)', fn: () => h.draftIcSummary({ thesisId: 'AVGO-VMW' }) },
    { tool: 'draft_ic_summary', label: 'normal (NOVO-CTLT cross-border)', fn: () => h.draftIcSummary({ thesisId: 'NOVO-CTLT' }) },
    { tool: 'draft_ic_summary', label: 'invalid (unknown deal)', fn: () => h.draftIcSummary({ thesisId: 'UNKNOWN-1' }) },
  ];

  const results: any[] = [];
  for (const c of cases) {
    try {
      const out = await c.fn();
      const str = JSON.stringify(out);
      results.push({ tool: c.tool, label: c.label, ok: !out?.error, preview: str.slice(0, 320), full: out });
      console.log(`[MCP ${c.tool}] ${c.label} -> ${out?.error ? 'ERR:' + out.error : 'OK'} | ${str.slice(0, 140)}`);
    } catch (e: any) {
      results.push({ tool: c.tool, label: c.label, ok: false, threw: e?.message || String(e) });
      console.log(`[MCP ${c.tool}] ${c.label} -> THREW: ${e?.message || e}`);
    }
  }

  // Check if "John Smith" leaked into audit trail!
  const avgoBundle = await orch.getThesisBundle('deal-avgo-vmw');
  const actors = avgoBundle?.auditTrail.map((a) => a.actor) ?? [];
  console.log('\nAUDIT ACTORS AFTER persist=true actor="John Smith":', JSON.stringify(actors));

  writeFileSync(join(process.cwd(), 'qa/t3-audit/part_a6_mcp_edge.json'), JSON.stringify({ results, actors }, null, 2), 'utf8');
}

main();
