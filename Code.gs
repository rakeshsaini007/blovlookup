function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetParam = e && e.parameter && e.parameter.sheet;

  function sheetToObjects(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    var values = sheet.getDataRange().getDisplayValues();
    if (values.length < 2) return [];
    var headers = values[0].map(function (h) {
      return String(h).replace(/\s+/g, ' ').trim();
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
}
