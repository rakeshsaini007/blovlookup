import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';

const APPS_SCRIPT_CODE_GS = `function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetParam = e && e.parameter && e.parameter.sheet;

  function sheetToObjects(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    var values = sheet.getDataRange().getDisplayValues();
    if (values.length < 2) return [];
    var headers = values[0].map(function (h) {
      return String(h).replace(/\\s+/g, ' ').trim();
    });
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var hasValue = row.some(function (cell) {
        return String(cell).trim() !== '';
      });
      if (!hasValue) continue;
      var obj = {};
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j]] = row[j] !== undefined ? String(row[j]).trim() : '';
      }
      rows.push(obj);
    }
    return rows;
  }

  var payload;
  if (sheetParam === 'Data' || sheetParam === 'List') {
    payload = { rows: sheetToObjects(sheetParam) };
  } else {
    payload = {
      Data: sheetToObjects('Data'),
      List: sheetToObjects('List')
    };
  }

  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}`;

interface SetupGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SetupGuideModal({ open, onClose }: SetupGuideModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 id="setup-modal-title" className="text-base font-semibold text-slate-900">
            Google Apps Script Setup
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
            <li>
              In your Google Sheet, open <span className="font-medium text-slate-900">Extensions → Apps Script</span> and paste only the <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">Code.gs</code> script below.
            </li>
            <li>
              Click <span className="font-medium text-slate-900">Deploy → New deployment → Web app</span> with <span className="font-medium text-slate-900">Who has access: Anyone</span>.
            </li>
            <li>
              Copy the Web App URL and paste it into{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                src/config/appsScript.ts
              </code>{' '}
              inside{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                GOOGLE_APPS_SCRIPT_URL
              </code>
              .
            </li>
          </ol>

          <div className="border border-slate-200 rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200">
              <span className="text-xs font-mono text-slate-600">Code.gs</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Script</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 text-xs font-mono text-slate-800 bg-white overflow-x-auto leading-relaxed">
              {APPS_SCRIPT_CODE_GS}
            </pre>
          </div>
        </div>

        <div className="flex justify-end px-5 py-3.5 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
