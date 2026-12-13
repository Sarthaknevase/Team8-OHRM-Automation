const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const dataDirectory = path.resolve(__dirname, '../data/AttendanceSheet');
const allowedOptionalColumns = new Set([
  'Display Leave Types',
  'Display Total Adjusted Break Time',
]);

function validateOptionalColumns(cases, source) {
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error(`${source} must contain at least one optional column.`);
  }

  const labels = cases.map((testCase, index) => {
    const label = String(testCase.label || '').trim();
    if (!allowedOptionalColumns.has(label)) {
      throw new Error(`${source} row ${index + 1} has unsupported optional column "${label}".`);
    }
    return label;
  });

  if (new Set(labels).size !== labels.length) {
    throw new Error(`${source} must not list an optional column more than once.`);
  }

  return labels;
}

function parseCsvRow(line) {
  const fields = [];
  let field = '';
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && insideQuotes) {
      field += '"';
      index += 1;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === ',' && !insideQuotes) {
      fields.push(field.trim());
      field = '';
    } else {
      field += character;
    }
  }

  if (insideQuotes) {
    throw new Error('CSV test data contains an unterminated quoted field.');
  }
  fields.push(field.trim());
  return fields;
}

async function loadExcelColumns() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path.join(dataDirectory, 'TC_AttendanceSheet_12.xlsx'));
  const worksheet = workbook.getWorksheet('OptionalColumns');

  if (!worksheet) {
    throw new Error('The Excel test data must contain an OptionalColumns worksheet.');
  }

  const headers = worksheet.getRow(1).values.slice(1).map((value) => String(value).trim());
  if (headers[0] !== 'label') {
    throw new Error('The Excel OptionalColumns worksheet must have a label header.');
  }

  const cases = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      cases.push({ label: row.getCell(1).text });
    }
  });
  return validateOptionalColumns(cases, 'Excel test data');
}

function loadJsonColumns() {
  const filePath = path.join(dataDirectory, 'TC_AttendanceSheet_12.json');
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return validateOptionalColumns(parsed, 'JSON test data');
}

function loadCsvColumns() {
  const filePath = path.join(dataDirectory, 'TC_AttendanceSheet_12.csv');
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) {
    throw new Error('CSV test data must contain a header and at least one optional column.');
  }

  const headers = parseCsvRow(lines[0]);
  if (headers[0] !== 'label') {
    throw new Error('The CSV test data must have a label header.');
  }

  const cases = lines.slice(1).map((line) => ({ label: parseCsvRow(line)[0] }));
  return validateOptionalColumns(cases, 'CSV test data');
}

async function loadOptionalColumns(source) {
  switch (source.toLowerCase()) {
    case 'excel':
      return loadExcelColumns();
    case 'json':
      return loadJsonColumns();
    case 'csv':
      return loadCsvColumns();
    default:
      throw new Error(`Unsupported attendance sheet test-data source "${source}".`);
  }
}

module.exports = { loadOptionalColumns, validateOptionalColumns };
