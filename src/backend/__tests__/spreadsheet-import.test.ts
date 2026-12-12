import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import {
  buildAcquirerDealFromInputs,
  buildHurdleTemplateWorkbookBuffer,
  parseConfluenceHtmlProposal,
  parseNumericCell,
  parseSpreadsheetProposal,
  type SavedImportMapping,
} from '../spreadsheetImport';

describe('Problem 6: Spreadsheet & Confluence Deal Intake (5 Sample Spreadsheets)', () => {
  it('Sample 1: parses official Hurdle-Deal-Template.xlsx with 100% exact named-cell confidence', async () => {
    const buf = await buildHurdleTemplateWorkbookBuffer();
    const proposal = await parseSpreadsheetProposal({
      buffer: buf,
      filename: 'Hurdle-Deal-Template.xlsx',
    });

    expect(proposal.format).toBe('xlsx');
    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.mapped.length).toBeGreaterThanOrEqual(15);

    const eq = proposal.mapped.find((m) => m.field === 'equityPurchasePriceM')!;
    expect(eq.confidence).toBe('exact');
    expect(eq.parsedValue).toBe(4200);

    const rev = proposal.mapped.find((m) => m.field === 'baseRevenueM')!;
    expect(rev.parsedValue).toBe(1150);

    const margin = proposal.mapped.find((m) => m.field === 'ebitdaMargin')!;
    expect(margin.parsedValue).toBeCloseTo(0.32, 4);

    const built = buildAcquirerDealFromInputs({
      projectKey: 'CD',
      sourceFilename: 'Hurdle-Deal-Template.xlsx',
      dealTitle: String(proposal.mapped.find((m) => m.field === 'dealTitle')!.parsedValue),
      dealCode: String(proposal.mapped.find((m) => m.field === 'dealCode')!.parsedValue),
      industryName: String(proposal.mapped.find((m) => m.field === 'industryName')!.parsedValue),
      currencySymbol: '$',
      equityPurchasePriceM: Number(eq.parsedValue),
      netDebtAssumedM: 300,
      baseRevenueM: Number(rev.parsedValue),
      revCagr: 0.14,
      ebitdaMargin: Number(margin.parsedValue),
      wacc: 0.0934,
      runRateCostSynergiesM: 165,
      costToAchieveM: 120,
    });

    expect(built.initialResult.acquirerMetrics).toBeDefined();
    expect(built.initialResult.acquirerMetrics!.totalPricePaidM).toBeCloseTo(4500, 1);
  });

  it('Sample 2: maps a messy multi-sheet analyst workbook without named cells ($B and varied labels)', async () => {
    const wb = new ExcelJS.Workbook();
    const cover = wb.addWorksheet('Cover');
    cover.addRow(['Confidential Project Nova']);
    cover.addRow(['Project Name', 'Nova Cloud Systems']);
    cover.addRow(['Ticker', 'NOVA-ACQ']);
    cover.addRow(['Sector', 'Software (System & Application)']);

    const model = wb.addWorksheet('DCF Model');
    model.addRow(['', 'Key Assumptions', '', 'Value']);
    model.addRow(['', 'Offer Equity Value ($B)', '', 6.5]);
    model.addRow(['', 'Assumed Debt ($M)', '', 450]);
    model.addRow(['', 'LTM Sales ($M)', '', 1800]);
    model.addRow(['', 'Top-line CAGR', '', '13.5%']);
    model.addRow(['', 'Adj. EBITDA %', '', '34.0%']);
    model.addRow(['', 'Cost of Capital', '', 9.2]);
    model.addRow(['', 'Run-Rate Synergies ($M)', '', 210]);
    model.addRow(['', 'Integration Costs ($M)', '', 140]);

    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    const proposal = await parseSpreadsheetProposal({
      buffer: buf,
      filename: 'Project-Nova-v7-FINAL.xlsx',
    });

    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.sheetNames).toEqual(['Cover', 'DCF Model']);

    const eq = proposal.mapped.find((m) => m.field === 'equityPurchasePriceM')!;
    expect(eq.parsedValue).toBe(6500); // $6.5B converted to $6,500M
    expect(eq.sheetName).toBe('DCF Model');
    expect(eq.cellRef).toBe('D2');

    const rev = proposal.mapped.find((m) => m.field === 'baseRevenueM')!;
    expect(rev.parsedValue).toBe(1800);

    const wacc = proposal.mapped.find((m) => m.field === 'wacc')!;
    expect(wacc.parsedValue).toBeCloseTo(0.092, 4);

    // Re-import using saved mapping gives 'saved' confidence
    const saved: SavedImportMapping = {
      filename: 'Project-Nova-v7-FINAL.xlsx',
      updatedAt: '2026-12-12T00:00:00.000Z',
      cells: {
        equityPurchasePriceM: { sheetName: 'DCF Model', cellRef: 'D2' },
        baseRevenueM: { sheetName: 'DCF Model', cellRef: 'D4' },
      },
    };
    const reimport = await parseSpreadsheetProposal({
      buffer: buf,
      filename: 'Project-Nova-v8.xlsx',
      savedMapping: saved,
    });
    expect(
      reimport.mapped.find((m) => m.field === 'equityPurchasePriceM')!.confidence,
    ).toBe('saved');
  });

  it('Sample 3: parses a standard US comma-separated CSV export with $ and % formatting', async () => {
    const csv = [
      'Metric,Value,Notes',
      'Deal Name,Helios Biotech',
      'Deal Code,HLB-ACQ',
      'Equity Purchase Price,"$2,400M",Cash offer',
      'Net Debt Assumed,($150M),Net cash position',
      'Base Revenue,$620M,FY2025 actual',
      '5Y Revenue Growth,18.5%,Pipeline ramp',
      'EBITDA Margin,24.0%,Steady state',
      'WACC,8.5%,Damodaran Biotech',
      'Cost Synergies,$85M,SG&A consolidation',
    ].join('\n');

    const proposal = await parseSpreadsheetProposal({
      buffer: Buffer.from(csv, 'utf8'),
      filename: 'helios-model.csv',
    });

    expect(proposal.format).toBe('csv');
    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.mapped.find((m) => m.field === 'equityPurchasePriceM')!.parsedValue).toBe(2400);
    expect(proposal.mapped.find((m) => m.field === 'netDebtAssumedM')!.parsedValue).toBe(-150);
    expect(proposal.mapped.find((m) => m.field === 'revCagr')!.parsedValue).toBeCloseTo(0.185, 4);
  });

  it('Sample 4: parses European semicolon CSV with comma decimals and euro notation', async () => {
    const csv = [
      'Line Item;Estimate',
      'Deal Name;Nordic Industrial Robotics',
      'Currency;€',
      'Purchase Price;€4.200M',
      'Base Revenue;€980M',
      'Revenue CAGR;11,5%',
      'EBITDA Margin;27,2%',
      'Discount Rate;8,4%',
    ].join('\n');

    const proposal = await parseSpreadsheetProposal({
      buffer: Buffer.from(csv, 'utf8'),
      filename: 'nordic-eu-model.csv',
    });

    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.mapped.find((m) => m.field === 'equityPurchasePriceM')!.parsedValue).toBe(4200);
    expect(proposal.mapped.find((m) => m.field === 'revCagr')!.parsedValue).toBeCloseTo(0.115, 4);
    expect(proposal.mapped.find((m) => m.field === 'ebitdaMargin')!.parsedValue).toBeCloseTo(0.272, 4);
  });

  it('Sample 5: handles partial spreadsheet gracefully and fills missing defaults from Damodaran Jan 2026', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Quick Sheet');
    ws.addRow(['Target Company', 'Sparse SaaS Co']);
    ws.addRow(['Purchase Price', 1200]);
    ws.addRow(['Base Revenue', 320]);
    ws.addRow(['EBITDA Margin', 0.28]);

    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    const proposal = await parseSpreadsheetProposal({
      buffer: buf,
      filename: 'sparse.xlsx',
    });

    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.mapped.find((m) => m.field === 'wacc')).toBeUndefined();

    // Building the deal fills omitted WACC from Damodaran Jan 2026 and tags it accurately
    const built = buildAcquirerDealFromInputs({
      projectKey: 'CD',
      sourceFilename: 'sparse.xlsx',
      dealTitle: 'Sparse SaaS Co',
      dealCode: 'SPARSE',
      industryName: 'Software (System & Application)',
      currencySymbol: '$',
      equityPurchasePriceM: 1200,
      netDebtAssumedM: 0,
      baseRevenueM: 320,
      revCagr: 0.12,
      ebitdaMargin: 0.28,
      wacc: Number.NaN, // omitted -> falls back to Damodaran Jan 2026
    });
    const waccNode = built.graph.nodes.find((n) => n.key === 'wacc')!;
    expect(waccNode.baseValue).toBeCloseTo(0.0934, 4);
    expect(waccNode.source?.label).toBe('Industry data, Damodaran Jan 2026');
  });

  it('parses Confluence XHTML summary tables into the identical mapping confirmation proposal', () => {
    const html = `
      <table>
        <tr><th>Line</th><th>Base Case</th></tr>
        <tr><td>Deal Name</td><td>Atlas Data Corp</td></tr>
        <tr><td>Equity Purchase Price</td><td>$3,100M</td></tr>
        <tr><td>Base Revenue</td><td>$740M</td></tr>
        <tr><td>EBITDA Margin</td><td>31.5%</td></tr>
        <tr><td>WACC</td><td>9.1%</td></tr>
      </table>
    `;
    const proposal = parseConfluenceHtmlProposal({
      pageTitle: 'IC Memo: Atlas Data',
      bodyHtml: html,
    });
    expect(proposal.format).toBe('confluence');
    expect(proposal.unmatchedRequired).toHaveLength(0);
    expect(proposal.mapped.find((m) => m.field === 'equityPurchasePriceM')!.parsedValue).toBe(3100);
    expect(parseNumericCell('150 bps', 'percent')).toBeCloseTo(0.015, 5);
  });
});
