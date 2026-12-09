import { LayoutGrid, RefreshCw, RotateCcw, Search, Table as TableIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type LayoutMode, SheetTable } from './components/SheetTable';
import { SetupGuideModal } from './components/SetupGuideModal';
import { SHEET_NAMES } from './config/appsScript';
import {
  compareValues,
  fetchSheetsDataset,
  isAppsScriptConfigured,
  sortRows,
} from './services/sheetService';
import type { SheetDataset, SheetRow, SortDirection, SortField, ViewMode } from './types/sheet';

export default function App() {
  const configured = isAppsScriptConfigured();

  const [dataset, setDataset] = useState<SheetDataset>({
    dataRows: [],
    listRows: [],
    fetchedAt: '',
  });
  const [loading, setLoading] = useState<boolean>(configured);
  const [error, setError] = useState<string | null>(null);

  const [selectedVidhanSabha, setSelectedVidhanSabha] = useState<string>('ALL');
  const [selectedBooth, setSelectedBooth] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('both');

  const [sortField, setSortField] = useState<SortField>('booth');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('cards');
  const [setupModalOpen, setSetupModalOpen] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    if (!isAppsScriptConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSheetsDataset();
      setDataset(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch data from Google Apps Script.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const allCombinedRows = useMemo(
    () => [...dataset.dataRows, ...dataset.listRows],
    [dataset.dataRows, dataset.listRows]
  );

  const vidhanSabhaOptions = useMemo(() => {
    const set = new Set<string>();
    allCombinedRows.forEach((row) => {
      if (row.vidhanSabha) set.add(row.vidhanSabha);
    });
    return Array.from(set).sort((a, b) => compareValues(a, b, 'vidhanSabha'));
  }, [allCombinedRows]);

  const boothOptions = useMemo(() => {
    const set = new Set<string>();
    allCombinedRows.forEach((row) => {
      if (
        selectedVidhanSabha !== 'ALL' &&
        row.vidhanSabha !== selectedVidhanSabha
      ) {
        return;
      }
      if (row.booth) set.add(row.booth);
    });
    return Array.from(set).sort((a, b) => compareValues(a, b, 'booth'));
  }, [allCombinedRows, selectedVidhanSabha]);

  // Reset selected booth if it no longer exists under the newly chosen विधान सभा
  useEffect(() => {
    if (selectedBooth !== 'ALL' && !boothOptions.includes(selectedBooth)) {
      setSelectedBooth('ALL');
    }
  }, [boothOptions, selectedBooth]);

  const filterAndSortRows = useCallback(
    (rows: SheetRow[]) => {
      const q = searchQuery.trim().toLowerCase();
      const filtered = rows.filter((row) => {
        if (
          selectedVidhanSabha !== 'ALL' &&
          row.vidhanSabha !== selectedVidhanSabha
        ) {
          return false;
        }
        if (selectedBooth !== 'ALL' && row.booth !== selectedBooth) {
          return false;
        }
        if (q) {
          const haystack = [
            row.vidhanSabha,
            row.booth,
            row.karmikKramSankhya,
            row.ehrmsCode,
            row.mobileNumber,
            row.employeeName,
            row.designation,
            row.workplaceName,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
      return sortRows(filtered, sortField, sortDirection);
    },
    [selectedVidhanSabha, selectedBooth, searchQuery, sortField, sortDirection]
  );

  const filteredDataRows = useMemo(
    () => filterAndSortRows(dataset.dataRows),
    [dataset.dataRows, filterAndSortRows]
  );

  const filteredListRows = useMemo(
    () => filterAndSortRows(dataset.listRows),
    [dataset.listRows, filterAndSortRows]
  );

  const hasActiveFilter =
    selectedVidhanSabha !== 'ALL' ||
    selectedBooth !== 'ALL' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSelectedVidhanSabha('ALL');
    setSelectedBooth('ALL');
    setSearchQuery('');
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate min-w-0">
            Booth &amp; Personnel Directory
          </span>

          <nav
            aria-label="Table views"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setViewMode('both')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'both'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Both Tables
            </button>
            <button
              type="button"
              onClick={() => setViewMode('data')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'data'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Data Sheet
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              List Sheet
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={loadData}
              disabled={!configured || loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{loading ? 'Refreshing' : 'Refresh Data'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Configuration Notice when URL is still placeholder */}
        {!configured && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-slate-900">
                Enter your Google Apps Script URL
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Open{' '}
                <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                  src/config/appsScript.ts
                </code>{' '}
                and replace{' '}
                <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                  GOOGLE_APPS_SCRIPT_URL
                </code>{' '}
                with your deployed Web App URL to load the &quot;{SHEET_NAMES.DATA}&quot; and &quot;
                {SHEET_NAMES.LIST}&quot; sheets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSetupModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              View Apps Script Code
            </button>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="bg-white border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-red-700">
                Failed to load Google Sheet data
              </p>
              <p className="text-xs text-slate-600">{error}</p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              Retry
            </button>
          </div>
        )}

        {/* Mobile View Switcher */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['both', 'data', 'list'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`flex-1 min-h-[44px] py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === mode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode === 'both' ? 'Both Tables' : mode === 'data' ? 'Data Sheet' : 'List Sheet'}
            </button>
          ))}
        </div>

        {/* Filter Controls */}
        <section
          aria-label="Filter by विधान सभा and बूथ"
          className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            {/* विधान सभा Filter */}
            <div className="lg:col-span-3">
              <label
                htmlFor="filter-vidhan-sabha"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                विधान सभा
              </label>
              <select
                id="filter-vidhan-sabha"
                value={selectedVidhanSabha}
                onChange={(e) => setSelectedVidhanSabha(e.target.value)}
                className="w-full h-11 md:h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              >
                <option value="ALL">All विधान सभा ({vidhanSabhaOptions.length})</option>
                {vidhanSabhaOptions.map((ac) => (
                  <option key={ac} value={ac}>
                    {ac}
                  </option>
                ))}
              </select>
            </div>

            {/* बूथ Filter */}
            <div className="lg:col-span-2">
              <label
                htmlFor="filter-booth"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                बूथ
              </label>
              <select
                id="filter-booth"
                value={selectedBooth}
                onChange={(e) => setSelectedBooth(e.target.value)}
                className="w-full h-11 md:h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              >
                <option value="ALL">All बूथ ({boothOptions.length})</option>
                {boothOptions.map((booth) => (
                  <option key={booth} value={booth}>
                    Booth {booth}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="sm:col-span-2 lg:col-span-5">
              <label
                htmlFor="filter-search"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Search Name, EHRMS, Mobile, Designation or School
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="filter-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search कर्मचारी का नाम, EHRMS कोड, पदनाम..."
                  className="w-full h-11 md:h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            </div>

            {/* Reset Button */}
            <div className="lg:col-span-2 flex justify-start lg:justify-end">
              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilter}
                className="w-full lg:w-auto h-11 md:h-10 inline-flex items-center justify-center gap-2 px-4 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Unboxed summary metadata + desktop Cards/Table view toggle */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 tabular-nums">
            <div className="flex flex-wrap items-center gap-y-1">
              <span>Data: {filteredDataRows.length} rows</span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>List: {filteredListRows.length} rows</span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>Assemblies: {vidhanSabhaOptions.length}</span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>Booths: {boothOptions.length}</span>
              {dataset.fetchedAt && (
                <>
                  <span aria-hidden="true" className="mx-2">
                    ·
                  </span>
                  <span>
                    Updated {new Date(dataset.fetchedAt).toLocaleTimeString()}
                  </span>
                </>
              )}
            </div>

            <div
              role="group"
              aria-label="Layout mode"
              className="hidden md:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('cards')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layoutMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layoutMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </section>

        {/* Two Sheets: Data and List */}
        <div className="space-y-6">
          {(viewMode === 'both' || viewMode === 'data') && (
            <SheetTable
              title='Table 1 — "Data" Sheet'
              sheetName={SHEET_NAMES.DATA}
              rows={filteredDataRows}
              totalRows={dataset.dataRows.length}
              loading={loading}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              hasActiveFilter={hasActiveFilter}
              onResetFilters={handleResetFilters}
              configured={configured}
              layoutMode={layoutMode}
            />
          )}

          {(viewMode === 'both' || viewMode === 'list') && (
            <SheetTable
              title='Table 2 — "List" Sheet'
              sheetName={SHEET_NAMES.LIST}
              rows={filteredListRows}
              totalRows={dataset.listRows.length}
              loading={loading}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              hasActiveFilter={hasActiveFilter}
              onResetFilters={handleResetFilters}
              configured={configured}
              layoutMode={layoutMode}
            />
          )}
        </div>
      </main>

      <SetupGuideModal open={setupModalOpen} onClose={() => setSetupModalOpen(false)} />
    </div>
  );
}
