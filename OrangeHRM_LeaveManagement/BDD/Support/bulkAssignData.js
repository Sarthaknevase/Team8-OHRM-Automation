const path = require('path');
const ExcelJS = require('exceljs');

const workbookPath = path.resolve(__dirname, '../data/BulkAssign/TC_BulkAssign_06.xlsx');
const overflowMessage = 'Should not exceed 250 characters';

function expandFeatureComment(value) {
  const repeatMatch = String(value).match(/^repeat:([A-Za-z0-9]):(\d+)$/);
  if (!repeatMatch) {
    return String(value);
  }

  return repeatMatch[1].repeat(Number(repeatMatch[2]));
}

function validateCommentCases(cases, source) {
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error(`${source} must contain at least one comment test case.`);
  }

  return cases.map((testCase, index) => {
    const name = String(testCase.name || '').trim();
    const comment = String(testCase.comment || '');
    const expectedLength = Number(testCase.expectedLength);
    const expectedError = String(testCase.expectedError || '').trim();

    if (!name) {
      throw new Error(`${source} row ${index + 1} must have a case name.`);
    }
    if (!Number.isInteger(expectedLength) || expectedLength < 1) {
      throw new Error(`${source} row ${index + 1} must have a positive integer length.`);
    }
    if (comment.length !== expectedLength) {
      throw new Error(
        `${source} row ${index + 1} has ${comment.length} characters; expected ${expectedLength}.`,
      );
    }
    if (expectedLength <= 250 && expectedError) {
      throw new Error(`${source} row ${index + 1} must not expect an error at or below 250 characters.`);
    }
    if (expectedLength > 250 && expectedError !== overflowMessage) {
      throw new Error(`${source} row ${index + 1} must expect "${overflowMessage}".`);
    }

    return { name, comment, expectedLength, expectedError };
  });
}

function parseFeatureCommentCases(rows) {
  const cases = rows.map((row) => ({
    name: row.case,
    comment: expandFeatureComment(row.comment),
    expectedLength: row.expectedLength,
    expectedError: row.expectedError,
  }));
  return validateCommentCases(cases, 'Feature data table');
}

async function loadExcelCommentCases() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(workbookPath);
  const worksheet = workbook.getWorksheet('CommentCases');

  if (!worksheet) {
    throw new Error('The Bulk Assign Excel workbook must contain a CommentCases worksheet.');
  }

  const headers = worksheet.getRow(1).values.slice(1).map((value) => String(value).trim());
  if (headers.join('|') !== 'case|comment|expectedLength|expectedError') {
    throw new Error(
      'The CommentCases worksheet must have case, comment, expectedLength, and expectedError columns.',
    );
  }

  const cases = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      cases.push({
        name: row.getCell(1).text,
        comment: row.getCell(2).text,
        expectedLength: row.getCell(3).value,
        expectedError: row.getCell(4).text,
      });
    }
  });

  return validateCommentCases(cases, 'Excel data');
}

module.exports = { loadExcelCommentCases, parseFeatureCommentCases };
