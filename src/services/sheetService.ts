import { GOOGLE_APPS_SCRIPT_URL, SHEET_NAMES } from '../config/appsScript';
import type { SheetDataset, SheetRow, SortDirection, SortField } from '../types/sheet';

const PLACEHOLDER_MARKER = 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE';

export function isAppsScriptConfigured(): boolean {
  const url = GOOGLE_APPS_SCRIPT_URL.trim();
  if (!url || url === PLACEHOLDER_MARKER || url.includes(PLACEHOLDER_MARKER)) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeKey(key: string): string {
  return key.replace(/\s+/g, ' ').trim().toLowerCase();
}

const COLUMN_ALIASES = {
  vidhanSabha: [
    'विधान सभा',
    'विधानसभा',
    'vidhan sabha',
    'vidhansabha',
    'assembly',
    'ac',
  ],
  booth: ['बूथ', 'बूथ संख्या', 'booth', 'booth no', 'booth number'],
  karmikKramSankhya: [
    'कार्मिक क्रम संख्या',
    'कार्मिक क्रम सं.',
    'क्रम संख्या',
    'karmik kram sankhya',
    'sr no',
    'serial no',
  ],
  ehrmsCode: [
    'कर्मचारी का ehrms कोड',
    'ehrms कोड',
    'ehrms code',
    'ehrms',
  ],
  mobileNumber: ['mobile number', 'mobile no', 'mobile', 'मोबाइल नंबर', 'मोबाइल'],
  employeeName: [
    'कर्मचारी का नाम (हिन्दी में)',
    'कर्मचारी का नाम (हिंदी में)',
    'कर्मचारी का नाम',
    'employee name',
    'name',
  ],
  designation: ['पदनाम', 'designation', 'post'],
  workplaceName: [
    'कार्यरत स्थल का नाम',
    'कार्यरत स्थल',
    'विद्यालय का नाम',
    'workplace',
    'workplace name',
    'school name',
  ],
} as const;

function pickField(
  normalizedRecord: Record<string, string>,
  aliases: readonly string[],
  fallbackIndexValue?: string
): string {
  for (const alias of aliases) {
    const normAlias = normalizeKey(alias);
    if (normAlias in normalizedRecord) {
      return normalizedRecord[normAlias];
    }
  }
  // Partial substring match fallback for slight header variations
  const entries = Object.entries(normalizedRecord);
  for (const alias of aliases) {
    const normAlias = normalizeKey(alias);
    const match = entries.find(([k]) => k.includes(normAlias) || normAlias.includes(k));
    if (match) {
      return match[1];
    }
  }
  return fallbackIndexValue ?? '';
}

function toCleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).replace(/\r?\n/g, ' ').trim();
}

function normalizeRows(raw: unknown, prefix: string): SheetRow[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  // Case 1: 2D array (first row is headers)
  if (Array.isArray(raw[0])) {
    const matrix = raw as unknown[][];
    const headers = matrix[0].map((h) => normalizeKey(toCleanString(h)));
    const rows: SheetRow[] = [];

    for (let i = 1; i < matrix.length; i++) {
      const rowArr = matrix[i];
      if (!Array.isArray(rowArr)) continue;
      const hasContent = rowArr.some((cell) => toCleanString(cell) !== '');
      if (!hasContent) continue;

      const record: Record<string, string> = {};
      headers.forEach((header, idx) => {
        if (header) {
          record[header] = toCleanString(rowArr[idx]);
        }
      });

      rows.push({
        id: `${prefix}-${i}`,
        vidhanSabha: pickField(record, COLUMN_ALIASES.vidhanSabha, toCleanString(rowArr[0])),
        booth: pickField(record, COLUMN_ALIASES.booth, toCleanString(rowArr[1])),
        karmikKramSankhya: pickField(
          record,
          COLUMN_ALIASES.karmikKramSankhya,
          toCleanString(rowArr[2])
        ),
        ehrmsCode: pickField(record, COLUMN_ALIASES.ehrmsCode, toCleanString(rowArr[3])),
        mobileNumber: pickField(record, COLUMN_ALIASES.mobileNumber, toCleanString(rowArr[4])),
        employeeName: pickField(record, COLUMN_ALIASES.employeeName, toCleanString(rowArr[5])),
        designation: pickField(record, COLUMN_ALIASES.designation, toCleanString(rowArr[6])),
        workplaceName: pickField(record, COLUMN_ALIASES.workplaceName, toCleanString(rowArr[7])),
      });
    }
    return rows;
  }

  // Case 2: Array of objects keyed by header names
  const rows: SheetRow[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const record: Record<string, string> = {};
    for (const [key, value] of Object.entries(item as Record<string, unknown>)) {
      record[normalizeKey(key)] = toCleanString(value);
    }

    const row: SheetRow = {
      id: `${prefix}-${index + 1}`,
      vidhanSabha: pickField(record, COLUMN_ALIASES.vidhanSabha),
      booth: pickField(record, COLUMN_ALIASES.booth),
      karmikKramSankhya: pickField(record, COLUMN_ALIASES.karmikKramSankhya),
      ehrmsCode: pickField(record, COLUMN_ALIASES.ehrmsCode),
      mobileNumber: pickField(record, COLUMN_ALIASES.mobileNumber),
      employeeName: pickField(record, COLUMN_ALIASES.employeeName),
      designation: pickField(record, COLUMN_ALIASES.designation),
      workplaceName: pickField(record, COLUMN_ALIASES.workplaceName),
    };

    const hasContent =
      row.vidhanSabha ||
      row.booth ||
      row.karmikKramSankhya ||
      row.ehrmsCode ||
      row.mobileNumber ||
      row.employeeName ||
      row.designation ||
      row.workplaceName;

    if (hasContent) {
      rows.push(row);
    }
  });

  return rows;
}

function findSheetArray(payload: Record<string, unknown>, targetName: string): unknown {
  const lowerTarget = targetName.toLowerCase();
  for (const [key, value] of Object.entries(payload)) {
    if (key.trim().toLowerCase() === lowerTarget && Array.isArray(value)) {
      return value;
    }
  }
  return undefined;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status} ${response.statusText})`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      'The Apps Script URL did not return valid JSON. Ensure your Web App returns ContentService JSON and is deployed with access set to "Anyone".'
    );
  }
}

export async function fetchSheetsDataset(): Promise<SheetDataset> {
  if (!isAppsScriptConfigured()) {
    throw new Error('GOOGLE_APPS_SCRIPT_URL_NOT_CONFIGURED');
  }

  const baseUrl = GOOGLE_APPS_SCRIPT_URL.trim();
  const payload = await fetchJson(baseUrl);

  let rawData: unknown;
  let rawList: unknown;

  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    rawData = findSheetArray(obj, SHEET_NAMES.DATA) ?? findSheetArray(obj, 'dataRows');
    rawList = findSheetArray(obj, SHEET_NAMES.LIST) ?? findSheetArray(obj, 'listRows');
  }

  // Fallback: if single request didn't contain both Data & List, query ?sheet=Data and ?sheet=List
  if (rawData === undefined || rawList === undefined) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const [dataRes, listRes] = await Promise.all([
      rawData === undefined
        ? fetchJson(`${baseUrl}${sep}sheet=${encodeURIComponent(SHEET_NAMES.DATA)}`)
        : Promise.resolve(rawData),
      rawList === undefined
        ? fetchJson(`${baseUrl}${sep}sheet=${encodeURIComponent(SHEET_NAMES.LIST)}`)
        : Promise.resolve(rawList),
    ]);

    const extractArray = (res: unknown, sheetName: string): unknown => {
      if (Array.isArray(res)) return res;
      if (res && typeof res === 'object') {
        const obj = res as Record<string, unknown>;
        return (
          findSheetArray(obj, sheetName) ??
          findSheetArray(obj, 'rows') ??
          findSheetArray(obj, 'values') ??
          findSheetArray(obj, 'items') ??
          []
        );
      }
      return [];
    };

    if (rawData === undefined) rawData = extractArray(dataRes, SHEET_NAMES.DATA);
    if (rawList === undefined) rawList = extractArray(listRes, SHEET_NAMES.LIST);
  }

  return {
    dataRows: normalizeRows(rawData, 'data'),
    listRows: normalizeRows(rawList, 'list'),
    fetchedAt: new Date().toISOString(),
  };
}

export function compareValues(a: string, b: string, field: SortField): number {
  const numericFields: SortField[] = ['booth', 'karmikKramSankhya', 'ehrmsCode', 'mobileNumber'];
  if (numericFields.includes(field)) {
    const numA = Number(a);
    const numB = Number(b);
    const validA = a !== '' && !Number.isNaN(numA);
    const validB = b !== '' && !Number.isNaN(numB);
    if (validA && validB) {
      return numA - numB;
    }
    if (validA) return -1;
    if (validB) return 1;
  }

  return a.localeCompare(b, 'hi', { numeric: true, sensitivity: 'base' });
}

export function sortRows(
  rows: SheetRow[],
  sortField: SortField,
  sortDirection: SortDirection
): SheetRow[] {
  const factor = sortDirection === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const primary = compareValues(a[sortField], b[sortField], sortField);
    if (primary !== 0) return primary * factor;

    // Secondary tie-breaker: booth then vidhanSabha
    const boothTie = compareValues(a.booth, b.booth, 'booth');
    if (boothTie !== 0) return boothTie;
    return compareValues(a.vidhanSabha, b.vidhanSabha, 'vidhanSabha');
  });
}

export function exportRowsToCsv(rows: SheetRow[], filename: string): void {
  const headers = [
    'विधान सभा',
    'बूथ',
    'कार्मिक क्रम संख्या',
    'कर्मचारी का EHRMS कोड',
    'Mobile Number',
    'कर्मचारी का नाम (हिन्दी में)',
    'पदनाम',
    'कार्यरत स्थल का नाम',
  ];

  const escapeCsv = (value: string) => {
    const str = String(value ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) =>
      [
        r.vidhanSabha,
        r.booth,
        r.karmikKramSankhya,
        r.ehrmsCode,
        r.mobileNumber,
        r.employeeName,
        r.designation,
        r.workplaceName,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  // Add UTF-8 BOM so Excel opens Hindi Devanagari characters properly
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
