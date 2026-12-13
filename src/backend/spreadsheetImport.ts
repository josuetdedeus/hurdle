import ExcelJS from 'exceljs';
import {
  buildDamodaranDefaults,
  DEFAULT_DILIGENCE_IMPACT_RULES,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  runSimulation,
} from '../engine/index';
import type {
  AssumptionNode,
  InputSource,
  ThesisGraph,
  ThesisMeta,
} from '../shared/types';

export type ImportFieldKey =
  | 'dealTitle'
  | 'dealCode'
  | 'industryName'
  | 'currencySymbol'
  | 'equityPurchasePriceM'
  | 'netDebtAssumedM'
  | 'transactionFeesM'
  | 'baseRevenueM'
  | 'revCagr'
  | 'ebitdaMargin'
  | 'wacc'
  | 'hurdleRiskPremium'
  | 'runRateCostSynergiesM'
  | 'runRateRevenueSynergiesM'
  | 'costToAchieveM'
  | 'capexPctOfRevenue'
  | 'taxRate'
  | 'termGrowth';

export interface ImportFieldSpec {
  key: ImportFieldKey;
  label: string;
  kind: 'text' | 'money_m' | 'percent';
  namedCell: string;
  synonyms: RegExp[];
}

export const IMPORT_FIELD_SPECS: ImportFieldSpec[] = [
  {
    key: 'dealTitle',
    label: 'Deal Name',
    kind: 'text',
    namedCell: 'Hurdle_DealName',
    synonyms: [/^deal\s*name$/i, /^target\s*(company|name)?$/i, /^acquisition\s*name$/i, /^project\s*name$/i],
  },
  {
    key: 'dealCode',
    label: 'Deal Code',
    kind: 'text',
    namedCell: 'Hurdle_DealCode',
    synonyms: [/^deal\s*code$/i, /^ticker$/i, /^code$/i],
  },
  {
    key: 'industryName',
    label: 'Industry (Damodaran)',
    kind: 'text',
    namedCell: 'Hurdle_Industry',
    synonyms: [/^industry/i, /^sector$/i],
  },
  {
    key: 'currencySymbol',
    label: 'Currency',
    kind: 'text',
    namedCell: 'Hurdle_Currency',
    synonyms: [/^currency$/i, /^deal\s*currency$/i],
  },
  {
    key: 'equityPurchasePriceM',
    label: 'Equity Purchase Price ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_EquityPrice',
    synonyms: [
      /equity\s*(purchase\s*)?price/i,
      /offer\s*equity\s*value/i,
      /purchase\s*price/i,
      /equity\s*consideration/i,
      /offer\s*price\s*\(.*(?:m|b)\)/i,
    ],
  },
  {
    key: 'netDebtAssumedM',
    label: 'Net Debt Assumed ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_NetDebt',
    synonyms: [/net\s*debt/i, /assumed\s*debt/i, /debt\s*assumed/i],
  },
  {
    key: 'transactionFeesM',
    label: 'Transaction Fees ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_Fees',
    synonyms: [/transaction\s*fees?/i, /advisory\s*fees?/i, /deal\s*fees?/i, /closing\s*costs?/i],
  },
  {
    key: 'baseRevenueM',
    label: 'Base Revenue ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_BaseRevenue',
    synonyms: [
      /^base\s*revenue/i,
      /^ltm\s*(revenue|sales)/i,
      /^fy\s*\d*\s*(revenue|sales)/i,
      /^target\s*revenue/i,
      /^revenue\s*(\(|$)/i,
      /^annual\s*revenue/i,
    ],
  },
  {
    key: 'revCagr',
    label: '5Y Revenue Growth (CAGR)',
    kind: 'percent',
    namedCell: 'Hurdle_RevCagr',
    synonyms: [
      /revenue\s*(growth|cagr)/i,
      /sales\s*(growth|cagr)/i,
      /top[\s-]*line\s*(growth|cagr)/i,
      /5y\s*growth/i,
    ],
  },
  {
    key: 'ebitdaMargin',
    label: 'EBITDA Margin',
    kind: 'percent',
    namedCell: 'Hurdle_EbitdaMargin',
    synonyms: [/ebitda\s*margin/i, /adj(usted)?\.?\s*ebitda\s*%/i, /operating\s*margin/i],
  },
  {
    key: 'wacc',
    label: 'Discount Rate (WACC)',
    kind: 'percent',
    namedCell: 'Hurdle_Wacc',
    synonyms: [/^wacc/i, /discount\s*rate/i, /cost\s*of\s*capital/i],
  },
  {
    key: 'hurdleRiskPremium',
    label: 'Committee Risk Premium',
    kind: 'percent',
    namedCell: 'Hurdle_RiskPremium',
    synonyms: [/risk\s*premium/i, /hurdle\s*(spread|premium)/i, /execution\s*premium/i],
  },
  {
    key: 'runRateCostSynergiesM',
    label: 'Run-Rate Cost Synergies ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_CostSynergies',
    synonyms: [/cost\s*synerg/i, /run[\s-]*rate\s*synerg/i, /^annual\s*synerg/i, /^synergies\s*\(/i],
  },
  {
    key: 'runRateRevenueSynergiesM',
    label: 'Run-Rate Revenue Synergies ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_RevSynergies',
    synonyms: [/revenue\s*synerg/i, /cross[\s-]*sell\s*synerg/i],
  },
  {
    key: 'costToAchieveM',
    label: 'Cost to Achieve Synergies ($M)',
    kind: 'money_m',
    namedCell: 'Hurdle_CostToAchieve',
    synonyms: [/cost\s*to\s*achieve/i, /integration\s*cost/i, /\bcta\b/i],
  },
  {
    key: 'capexPctOfRevenue',
    label: 'Capex (% of Revenue)',
    kind: 'percent',
    namedCell: 'Hurdle_CapexPct',
    synonyms: [/capex\s*(%|pct|of\s*rev)/i, /capital\s*expenditure\s*%/i],
  },
  {
    key: 'taxRate',
    label: 'Effective Tax Rate',
    kind: 'percent',
    namedCell: 'Hurdle_TaxRate',
    synonyms: [/tax\s*rate/i, /effective\s*tax/i],
  },
  {
    key: 'termGrowth',
    label: 'Terminal Growth Rate',
    kind: 'percent',
    namedCell: 'Hurdle_TermGrowth',
    synonyms: [/terminal\s*growth/i, /perpetu(al|ity)\s*growth/i, /long[\s-]*term\s*growth/i],
  },
];

export interface MappedFieldSuggestion {
  field: ImportFieldKey;
  label: string;
  kind: 'text' | 'money_m' | 'percent';
  sheetName: string;
  cellRef: string;
  rawLabel: string;
  rawValue: string;
  parsedValue: string | number;
  confidence: 'exact' | 'saved' | 'matched';
}

export interface SavedImportMapping {
  filename: string;
  updatedAt: string;
  cells: Partial<Record<ImportFieldKey, { sheetName: string; cellRef: string }>>;
}

export interface ImportMappingProposal {
  filename: string;
  format: 'xlsx' | 'csv' | 'confluence';
  sheetNames: string[];
  mapped: MappedFieldSuggestion[];
  unmatchedRequired: ImportFieldKey[];
  warnings: string[];
}

export interface ConfirmedDealImportInput {
  projectKey: string;
  icIssueKey?: string;
  confluencePageId?: string;
  sourceFilename?: string;
  dealTitle: string;
  dealCode: string;
  industryName: string;
  currencySymbol: string;
  isPublicTarget?: boolean;
  offerPricePerShare?: number;
  sharesOutstandingM?: number;
  equityPurchasePriceM: number;
  netDebtAssumedM: number;
  transactionFeesM?: number;
  baseRevenueM: number;
  revCagr: number;
  ebitdaMargin: number;
  wacc: number;
  hurdleRiskPremium?: number;
  runRateCostSynergiesM?: number;
  runRateRevenueSynergiesM?: number;
  costToAchieveM?: number;
  capexPctOfRevenue?: number;
  taxRate?: number;
  termGrowth?: number;
  fieldSources?: Partial<Record<ImportFieldKey, InputSource>>;
  savedCells?: Partial<Record<ImportFieldKey, { sheetName: string; cellRef: string }>>;
}

function unwrapCellValue(val: unknown): string | number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') {
    const t = val.trim();
    return t.length > 0 ? t : null;
  }
  if (typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    if ('result' in rec && rec.result !== undefined) {
      return unwrapCellValue(rec.result);
    }
    if ('richText' in rec && Array.isArray(rec.richText)) {
      const joined = rec.richText
        .map((r) => String((r as { text?: string }).text ?? ''))
        .join('')
        .trim();
      return joined.length > 0 ? joined : null;
    }
    if ('text' in rec && typeof rec.text === 'string') {
      return rec.text.trim() || null;
    }
  }
  return null;
}

function isUncachedFormulaCell(val: unknown): string | null {
  if (!val || typeof val !== 'object') return null;
  const rec = val as Record<string, unknown>;
  if ('formula' in rec && typeof rec.formula === 'string' && rec.result === undefined) {
    return rec.formula;
  }
  if ('sharedFormula' in rec && rec.result === undefined) {
    return String(rec.sharedFormula);
  }
  return null;
}

function sanitizeTextCell(
  raw: string,
  fieldLabel: string,
  warnings: string[],
): string {
  const trimmed = raw.trim();
  if (/^[=+\-@]/.test(trimmed)) {
    const cleaned = trimmed.replace(/^[=+\-@]+/, '').trim() || 'Untitled';
    warnings.push(
      `Removed leading formula character from ${fieldLabel} ("${trimmed.slice(0, 32)}") for safety.`,
    );
    return cleaned;
  }
  return trimmed;
}

export type SheetUnitScale = 'millions' | 'thousands' | 'billions';

function detectSheetUnitScale(sheetName: string, headerLines: string[]): SheetUnitScale {
  const combined = [sheetName, ...headerLines].join(' ').toLowerCase();
  if (/\(\s*\$?\s*in\s+thousands|\b000s?\b|\(\$?\s*k\b|\bin\s+thousands\b/i.test(combined)) {
    return 'thousands';
  }
  if (/\(\s*\$?\s*in\s+billions|\(\$?\s*b\b|\bin\s+billions\b/i.test(combined) && !/\$?\s*m\b|\bmillions\b/i.test(combined)) {
    return 'billions';
  }
  return 'millions';
}

function appendRangeAndUnitWarnings(
  mappedByField: Map<ImportFieldKey, MappedFieldSuggestion>,
  warnings: string[],
): void {
  const numVal = (k: ImportFieldKey): number | undefined => {
    const v = mappedByField.get(k)?.parsedValue;
    return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  };

  const price = numVal('equityPurchasePriceM');
  const rev = numVal('baseRevenueM');
  const margin = numVal('ebitdaMargin');
  const wacc = numVal('wacc');
  const tax = numVal('taxRate');
  const termG = numVal('termGrowth');

  if (price !== undefined && price <= 0) {
    warnings.push(
      `Equity Purchase Price (${price}) must be greater than zero. Confirm the value before saving.`,
    );
  }
  if (rev !== undefined && rev <= 0) {
    warnings.push(
      `Base Revenue (${rev}) must be greater than zero. Confirm the value before saving.`,
    );
  }
  if (price !== undefined && price > 250000) {
    warnings.push(
      `Equity Purchase Price (${price.toLocaleString()}M) is unusually large; verify whether the source cell is in raw dollars or thousands ($000s) instead of millions ($M).`,
    );
  }
  if (rev !== undefined && rev > 250000) {
    warnings.push(
      `Base Revenue (${rev.toLocaleString()}M) is unusually large; verify whether the source cell is in raw dollars or thousands ($000s) instead of millions ($M).`,
    );
  }
  if (margin !== undefined && (margin <= 0 || margin > 1.0)) {
    warnings.push(
      `EBITDA Margin (${(margin * 100).toFixed(1)}%) is outside the normal 1% to 100% range. Confirm before saving.`,
    );
  }
  if (tax !== undefined && (tax < 0 || tax > 0.6)) {
    warnings.push(
      `Effective Tax Rate (${(tax * 100).toFixed(1)}%) is outside the normal 0% to 60% range. Confirm before saving.`,
    );
  }
  if (wacc !== undefined && termG !== undefined && wacc <= termG) {
    warnings.push(
      `Discount Rate / WACC (${(wacc * 100).toFixed(1)}%) must be above Terminal Growth Rate (${(termG * 100).toFixed(1)}%).`,
    );
  }
  if (mappedByField.size === 0) {
    warnings.push(
      'No recognizable deal fields were found in this file. Check column headers or download Hurdle-Deal-Template.xlsx.',
    );
  }
}

/**
 * Parses numbers flexibly across US ($1,500.5M, 14.5%, 68.7B, (250)) and
 * European (14,5%, €4.200,5M) spreadsheet formatting, respecting cell-level
 * unit suffixes first, row label unit hints second, and sheet-level units third.
 */
export function parseNumericCell(
  raw: string | number | null,
  kind: 'money_m' | 'percent',
  labelHint: string = '',
  sheetScale: SheetUnitScale = 'millions',
): number | null {
  if (raw === null || raw === undefined) return null;

  const hintLower = labelHint.toLowerCase();
  const labelSaysBillions =
    /\(\$?\s*b\b|\bbillion|\bbn\b/i.test(hintLower) &&
    !/\$?\s*m\b|\bmillion/i.test(hintLower);
  const labelSaysThousands =
    /\(\$?\s*k\b|\b000s?\b|\bthousand/i.test(hintLower) &&
    !/\$?\s*m\b|\bmillion|\bbillion/i.test(hintLower);
  const labelSaysMillions = /\(\$?\s*m\b|\bmillion|\bmm\b/i.test(hintLower);

  const effectiveUnitScale: SheetUnitScale = labelSaysBillions
    ? 'billions'
    : labelSaysThousands
      ? 'thousands'
      : labelSaysMillions
        ? 'millions'
        : sheetScale;

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    if (kind === 'percent') {
      // Excel percentage cells store 0.145 for 14.5%; plain typed "14.5" -> 0.145
      if (Math.abs(raw) > 1.0 && Math.abs(raw) <= 100) {
        return Number((raw / 100).toFixed(6));
      }
      return Number(raw.toFixed(6));
    }
    if (effectiveUnitScale === 'billions') return Number((raw * 1000).toFixed(2));
    if (effectiveUnitScale === 'thousands') return Number((raw / 1000).toFixed(2));
    return Number(raw.toFixed(2));
  }

  let s = raw.trim();
  if (!s) return null;

  let negative = false;
  if (s.startsWith('(') && s.endsWith(')')) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1).trim();
  }

  const hasPct = s.includes('%');
  const hasBps = /\bbps\b/i.test(s);
  const cellSaysBillions = /[0-9]\s*(b|bn)\b/i.test(s);
  const cellSaysMillions = /[0-9]\s*(m|mm|mn)\b/i.test(s);
  const cellSaysThousands = /[0-9]\s*k\b/i.test(s);
  const hasExplicitUnitSuffix = cellSaysBillions || cellSaysMillions || cellSaysThousands;

  // Strip currency symbols and trailing unit suffixes (supports "$2,400M", "$6.5B", "150 bps")
  let numPart = s
    .replace(/[$€£¥₹]|USD|EUR|GBP|CHF|JPY|CAD|AUD/gi, '')
    .replace(/([0-9])\s*(bn|mn|mm|bps|b|m|k)\b/gi, '$1')
    .replace(/\b(bn|mn|mm|bps)\b/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();

  // Distinguish US thousands ("2,400", "1,250.50") vs European decimal comma ("14,5", "4.200,50", "4.200")
  // Never strip dots from explicit scaled decimals like "1.250B"
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(numPart)) {
    numPart = numPart.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(numPart)) {
    numPart = numPart.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(numPart)) {
    numPart = numPart.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(numPart) && !hasPct && !cellSaysBillions) {
    numPart = numPart.replace(/\./g, '');
  } else {
    numPart = numPart.replace(/,/g, '');
  }

  const parsed = Number(numPart);
  if (!Number.isFinite(parsed)) return null;
  let value = negative ? -parsed : parsed;

  if (kind === 'percent') {
    if (hasBps) return Number((value / 10000).toFixed(6));
    if (hasPct || (Math.abs(value) > 1.0 && Math.abs(value) <= 100)) {
      return Number((value / 100).toFixed(6));
    }
    return Number(value.toFixed(6));
  }

  if (hasExplicitUnitSuffix) {
    if (cellSaysBillions) value *= 1000;
    else if (cellSaysThousands) value /= 1000;
  } else {
    if (effectiveUnitScale === 'billions') value *= 1000;
    else if (effectiveUnitScale === 'thousands') value /= 1000;
  }
  return Number(value.toFixed(2));
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  // Auto-detect delimiter (semicolon vs comma) across the first 5 non-empty lines
  // so single-column title banners do not force comma mode on European semicolon CSVs.
  const sampleLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, 5);
  const sampleText = sampleLines.join('\n');
  const semiCount = (sampleText.match(/;/g) ?? []).length;
  const commaCount = (sampleText.match(/,/g) ?? []).length;
  const delim = semiCount > commaCount ? ';' : ',';

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(field.trim());
        field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && csvText[i + 1] === '\n') i++;
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function colLetter(colIdx1Based: number): string {
  let n = colIdx1Based;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function parseNamedRangeRef(range: string): { sheetName: string; cellRef: string } | null {
  // Formats like "'Deal Inputs'!$B$5" or "Summary!$C$12"
  const clean = range.trim();
  const bang = clean.lastIndexOf('!');
  if (bang <= 0) return null;
  const sheetName = clean.slice(0, bang).replace(/^'|'$/g, '').replace(/''/g, "'");
  const cellRef = clean.slice(bang + 1).replace(/\$/g, '').split(':')[0];
  if (!sheetName || !/^[A-Z]+\d+$/i.test(cellRef)) return null;
  return { sheetName, cellRef: cellRef.toUpperCase() };
}

function matchSpec(label: string): ImportFieldSpec | undefined {
  const cleaned = label.trim();
  if (!cleaned || cleaned.length > 80) return undefined;
  return IMPORT_FIELD_SPECS.find((spec) =>
    spec.synonyms.some((re) => re.test(cleaned)),
  );
}

/**
 * Parses an uploaded .xlsx or .csv buffer and proposes cell mappings
 * (exact named cells first, saved mapping second, fuzzy label match third).
 */
export async function parseSpreadsheetProposal(params: {
  buffer: Buffer | Uint8Array;
  filename: string;
  savedMapping?: SavedImportMapping | null;
}): Promise<ImportMappingProposal> {
  const { buffer, filename, savedMapping } = params;
  const isCsv = filename.toLowerCase().endsWith('.csv');
  const warnings: string[] = [];
  const mappedByField = new Map<ImportFieldKey, MappedFieldSuggestion>();

  if (isCsv) {
    const text = Buffer.from(buffer).toString('utf8').replace(/^\uFEFF/, '');
    const rows = parseCsvRows(text).slice(0, 300);
    const sheetName = 'CSV';

    const readCell = (r0: number, c0: number): string | null => {
      const val = rows[r0]?.[c0];
      return val !== undefined && val.length > 0 ? val : null;
    };

    const topCsvLines = rows.slice(0, 5).map((r) => r.join(' '));
    const csvScale = detectSheetUnitScale(filename, topCsvLines);
    if (csvScale === 'thousands') {
      warnings.push(
        `Detected thousands ($000s) scale in ${filename}; scaled monetary values to millions ($M). Confirm before saving.`,
      );
    }

    // Pass 1: saved mapping
    if (savedMapping?.cells) {
      for (const spec of IMPORT_FIELD_SPECS) {
        const saved = savedMapping.cells[spec.key];
        if (!saved) continue;
        const m = saved.cellRef.match(/^([A-Z]+)(\d+)$/i);
        if (!m) continue;
        const colIdx =
          m[1]
            .toUpperCase()
            .split('')
            .reduce((acc, ch) => acc * 26 + (ch.charCodeAt(0) - 64), 0) - 1;
        const rowIdx = Number(m[2]) - 1;
        const raw = readCell(rowIdx, colIdx);
        if (raw === null) continue;
        const parsed =
          spec.kind === 'text'
            ? sanitizeTextCell(raw, spec.label, warnings)
            : parseNumericCell(raw, spec.kind, spec.label, csvScale);
        if (parsed !== null) {
          mappedByField.set(spec.key, {
            field: spec.key,
            label: spec.label,
            kind: spec.kind,
            sheetName,
            cellRef: saved.cellRef.toUpperCase(),
            rawLabel: spec.label,
            rawValue: raw,
            parsedValue: parsed,
            confidence: 'saved',
          });
        }
      }
    }

    // Pass 2: label matching across rows
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < Math.min(row.length, 15); c++) {
        const label = row[c];
        if (!label) continue;
        const spec = matchSpec(label);
        if (!spec || mappedByField.has(spec.key)) continue;

        // Scan up to 4 cells to the right for first valid value
        for (let dc = 1; dc <= 4; dc++) {
          const raw = readCell(r, c + dc);
          if (raw === null) continue;
          const parsed =
            spec.kind === 'text'
              ? sanitizeTextCell(raw, spec.label, warnings)
              : parseNumericCell(raw, spec.kind, label, csvScale);
          if (parsed !== null) {
            mappedByField.set(spec.key, {
              field: spec.key,
              label: spec.label,
              kind: spec.kind,
              sheetName,
              cellRef: `${colLetter(c + dc + 1)}${r + 1}`,
              rawLabel: label,
              rawValue: raw,
              parsedValue: parsed,
              confidence: 'matched',
            });
            break;
          }
        }
      }
    }

    appendRangeAndUnitWarnings(mappedByField, warnings);

    const mapped = IMPORT_FIELD_SPECS.map((s) => mappedByField.get(s.key)).filter(
      (x): x is MappedFieldSuggestion => Boolean(x),
    );
    const required: ImportFieldKey[] = [
      'equityPurchasePriceM',
      'baseRevenueM',
      'ebitdaMargin',
    ];
    const unmatchedRequired = required.filter((k) => !mappedByField.has(k));
    return {
      filename,
      format: 'csv',
      sheetNames: [sheetName],
      mapped,
      unmatchedRequired,
      warnings,
    };
  }

  // .xlsx path via ExcelJS
  const workbook = new ExcelJS.Workbook();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(Buffer.from(buffer) as any);
  } catch {
    throw new Error(
      `Could not read "${filename}". The file appears corrupted or is not a valid .xlsx workbook. Re-save as .xlsx or .csv and try again.`,
    );
  }

  const sheets = workbook.worksheets.slice(0, 5);
  const sheetNames = sheets.map((s) => s.name);
  if (workbook.worksheets.length > 5) {
    warnings.push(
      `Workbook has ${workbook.worksheets.length} sheets; scanned the first 5.`,
    );
  }

  // Pass 1: Exact named cells (Hurdle-Deal-Template.xlsx)
  const definedNamesModel =
    (workbook.definedNames as unknown as {
      model?: Array<{ name: string; ranges: string[] }>;
    })?.model ?? [];

  for (const spec of IMPORT_FIELD_SPECS) {
    const entry = definedNamesModel.find(
      (d) => d.name.toLowerCase() === spec.namedCell.toLowerCase(),
    );
    if (!entry || !entry.ranges?.[0]) continue;
    const loc = parseNamedRangeRef(entry.ranges[0]);
    if (!loc) continue;
    const ws = workbook.getWorksheet(loc.sheetName);
    if (!ws) continue;
    const raw = unwrapCellValue(ws.getCell(loc.cellRef).value);
    if (raw === null) continue;
    const parsed =
      spec.kind === 'text'
        ? String(raw)
        : parseNumericCell(raw, spec.kind, spec.label);
    if (parsed !== null) {
      mappedByField.set(spec.key, {
        field: spec.key,
        label: spec.label,
        kind: spec.kind,
        sheetName: loc.sheetName,
        cellRef: loc.cellRef,
        rawLabel: spec.namedCell,
        rawValue: String(raw),
        parsedValue: parsed,
        confidence: 'exact',
      });
    }
  }

  // Pass 2: Saved mapping reuse (for 1-click re-imports)
  if (savedMapping?.cells) {
    for (const spec of IMPORT_FIELD_SPECS) {
      if (mappedByField.has(spec.key)) continue;
      const saved = savedMapping.cells[spec.key];
      if (!saved) continue;
      const ws = workbook.getWorksheet(saved.sheetName) ?? sheets[0];
      if (!ws) continue;
      const raw = unwrapCellValue(ws.getCell(saved.cellRef).value);
      if (raw === null) continue;
      const parsed =
        spec.kind === 'text'
          ? String(raw)
          : parseNumericCell(raw, spec.kind, spec.label);
      if (parsed !== null) {
        mappedByField.set(spec.key, {
          field: spec.key,
          label: spec.label,
          kind: spec.kind,
          sheetName: ws.name,
          cellRef: saved.cellRef.toUpperCase(),
          rawLabel: spec.label,
          rawValue: String(raw),
          parsedValue: parsed,
          confidence: 'saved',
        });
      }
    }
  }

  // Pass 3: Label-based discovery across sheets (unknown/messy layouts)
  for (const ws of sheets) {
    const maxRow = Math.min(ws.rowCount || 0, 300);
    const headerLines: string[] = [];
    for (let hr = 1; hr <= Math.min(maxRow, 3); hr++) {
      const hRow = ws.getRow(hr);
      const parts: string[] = [];
      for (let hc = 1; hc <= Math.min(hRow.cellCount || 8, 8); hc++) {
        const hv = unwrapCellValue(hRow.getCell(hc).value);
        if (typeof hv === 'string') parts.push(hv);
      }
      if (parts.length > 0) headerLines.push(parts.join(' '));
    }
    const sheetScale = detectSheetUnitScale(ws.name, headerLines);
    if (sheetScale === 'thousands') {
      warnings.push(
        `Detected thousands ($000s) scale on sheet "${ws.name}"; scaled monetary values to millions ($M). Confirm before saving.`,
      );
    }

    for (let r = 1; r <= maxRow; r++) {
      const row = ws.getRow(r);
      const maxCol = Math.min(row.cellCount || 15, 15);
      for (let c = 1; c <= maxCol; c++) {
        const val = unwrapCellValue(row.getCell(c).value);
        if (typeof val !== 'string') continue;
        const spec = matchSpec(val);
        if (!spec || mappedByField.has(spec.key)) continue;

        // Look to the right (up to 4 columns)
        let found = false;
        for (let dc = 1; dc <= 4; dc++) {
          const rawCellObj = row.getCell(c + dc).value;
          const uncachedFormula = isUncachedFormulaCell(rawCellObj);
          if (uncachedFormula) {
            warnings.push(
              `Cell ${ws.name}!${colLetter(c + dc)}${r} (${spec.label}) has formula "=${uncachedFormula}" with no cached result. Open and save the workbook in Excel or enter the value manually.`,
            );
            continue;
          }
          const rightRaw = unwrapCellValue(rawCellObj);
          if (rightRaw === null) continue;
          const parsed =
            spec.kind === 'text'
              ? sanitizeTextCell(String(rightRaw), spec.label, warnings)
              : parseNumericCell(rightRaw, spec.kind, val, sheetScale);
          if (parsed !== null) {
            mappedByField.set(spec.key, {
              field: spec.key,
              label: spec.label,
              kind: spec.kind,
              sheetName: ws.name,
              cellRef: `${colLetter(c + dc)}${r}`,
              rawLabel: val,
              rawValue: String(rightRaw),
              parsedValue: parsed,
              confidence: 'matched',
            });
            found = true;
            break;
          }
        }
        // Fallback: check cell directly below (vertical table headers)
        if (!found && r < maxRow) {
          const belowCellObj = ws.getRow(r + 1).getCell(c).value;
          const uncachedBelow = isUncachedFormulaCell(belowCellObj);
          if (uncachedBelow) {
            warnings.push(
              `Cell ${ws.name}!${colLetter(c)}${r + 1} (${spec.label}) has formula "=${uncachedBelow}" with no cached result. Open and save the workbook in Excel or enter the value manually.`,
            );
          } else {
            const belowRaw = unwrapCellValue(belowCellObj);
            if (belowRaw !== null) {
              const parsed =
                spec.kind === 'text'
                  ? sanitizeTextCell(String(belowRaw), spec.label, warnings)
                  : parseNumericCell(belowRaw, spec.kind, val, sheetScale);
              if (parsed !== null) {
                mappedByField.set(spec.key, {
                  field: spec.key,
                  label: spec.label,
                  kind: spec.kind,
                  sheetName: ws.name,
                  cellRef: `${colLetter(c)}${r + 1}`,
                  rawLabel: val,
                  rawValue: String(belowRaw),
                  parsedValue: parsed,
                  confidence: 'matched',
                });
              }
            }
          }
        }
      }
    }
  }

  appendRangeAndUnitWarnings(mappedByField, warnings);

  const mapped = IMPORT_FIELD_SPECS.map((s) => mappedByField.get(s.key)).filter(
    (x): x is MappedFieldSuggestion => Boolean(x),
  );
  const required: ImportFieldKey[] = [
    'equityPurchasePriceM',
    'baseRevenueM',
    'ebitdaMargin',
  ];
  const unmatchedRequired = required.filter((k) => !mappedByField.has(k));

  return {
    filename,
    format: 'xlsx',
    sheetNames,
    mapped,
    unmatchedRequired,
    warnings,
  };
}

/**
 * Generates the official Hurdle-Deal-Template.xlsx workbook with exact named
 * cells so analysts can fill it in, attach it to a Jira deal ticket, and import
 * in under two minutes.
 */
export async function buildHurdleTemplateWorkbookBuffer(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hurdle';
  wb.created = new Date('2026-12-12T00:00:00.000Z');

  const ws = wb.addWorksheet('Deal Inputs');
  ws.columns = [
    { header: 'Field', key: 'field', width: 34 },
    { header: 'Value', key: 'value', width: 22 },
    { header: 'Unit / Format', key: 'unit', width: 20 },
    { header: 'Notes', key: 'notes', width: 46 },
  ];

  ws.getRow(1).font = { bold: true };

  const rows: Array<{
    field: string;
    value: string | number;
    unit: string;
    notes: string;
    namedCell: string;
    numFmt?: string;
  }> = [
    {
      field: 'Deal Name',
      value: 'Acme Cloud Security (Acquisition)',
      unit: 'Text',
      notes: 'Target company or project name',
      namedCell: 'Hurdle_DealName',
    },
    {
      field: 'Deal Code',
      value: 'ACME-ACQ',
      unit: 'Text',
      notes: 'Short committee ticker or code',
      namedCell: 'Hurdle_DealCode',
    },
    {
      field: 'Industry (Damodaran)',
      value: 'Software (System & Application)',
      unit: 'NYU Stern Jan 2026',
      notes: 'Used for unmapped defaults (WACC, volatility)',
      namedCell: 'Hurdle_Industry',
    },
    {
      field: 'Currency',
      value: '$',
      unit: 'Symbol',
      notes: '$, €, £, etc.',
      namedCell: 'Hurdle_Currency',
    },
    {
      field: 'Equity Purchase Price ($M)',
      value: 4200,
      unit: 'Millions',
      notes: 'Equity consideration paid to target shareholders',
      namedCell: 'Hurdle_EquityPrice',
      numFmt: '#,##0.0',
    },
    {
      field: 'Net Debt Assumed ($M)',
      value: 300,
      unit: 'Millions',
      notes: 'Total target debt minus cash (negative for net cash)',
      namedCell: 'Hurdle_NetDebt',
      numFmt: '#,##0.0',
    },
    {
      field: 'Transaction Fees ($M)',
      value: 75,
      unit: 'Millions',
      notes: 'Advisory, legal, and financing fees',
      namedCell: 'Hurdle_Fees',
      numFmt: '#,##0.0',
    },
    {
      field: 'Base Revenue ($M)',
      value: 1150,
      unit: 'Millions',
      notes: 'Target LTM or Year-0 revenue',
      namedCell: 'Hurdle_BaseRevenue',
      numFmt: '#,##0.0',
    },
    {
      field: '5Y Revenue Growth (CAGR)',
      value: 0.14,
      unit: 'Percent',
      notes: 'Expected 5-year annual revenue growth rate',
      namedCell: 'Hurdle_RevCagr',
      numFmt: '0.0%',
    },
    {
      field: 'EBITDA Margin',
      value: 0.32,
      unit: 'Percent',
      notes: 'Expected steady-state target EBITDA margin',
      namedCell: 'Hurdle_EbitdaMargin',
      numFmt: '0.0%',
    },
    {
      field: 'Discount Rate (WACC)',
      value: 0.0934,
      unit: 'Percent',
      notes: 'Cost of capital (Damodaran Jan 2026 Software default)',
      namedCell: 'Hurdle_Wacc',
      numFmt: '0.00%',
    },
    {
      field: 'Committee Risk Premium',
      value: 0.01,
      unit: 'Percent',
      notes: 'Optional M&A execution spread above WACC',
      namedCell: 'Hurdle_RiskPremium',
      numFmt: '0.00%',
    },
    {
      field: 'Run-Rate Cost Synergies ($M)',
      value: 165,
      unit: 'Millions / year',
      notes: 'Annual pre-tax cost synergies at full phase-in',
      namedCell: 'Hurdle_CostSynergies',
      numFmt: '#,##0.0',
    },
    {
      field: 'Run-Rate Revenue Synergies ($M)',
      value: 90,
      unit: 'Millions / year',
      notes: 'Annual cross-sell revenue synergies at full phase-in',
      namedCell: 'Hurdle_RevSynergies',
      numFmt: '#,##0.0',
    },
    {
      field: 'Cost to Achieve Synergies ($M)',
      value: 120,
      unit: 'Millions one-time',
      notes: 'One-time integration cost (60% Y1, 40% Y2)',
      namedCell: 'Hurdle_CostToAchieve',
      numFmt: '#,##0.0',
    },
    {
      field: 'Capex (% of Revenue)',
      value: 0.04,
      unit: 'Percent',
      notes: 'Annual capital expenditure as share of revenue',
      namedCell: 'Hurdle_CapexPct',
      numFmt: '0.0%',
    },
    {
      field: 'Effective Tax Rate',
      value: 0.21,
      unit: 'Percent',
      notes: 'Statutory or effective corporate tax rate',
      namedCell: 'Hurdle_TaxRate',
      numFmt: '0.0%',
    },
    {
      field: 'Terminal Growth Rate',
      value: 0.03,
      unit: 'Percent',
      notes: 'Long-term perpetual cash flow growth rate',
      namedCell: 'Hurdle_TermGrowth',
      numFmt: '0.0%',
    },
  ];

  rows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const row = ws.addRow({
      field: r.field,
      value: r.value,
      unit: r.unit,
      notes: r.notes,
    });
    if (r.numFmt) {
      row.getCell(2).numFmt = r.numFmt;
    }
    wb.definedNames.add(`'Deal Inputs'!$B$${rowNum}`, r.namedCell);
  });

  const arrayBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}

/**
 * Builds a complete ma_acquirer deal (meta + graph + initial simulation) from
 * confirmed spreadsheet, Confluence, or guided-form inputs, automatically
 * filling any omitted volatilities or industry defaults from Damodaran Jan 2026
 * with explicit provenance labels on every single driver.
 */
export function buildAcquirerDealFromInputs(
  input: ConfirmedDealImportInput,
  nowIso: string = new Date().toISOString(),
): { meta: ThesisMeta; graph: ThesisGraph; initialResult: ReturnType<typeof runSimulation> } {
  const safeIndustry =
    typeof input.industryName === 'string' && input.industryName.trim().length > 0
      ? input.industryName.trim()
      : 'Software (System & Application)';
  const safeCode =
    typeof input.dealCode === 'string' && input.dealCode.trim().length > 0
      ? input.dealCode.trim()
      : 'DEAL';
  const safeTitle =
    typeof input.dealTitle === 'string' && input.dealTitle.trim().length > 0
      ? input.dealTitle.trim().replace(/^[=+\-@]+/, '').trim() || 'Imported Acquisition'
      : 'Imported Acquisition';
  const safeCurrency =
    typeof input.currencySymbol === 'string' && input.currencySymbol.trim().length > 0
      ? input.currencySymbol.trim()
      : '$';

  const damo = buildDamodaranDefaults(safeIndustry);
  const slug =
    safeCode
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'deal';
  const id = `deal-${slug}-${Date.parse(nowIso).toString(36).slice(-4)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`;

  const srcFor = (
    key: ImportFieldKey,
    fallback: InputSource,
  ): InputSource => input.fieldSources?.[key] ?? fallback;

  const wacc =
    Number.isFinite(input.wacc) && input.wacc > 0.025 && input.wacc <= 0.4
      ? input.wacc
      : damo.wacc;
  const ebitdaMargin =
    Number.isFinite(input.ebitdaMargin) &&
    input.ebitdaMargin > 0 &&
    input.ebitdaMargin <= 0.95
      ? input.ebitdaMargin
      : damo.ebitdaMargin;
  const revCagr = Number.isFinite(input.revCagr)
    ? Math.max(-0.25, Math.min(0.6, input.revCagr))
    : 0.1;
  const rawTermGrowth =
    input.termGrowth !== undefined && Number.isFinite(input.termGrowth)
      ? input.termGrowth
      : 0.03;
  const termGrowth = Math.max(0.005, Math.min(wacc - 0.015, rawTermGrowth));
  const safeEquityPriceM =
    Number.isFinite(input.equityPurchasePriceM) && input.equityPurchasePriceM > 0
      ? input.equityPurchasePriceM
      : 1000;
  const safeBaseRevenueM =
    Number.isFinite(input.baseRevenueM) && input.baseRevenueM > 0
      ? input.baseRevenueM
      : 250;
  const safeTaxRate =
    input.taxRate !== undefined &&
    Number.isFinite(input.taxRate) &&
    input.taxRate >= 0 &&
    input.taxRate <= 0.6
      ? input.taxRate
      : (damo.taxRate ?? 0.21);

  const meta: ThesisMeta = {
    id,
    code: safeCode.toUpperCase(),
    title: safeTitle,
    sector: damo.industry,
    dealDescription: input.sourceFilename
      ? `Imported from ${input.sourceFilename} (${damo.industry}, Damodaran Jan 2026 industry volatility defaults).`
      : `Created via Hurdle guided deal intake (${damo.industry}, Damodaran Jan 2026 defaults).`,
    template: 'ma_acquirer',
    projectKey: input.projectKey,
    icIssueKey: input.icIssueKey,
    confluencePageId: input.confluencePageId,
    createdAt: nowIso,
    updatedAt: nowIso,
    thresholds: {
      targetUpsidePct: 0,
      minHurdleProbability: 0.5,
      driftHurdleProbability: 0.7,
      maxCvar5LossPct: 50,
      cvarWarningBufferPct: 10,
      blockOnCriticalJira: true,
      requirePositiveNpv: true,
      diligenceRules: {
        ...DEFAULT_DILIGENCE_IMPACT_RULES,
        staleWideningEnabled: false,
      },
    },
  };

  const nodes: AssumptionNode[] = [
    {
      id: `${id}-rev_cagr`,
      key: 'rev_cagr',
      label: '5Y Revenue Growth (CAGR)',
      kind: 'operating',
      unit: 'percent',
      baseValue: revCagr,
      downsideValue: Math.max(-0.1, revCagr - damo.revenueCagrStdDev * 1.5),
      upsideValue: Math.min(0.45, revCagr + damo.revenueCagrStdDev * 1.5),
      stdDev: damo.revenueCagrStdDev,
      minValue: -0.15,
      maxValue: 0.5,
      tooltip: 'Expected 5-year compound annual revenue growth.',
      source: srcFor('revCagr', {
        kind: 'analyst',
        label: 'Analyst estimate',
        citation: input.sourceFilename ?? 'Guided deal intake',
      }),
      lastVerifiedAt: nowIso,
      ttlDays: 30,
      jiraBindings: [],
    },
    {
      id: `${id}-ebitda_margin`,
      key: 'ebitda_margin',
      label: 'EBITDA Margin',
      kind: 'operating',
      unit: 'percent',
      baseValue: ebitdaMargin,
      downsideValue: Math.max(0.05, ebitdaMargin - damo.ebitdaMarginStdDev * 1.5),
      upsideValue: Math.min(0.75, ebitdaMargin + damo.ebitdaMarginStdDev * 1.5),
      stdDev: damo.ebitdaMarginStdDev,
      minValue: 0.03,
      maxValue: 0.8,
      tooltip: 'Steady-state target EBITDA margin before synergies.',
      source: srcFor('ebitdaMargin', {
        kind: 'damodaran',
        label: 'Industry data, Damodaran Jan 2026',
        citation: damo.citationMargin,
      }),
      lastVerifiedAt: nowIso,
      ttlDays: 30,
      jiraBindings: [],
    },
    {
      id: `${id}-wacc`,
      key: 'wacc',
      label: 'Discount Rate (WACC)',
      kind: 'macro',
      unit: 'percent',
      baseValue: wacc,
      downsideValue: wacc + damo.waccStdDev * 1.5,
      upsideValue: Math.max(0.04, wacc - damo.waccStdDev * 1.5),
      stdDev: damo.waccStdDev,
      minValue: 0.04,
      maxValue: 0.2,
      tooltip: 'Weighted average cost of capital.',
      source: srcFor('wacc', {
        kind: 'damodaran',
        label: 'Industry data, Damodaran Jan 2026',
        citation: damo.citationWacc,
      }),
      lastVerifiedAt: nowIso,
      ttlDays: 30,
      jiraBindings: [],
    },
    {
      id: `${id}-synergy_realization`,
      key: 'synergy_realization',
      label: 'Synergy Realization',
      kind: 'operating',
      unit: 'ratio',
      baseValue: 1.0,
      downsideValue: 0.65,
      upsideValue: 1.2,
      stdDev: 0.15,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: 'Share of planned run-rate synergies actually delivered.',
      source: {
        kind: 'assumption',
        label: 'Assumption',
        citation: 'Base 100% of plan, +/-15% realization range (METHODOLOGY.md)',
      },
      lastVerifiedAt: nowIso,
      ttlDays: 30,
      jiraBindings: [],
    },
    {
      id: `${id}-term_growth`,
      key: 'term_growth',
      label: 'Terminal Growth Rate',
      kind: 'valuation',
      unit: 'percent',
      baseValue: termGrowth,
      downsideValue: Math.max(0.01, termGrowth - 0.01),
      upsideValue: Math.min(0.045, termGrowth + 0.005),
      stdDev: 0.003,
      minValue: 0.005,
      maxValue: 0.045,
      tooltip: 'Perpetual post-forecast cash flow growth rate.',
      source: srcFor('termGrowth', {
        kind: 'assumption',
        label: 'Assumption',
        citation: 'Long-term nominal GDP growth assumption',
      }),
      lastVerifiedAt: nowIso,
      ttlDays: 90,
      jiraBindings: [],
    },
  ];

  const graph: ThesisGraph = {
    thesisId: id,
    updatedAt: nowIso,
    model: {
      type: 'ma_acquirer',
      isPublicTarget: Boolean(input.isPublicTarget),
      currencySymbol: safeCurrency,
      industryName: damo.industry,
      currentPrice: input.offerPricePerShare ?? 0,
      sharesOutstandingM: input.sharesOutstandingM ?? 0,
      equityPurchasePriceM: safeEquityPriceM,
      netDebtAssumedM: Number.isFinite(input.netDebtAssumedM) ? input.netDebtAssumedM : 0,
      netDebtM: Number.isFinite(input.netDebtAssumedM) ? input.netDebtAssumedM : 0,
      transactionFeesM: Number.isFinite(input.transactionFeesM) ? Math.max(0, input.transactionFeesM!) : 0,
      baseRevenueM: safeBaseRevenueM,
      forecastYears: 5,
      baseFxRate: 1,
      currencyPair: 'DOMESTIC',
      reportingCurrency: safeCurrency === '€' ? 'EUR' : safeCurrency === '£' ? 'GBP' : 'USD',
      localCurrency: safeCurrency === '€' ? 'EUR' : safeCurrency === '£' ? 'GBP' : 'USD',
      runRateCostSynergiesM: input.runRateCostSynergiesM ?? 0,
      runRateRevenueSynergiesM: input.runRateRevenueSynergiesM ?? 0,
      synergyPhaseIn: [0.25, 0.6, 0.9, 1.0, 1.0],
      costToAchieveM: input.costToAchieveM ?? 0,
      taxRate: safeTaxRate,
      daPctOfRevenue: 0.04,
      capexPctOfRevenue: input.capexPctOfRevenue ?? 0.04,
      nwcPctOfDeltaRevenue: 0.04,
      hurdleRiskPremium: input.hurdleRiskPremium ?? 0.01,
    },
    nodes,
    correlations: [
      {
        fromKey: 'rev_cagr',
        toKey: 'ebitda_margin',
        rho: 0.35,
        rationale: 'Operating leverage links revenue growth to margin expansion.',
      },
      {
        fromKey: 'wacc',
        toKey: 'rev_cagr',
        rho: -0.25,
        rationale: 'Higher capital costs typically coincide with tighter demand.',
      },
      {
        fromKey: 'rev_cagr',
        toKey: 'synergy_realization',
        rho: 0.25,
        rationale: 'Stronger top-line execution supports cross-sell synergy capture.',
      },
    ],
  };

  const initialResult = runSimulation(
    meta,
    graph,
    {
      trials: DEFAULT_SIMULATION_TRIALS,
      degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
      seed: DEFAULT_SIMULATION_SEED,
      triggerSource: 'manual',
    },
    Date.parse(nowIso),
  );

  return { meta, graph, initialResult };
}

/**
 * Extracts a mapping proposal from a Confluence page's XHTML tables using
 * the exact same synonym matcher as spreadsheet import so both flows share
 * one mapping confirmation screen.
 */
export function parseConfluenceHtmlProposal(params: {
  pageTitle: string;
  bodyHtml: string;
}): ImportMappingProposal {
  const { pageTitle, bodyHtml } = params;
  const mappedByField = new Map<ImportFieldKey, MappedFieldSuggestion>();
  const warnings: string[] = [];

  const stripHtml = (s: string) =>
    s
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\s+/g, ' ')
      .trim();

  const rowMatches = [...bodyHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  rowMatches.forEach((m, rowIdx) => {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      stripHtml(c[1]),
    );
    if (cells.length < 2) return;
    const label = cells[0];
    const spec = matchSpec(label);
    if (!spec || mappedByField.has(spec.key)) return;

    for (let c = 1; c < Math.min(cells.length, 4); c++) {
      const raw = cells[c];
      if (!raw) continue;
      const parsed =
        spec.kind === 'text' ? raw : parseNumericCell(raw, spec.kind, label);
      if (parsed !== null) {
        mappedByField.set(spec.key, {
          field: spec.key,
          label: spec.label,
          kind: spec.kind,
          sheetName: pageTitle,
          cellRef: `Row ${rowIdx + 1}, Col ${c + 1}`,
          rawLabel: label,
          rawValue: raw,
          parsedValue: parsed,
          confidence: 'matched',
        });
        break;
      }
    }
  });

  if (mappedByField.size === 0) {
    warnings.push(
      `No deal inputs were detected in "${pageTitle}". Ensure the page contains a table with rows such as Base Revenue, EBITDA Margin, and Purchase Price.`,
    );
  }

  const mapped = IMPORT_FIELD_SPECS.map((s) => mappedByField.get(s.key)).filter(
    (x): x is MappedFieldSuggestion => Boolean(x),
  );
  const required: ImportFieldKey[] = [
    'equityPurchasePriceM',
    'baseRevenueM',
    'ebitdaMargin',
  ];
  const unmatchedRequired = required.filter((k) => !mappedByField.has(k));

  return {
    filename: pageTitle,
    format: 'confluence',
    sheetNames: [pageTitle],
    mapped,
    unmatchedRequired,
    warnings,
  };
}
