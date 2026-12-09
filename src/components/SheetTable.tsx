import { ArrowDown, ArrowUp, ArrowUpDown, Download, Phone } from 'lucide-react';
import { exportRowsToCsv } from '../services/sheetService';
import type { SheetRow, SortDirection, SortField } from '../types/sheet';

export type LayoutMode = 'cards' | 'table';

interface SheetTableProps {
  title: string;
  sheetName: string;
  rows: SheetRow[];
  totalRows: number;
  loading: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  hasActiveFilter: boolean;
  onResetFilters: () => void;
  configured: boolean;
  layoutMode: LayoutMode;
}

interface ColumnDef {
  key: SortField;
  label: string;
  align?: 'left' | 'right';
  mono?: boolean;
  minWidth?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: 'vidhanSabha', label: 'विधान सभा', align: 'left', minWidth: 'min-w-[130px]' },
  { key: 'booth', label: 'बूथ', align: 'right', mono: true, minWidth: 'min-w-[76px]' },
  {
    key: 'karmikKramSankhya',
    label: 'कार्मिक क्रम संख्या',
    align: 'right',
    mono: true,
    minWidth: 'min-w-[120px]',
  },
  {
    key: 'ehrmsCode',
    label: 'कर्मचारी का EHRMS कोड',
    align: 'right',
    mono: true,
    minWidth: 'min-w-[140px]',
  },
  {
    key: 'mobileNumber',
    label: 'Mobile Number',
    align: 'left',
    mono: true,
    minWidth: 'min-w-[130px]',
  },
  {
    key: 'employeeName',
    label: 'कर्मचारी का नाम (हिन्दी में)',
    align: 'left',
    minWidth: 'min-w-[190px]',
  },
  { key: 'designation', label: 'पदनाम', align: 'left', minWidth: 'min-w-[110px]' },
  {
    key: 'workplaceName',
    label: 'कार्यरत स्थल का नाम',
    align: 'left',
    minWidth: 'min-w-[230px]',
  },
];

function renderCellText(value: string, isMissingMuted?: boolean) {
  const trimmed = value.trim();
  if (!trimmed) {
    return <span className="text-slate-300 select-none">—</span>;
  }
  if (isMissingMuted && trimmed.toUpperCase() === '#N/A') {
    return <span className="text-slate-400">#N/A</span>;
  }
  return trimmed;
}

export function SheetTable({
  title,
  sheetName,
  rows,
  totalRows,
  loading,
  sortField,
  sortDirection,
  onSort,
  hasActiveFilter,
  onResetFilters,
  configured,
  layoutMode,
}: SheetTableProps) {
  const handleExport = () => {
    const safeName = sheetName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    exportRowsToCsv(rows, `${safeName}_filtered.csv`);
  };

  const isCardMode = layoutMode === 'cards';

  return (
    <section
      aria-labelledby={`heading-${sheetName}`}
      className={
        isCardMode
          ? ''
          : 'md:bg-white md:border md:border-slate-200 md:rounded-lg md:overflow-hidden'
      }
    >
      {/* Section Header */}
      <div
        className={`bg-white border border-slate-200 rounded-lg px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-3 ${
          isCardMode ? '' : 'md:border-0 md:border-b md:rounded-none'
        }`}
      >
        <div className="min-w-0">
          <h2
            id={`heading-${sheetName}`}
            className="text-base font-semibold text-slate-900 tracking-tight"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            <span>Sheet: {sheetName}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>
              {rows.length} of {totalRows} {totalRows === 1 ? 'record' : 'records'} shown
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sort control: visible on all screens in Card mode, or mobile-only in Table mode */}
          <div className={`items-center gap-1.5 ${isCardMode ? 'flex' : 'flex md:hidden'}`}>
            <label htmlFor={`card-sort-${sheetName}`} className="sr-only">
              Sort {sheetName}
            </label>
            <select
              id={`card-sort-${sheetName}`}
              value={sortField}
              onChange={(e) => onSort(e.target.value as SortField)}
              className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-700"
            >
              {COLUMNS.map((col) => (
                <option key={col.key} value={col.key}>
                  Sort: {col.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onSort(sortField)}
              aria-label={`Toggle sort direction (${sortDirection === 'asc' ? 'ascending' : 'descending'})`}
              className="h-9 w-9 inline-flex items-center justify-center bg-white border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              {sortDirection === 'asc' ? (
                <ArrowUp className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={loading || rows.length === 0}
            className="h-9 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Card Grid Layout (All viewports when Card mode is active, or mobile fallback in Table mode) */}
      <div className={isCardMode ? 'mt-3' : 'mt-3 md:hidden'}>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={`card-skeleton-${idx}`}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="h-4 bg-slate-100 rounded animate-pulse w-1/2" />
                  <div className="h-3.5 bg-slate-100 rounded animate-pulse w-1/4" />
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="h-3.5 bg-slate-100 rounded animate-pulse w-3/4" />
                  <div className="h-3.5 bg-slate-100 rounded animate-pulse w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg px-5 py-10 text-center">
            <div className="max-w-md mx-auto">
              <p className="text-sm font-medium text-slate-800">
                {!configured
                  ? `Waiting for Google Apps Script URL for "${sheetName}"`
                  : hasActiveFilter
                    ? `No matching records in "${sheetName}"`
                    : `No rows found in "${sheetName}"`}
              </p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {!configured
                  ? 'Enter your deployed Web App URL in src/config/appsScript.ts and reload to load live sheet rows.'
                  : hasActiveFilter
                    ? 'Try selecting a different विधान सभा, बूथ, or clearing your search query.'
                    : `Ensure your spreadsheet tab is named "${sheetName}" and contains data rows below the header row.`}
              </p>
              {configured && hasActiveFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-4 inline-flex items-center px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rows.map((row) => (
              <article
                key={`card-${row.id}`}
                className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  {/* Primary Card Header: Employee Name + Vidhan Sabha & Booth */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {renderCellText(row.employeeName)}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        <span>पदनाम: {renderCellText(row.designation)}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0 text-xs tabular-nums">
                      <div className="font-semibold text-slate-900">
                        {renderCellText(row.vidhanSabha)}
                      </div>
                      <div className="mt-0.5 font-mono text-slate-600">
                        बूथ {renderCellText(row.booth)}
                      </div>
                    </div>
                  </div>

                  {/* Detail Grid */}
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <dt className="text-slate-500">कार्मिक क्रम संख्या</dt>
                      <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
                        {renderCellText(row.karmikKramSankhya, true)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">EHRMS कोड</dt>
                      <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
                        {renderCellText(row.ehrmsCode, true)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-500">कार्यरत स्थल का नाम</dt>
                      <dd className="mt-0.5 text-slate-800 leading-snug">
                        {renderCellText(row.workplaceName)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Contact Footer */}
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Mobile Number</span>
                  {row.mobileNumber ? (
                    <a
                      href={`tel:${row.mobileNumber}`}
                      className="min-h-[44px] md:min-h-0 inline-flex items-center gap-2 px-3 py-2 md:px-2 md:py-1 -my-1.5 md:my-0 text-sm font-mono tabular-nums font-medium text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{row.mobileNumber}</span>
                    </a>
                  ) : (
                    <span className="text-sm text-slate-300 select-none">—</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Table Layout (Only when Table mode is selected on >= 768px) */}
      {!isCardMode && (
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200">
                {COLUMNS.map((col) => {
                  const isActive = sortField === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-4 py-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap select-none ${col.minWidth ?? ''} ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        className={`inline-flex items-center gap-1.5 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded cursor-pointer transition-colors ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {isActive ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
              {loading ? (
                Array.from({ length: 5 }).map((_, rowIdx) => (
                  <tr key={`skeleton-${rowIdx}`} className="h-10">
                    {COLUMNS.map((col) => (
                      <td key={col.key} className="px-4 py-2.5">
                        <div className="h-3.5 bg-slate-100 rounded animate-pulse w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-5 py-10 text-center">
                    <div className="max-w-md mx-auto">
                      <p className="text-sm font-medium text-slate-800">
                        {!configured
                          ? `Waiting for Google Apps Script URL for "${sheetName}"`
                          : hasActiveFilter
                            ? `No matching records in "${sheetName}"`
                            : `No rows found in "${sheetName}"`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {!configured
                          ? 'Enter your deployed Web App URL in src/config/appsScript.ts and reload to load live sheet rows.'
                          : hasActiveFilter
                            ? 'Try selecting a different विधान सभा, बूथ, or clearing your search query.'
                            : `Ensure your spreadsheet tab is named "${sheetName}" and contains data rows below the header row.`}
                      </p>
                      {configured && hasActiveFilter && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-4 inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="h-10 hover:bg-slate-50 transition-colors duration-150"
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap font-medium text-slate-900">
                      {renderCellText(row.vidhanSabha)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums text-slate-900">
                      {renderCellText(row.booth)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {renderCellText(row.karmikKramSankhya, true)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums text-slate-700">
                      {renderCellText(row.ehrmsCode, true)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono tabular-nums text-slate-700">
                      {row.mobileNumber ? (
                        <a
                          href={`tel:${row.mobileNumber}`}
                          className="hover:text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded"
                        >
                          {row.mobileNumber}
                        </a>
                      ) : (
                        <span className="text-slate-300 select-none">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-900">
                      {renderCellText(row.employeeName)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-700">
                      {renderCellText(row.designation)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {renderCellText(row.workplaceName)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
