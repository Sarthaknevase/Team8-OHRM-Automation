const fs = require('fs');
const path = require('path');

const dataDirectory = path.resolve(__dirname, '../data/BulkAssign');

function validateHolidayCases(cases, source) {
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error(`${source} must contain at least one holiday date case.`);
  }

  return cases.map((testCase, index) => {
    const name = String(testCase.name || '').trim();
    const fromDate = String(testCase.fromDate || '').trim();
    const toDate = String(testCase.toDate || '').trim();
    const expectedWorkingDays = Number(testCase.expectedWorkingDays);

    if (!name) {
      throw new Error(`${source} row ${index + 1} must have a case name.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
      throw new Error(`${source} row ${index + 1} must use YYYY-MM-DD dates.`);
    }
    if (fromDate > toDate) {
      throw new Error(`${source} row ${index + 1} has a From Date later than its To Date.`);
    }
    if (!Number.isInteger(expectedWorkingDays) || expectedWorkingDays < 0) {
      throw new Error(`${source} row ${index + 1} must have a non-negative integer working-day count.`);
    }

    return { name, fromDate, toDate, expectedWorkingDays };
  });
}

function parseCsvRow(line) {
  const fields = [];
  let value = '';
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && insideQuotes) {
      value += '"';
      index += 1;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === ',' && !insideQuotes) {
      fields.push(value.trim());
      value = '';
    } else {
      value += character;
    }
  }

  if (insideQuotes) {
    throw new Error('CSV holiday data contains an unterminated quoted field.');
  }
  fields.push(value.trim());
  return fields;
}

function loadCsvCases() {
  const filePath = path.join(dataDirectory, 'TC_BulkAssign_15.csv');
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) {
    throw new Error('CSV holiday data must contain a header and at least one case.');
  }

  const headers = parseCsvRow(lines[0]);
  if (headers.join('|') !== 'name|fromDate|toDate|expectedWorkingDays') {
    throw new Error('CSV holiday data has an invalid header row.');
  }

  const cases = lines.slice(1).map((line, index) => {
    const values = parseCsvRow(line);
    if (values.length !== headers.length) {
      throw new Error(`CSV holiday data row ${index + 2} has an unexpected number of columns.`);
    }
    return {
      name: values[0],
      fromDate: values[1],
      toDate: values[2],
      expectedWorkingDays: values[3],
    };
  });

  return validateHolidayCases(cases, 'CSV holiday data');
}

function loadJsonCases() {
  const filePath = path.join(dataDirectory, 'TC_BulkAssign_15.json');
  const cases = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return validateHolidayCases(cases, 'JSON holiday data');
}

async function loadHolidayCases(source) {
  switch (source.toLowerCase()) {
    case 'csv':
      return loadCsvCases();
    case 'json':
      return loadJsonCases();
    default:
      throw new Error(`Unsupported Bulk Assign data source "${source}".`);
  }
}

module.exports = { loadHolidayCases };
