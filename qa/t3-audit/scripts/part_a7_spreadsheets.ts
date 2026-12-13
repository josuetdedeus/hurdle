import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import {
  parseSpreadsheetProposal,
  buildAcquirerDealFromInputs,
} from '../../../src/backend/spreadsheetImport.ts';

const OUT_DIR = join(process.cwd(), 'qa/t3-audit/spreadsheets');

async function wbToBuffer(wb: ExcelJS.Workbook): Promise<Buffer> {
  const arr = await wb.xlsx.writeBuffer();
  return Buffer.from(arr);
}

async function main() {
  const report: any[] = [];

  async function runCase(name: string, filename: string, buf: Buffer, notes: string) {
    writeFileSync(join(OUT_DIR, filename), buf);
    try {
      const proposal = await parseSpreadsheetProposal({ buffer: buf, filename });
      const valMap: Record<string, any> = {};
      for (const f of proposal.mapped) valMap[f.field] = f.parsedValue;

      let buildOut: any = null;
      let buildErr: string | null = null;
      try {
        const built = buildAcquirerDealFromInputs({
          projectKey: 'CD',
          icIssueKey: 'CD-999',
          dealTitle: String(valMap.dealTitle || filename),
          dealCode: String(valMap.dealCode || 'TEST'),
          industryName: valMap.industryName ? String(valMap.industryName) : undefined,
          currencySymbol: valMap.currencySymbol ? String(valMap.currencySymbol) : '$',
          equityPurchasePriceM: Number(valMap.equityPurchasePriceM ?? 1000),
          netDebtAssumedM: Number(valMap.netDebtAssumedM ?? 0),
          transactionFeesM: Number(valMap.transactionFeesM ?? 0),
          baseRevenueM: Number(valMap.baseRevenueM ?? 300),
          revCagr: Number(valMap.revCagr ?? 0.08),
          ebitdaMargin: Number(valMap.ebitdaMargin ?? 0.25),
          wacc: Number(valMap.wacc ?? 0.09),
          hurdleRiskPremium: valMap.hurdleRiskPremium !== undefined ? Number(valMap.hurdleRiskPremium) : 0,
          runRateCostSynergiesM: valMap.runRateCostSynergiesM !== undefined ? Number(valMap.runRateCostSynergiesM) : 0,
          runRateRevenueSynergiesM: valMap.runRateRevenueSynergiesM !== undefined ? Number(valMap.runRateRevenueSynergiesM) : 0,
          costToAchieveM: valMap.costToAchieveM !== undefined ? Number(valMap.costToAchieveM) : 0,
          capexPctOfRevenue: valMap.capexPctOfRevenue !== undefined ? Number(valMap.capexPctOfRevenue) : undefined,
          taxRate: valMap.taxRate !== undefined ? Number(valMap.taxRate) : undefined,
          termGrowth: valMap.termGrowth !== undefined ? Number(valMap.termGrowth) : undefined,
          sourceFilename: filename,
        });
        const evalOut = built.initialResult;
        buildOut = {
          title: built.meta.title,
          code: built.meta.code,
          pricePaidM: evalOut.acquirerMetrics?.totalPricePaidM,
          npvM: Math.round(evalOut.acquirerMetrics?.npvToAcquirerM ?? 0),
          irrPct: evalOut.acquirerMetrics?.baseDealIrr !== null && evalOut.acquirerMetrics?.baseDealIrr !== undefined
            ? Number((evalOut.acquirerMetrics.baseDealIrr * 100).toFixed(2))
            : null,
          clearProbPct: Number((evalOut.pHurdleMet * 100).toFixed(1)),
          gate: evalOut.gateStatus,
          gateReason: evalOut.verdictSentence,
        };
      } catch (e: any) {
        buildErr = e?.message || String(e);
      }

      report.push({
        name,
        filename,
        notes,
        ok: true,
        detectedCount: proposal.mapped.length,
        unmatchedRequired: proposal.unmatchedRequired,
        warnings: proposal.warnings,
        mapped: proposal.mapped.map((f) => ({
          field: f.field,
          value: f.parsedValue,
          raw: f.rawValue,
          cell: `${f.sheetName}!${f.cellRef}`,
          conf: f.confidence,
        })),
        built: buildOut,
        buildErr,
      });
    } catch (e: any) {
      report.push({
        name,
        filename,
        notes,
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  // 1. Official Hurdle-Deal-Template.xlsx
  const tmpl = readFileSync(join(process.cwd(), 'assets/templates/Hurdle-Deal-Template.xlsx'));
  await runCase('1. Official template', '01-official-template.xlsx', tmpl, 'Bundled 18-field template');

  // 2. Messy real-world multi-sheet analyst workbook ($B units, cover tab, notes, extra cols)
  {
    const wb = new ExcelJS.Workbook();
    const cover = wb.addWorksheet('Cover');
    cover.addRow(['CONFIDENTIAL - PROJECT ORION']);
    cover.addRow(['Prepared for Investment Committee']);
    const model = wb.addWorksheet('Executive Summary');
    model.addRow(['', 'Metric', '', 'Base Case ($B / %)']);
    model.addRow(['', 'Target Company', '', 'Orion Industrial Sensors']);
    model.addRow(['', 'Code', '', 'ORION-26']);
    model.addRow(['', 'Sector', '', 'Machinery']);
    model.addRow(['', 'Purchase Price ($B)', '', '$3.4B']);
    model.addRow(['', 'Net Debt ($B)', '', '$0.6B']);
    model.addRow(['', 'LTM Revenue ($B)', '', '$1.1B']);
    model.addRow(['', 'Revenue Growth', '', '7.5%']);
    model.addRow(['', 'EBITDA Margin', '', '24.0%']);
    model.addRow(['', 'Cost Synergies ($M)', '', 120]);
    model.addRow(['', 'WACC', '', '9.2%']);
    const junk = wb.addWorksheet('Raw GL Data');
    for (let i = 0; i < 30; i++) junk.addRow([`Row ${i}`, i * 100, i * 0.5]);
    await runCase('2. Messy multi-sheet ($B + $M mixed)', '02-messy-multisheet.xlsx', await wbToBuffer(wb), 'Cover sheet, blank cols, $B strings mixed with $M number, extra GL tab');
  }

  // 3. Minimal / missing fields (only 4 rows -> rely on Damodaran defaults)
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Quick Pitch');
    ws.addRow(['Target', 'Apex Robotics']);
    ws.addRow(['Equity Purchase Price', 850]);
    ws.addRow(['Revenue', 240]);
    ws.addRow(['Industry', 'Electronics (General)']);
    await runCase('3. Sparse / missing fields', '03-sparse-missing.xlsx', await wbToBuffer(wb), 'Only 4 fields provided; tests Damodaran defaults');
  }

  // 4. Wrong / ambiguous units ($K thousands, raw dollars $4,200,000,000, raw integer 9.5 vs 0.095)
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Model ($ in thousands)');
    ws.addRow(['Target Company', 'KiloCloud Systems']);
    ws.addRow(['Equity Purchase Price ($000s)', 1500000]); // $1.5B expressed in $K!
    ws.addRow(['Base Revenue ($)', 420000000]); // $420M expressed in raw dollars!
    ws.addRow(['EBITDA Margin', 28]); // 28 meaning 28% without % sign
    ws.addRow(['5Y Revenue Growth', 0.12]); // 0.12 meaning 12% as decimal
    ws.addRow(['WACC', 9.5]); // 9.5 meaning 9.5% without % sign
    ws.addRow(['Terminal Growth', 0.025]);
    await runCase('4. Wrong/ambiguous units ($K, raw $, mixed %)', '04-wrong-units.xlsx', await wbToBuffer(wb), 'Tests whether parser misreads $000s or raw dollars as $M');
  }

  // 5. Standard US CSV
  {
    const csv = [
      'Field,Value',
      'Deal Name,Beacon Health IT',
      'Deal Code,BCN-HIT',
      'Industry,Healthcare Information and Technology',
      'Equity Purchase Price ($M),2100',
      'Net Debt ($M),250',
      'Transaction Fees ($M),45',
      'Base Revenue ($M),640',
      'Revenue CAGR,11.0%',
      'EBITDA Margin,26.5%',
      'WACC,9.0%',
      'Run-Rate Cost Synergies ($M),85',
      'Cost to Achieve ($M),60',
    ].join('\n');
    await runCase('5. Standard US CSV', '05-us-standard.csv', Buffer.from(csv, 'utf8'), 'Clean comma CSV');
  }

  // 6. European semicolon + comma-decimal CSV
  {
    const csv = [
      'Metric;Value',
      'Target Company;Nordic Grid Software',
      'Code;NGS-EUR',
      'Currency;€',
      'Equity Purchase Price;1.850,5',
      'Net Debt;220,0',
      'Base Revenue;510,25',
      'Revenue CAGR;8,5%',
      'EBITDA Margin;29,0%',
      'WACC;8,7%',
    ].join('\n');
    await runCase('6. European semicolon/comma CSV', '06-eu-semicolon.csv', Buffer.from(csv, 'utf8'), 'Tests European thousand dots and decimal commas');
  }

  // 7. Formula cells (cached vs uncached formulas + extra sheets)
  {
    const wb = new ExcelJS.Workbook();
    const calc = wb.addWorksheet('Assumptions');
    calc.getCell('A1').value = 'Target Company';
    calc.getCell('B1').value = 'FormulaCo';
    calc.getCell('A2').value = 'Equity Purchase Price ($M)';
    calc.getCell('B2').value = { formula: '1000+500', result: 1500 }; // cached result
    calc.getCell('A3').value = 'Base Revenue ($M)';
    calc.getCell('B3').value = { formula: 'SUM(D1:D2)' }; // UNCACHED formula (no result!)
    calc.getCell('D1').value = 300;
    calc.getCell('D2').value = 200;
    calc.getCell('A4').value = 'EBITDA Margin';
    calc.getCell('B4').value = { formula: '0.25', result: 0.25 };
    calc.getCell('A5').value = 'WACC';
    calc.getCell('B5').value = { formula: '0.09', result: 0.09 };
    await runCase('7. Excel formulas (cached + uncached)', '07-formulas.xlsx', await wbToBuffer(wb), 'Tests how ExcelJS handles cached vs uncached formulas');
  }

  // 8. Adversarial / edge values (WACC < terminal growth, negative revenue, CSV formula injection)
  {
    const csv = [
      'Field,Value',
      'Deal Name,=HYPERLINK("http://evil.example","ClickMe")',
      'Equity Purchase Price ($M),-500',
      'Base Revenue ($M),-100',
      'EBITDA Margin,150%',
      'WACC,2.0%',
      'Terminal Growth,5.0%',
      'Tax Rate,80%',
    ].join('\n');
    await runCase('8. Adversarial values & formula injection', '08-adversarial.csv', Buffer.from(csv, 'utf8'), 'Negative price/rev, WACC < g, 150% margin, CSV formula payload');
  }

  // 9. Empty / header-only workbook
  {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Sheet1');
    ws.addRow(['Notes', 'TBD']);
    await runCase('9. Empty / unmapped workbook', '09-empty.xlsx', await wbToBuffer(wb), 'No recognizable deal fields');
  }

  // 10. Corrupted non-zip .xlsx bytes
  await runCase('10. Corrupted .xlsx file', '10-corrupted.xlsx', Buffer.from('not a real xlsx file at all'), 'Tests error handling on corrupt attachment');

  const outPath = join(process.cwd(), 'qa/t3-audit/part_a7_spreadsheets.json');
  writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  for (const r of report) {
    console.log(`\n--- ${r.name} (${r.filename}) ---`);
    if (!r.ok) {
      console.log('  PARSE ERROR:', r.error);
    } else {
      console.log(`  detected=${r.detectedCount}, warnings=${JSON.stringify(r.warnings)}`);
      for (const m of r.mapped) console.log(`    ${m.field.padEnd(24)} = ${JSON.stringify(m.value).padEnd(20)} (${m.cell}, ${m.conf})`);
      if (r.buildErr) console.log('  BUILD ERR:', r.buildErr);
      else console.log('  BUILT:', JSON.stringify(r.built));
    }
  }
}

main();
