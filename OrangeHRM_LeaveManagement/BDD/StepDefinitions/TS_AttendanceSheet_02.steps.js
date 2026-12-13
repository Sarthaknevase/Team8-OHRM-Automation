const { Given, When, Then } = require('@cucumber/cucumber');
const AttendanceSheetPageAction = require('../../tests/PageAction/AttendanceSheetPageAction');
const { loadOptionalColumns, validateOptionalColumns } = require('../Support/attendanceSheetData');

Given('the user is logged in and is on the Attendance Sheets page', async function () {
  this.attendanceSheet = new AttendanceSheetPageAction(this.page);
  await this.attendanceSheet.openAttendanceSheets();
});

When('the user selects the decimal time format', async function () {
  await this.attendanceSheet.selectDecimalTimeFormat();
});

Then('the time format should be HHh MMm for all time columns', async function () {
  await this.attendanceSheet.verifyDefaultTimeFormat();
});

Then(
  'Regular Time, Over Time, and Total Time should display decimal values',
  async function () {
    await this.attendanceSheet.verifyDecimalTimeValues();
  },
);

When('the user enables Display Leave Types', async function () {
  await this.attendanceSheet.prepareLeaveTypeBreakdown();
});

Then('leave type breakdown columns should be displayed', async function () {
  await this.attendanceSheet.verifyLeaveTypeColumns();
});

When('the user disables both optional columns', async function () {
  await this.attendanceSheet.disableBothOptionalColumns();
});

Then('the report should return to its base columns without layout break', async function () {
  await this.attendanceSheet.verifyBaseColumnsAfterOptionalColumnsAreDisabled();
});

When(
  'the user enables optional columns using {word} data',
  async function (source) {
    this.attendanceOptionalColumns = await loadOptionalColumns(source);
    await this.attendanceSheet.enableOptionalColumns(this.attendanceOptionalColumns);
  },
);

When(
  'the user enables all optional columns using this feature data table:',
  async function (dataTable) {
    this.attendanceOptionalColumns = validateOptionalColumns(
      dataTable.hashes(),
      'Feature data table',
    );
    await this.attendanceSheet.enableOptionalColumns(this.attendanceOptionalColumns);
  },
);

Then(
  'the attendance sheet should display report rows and scroll horizontally',
  async function () {
    await this.attendanceSheet.verifyOptionalColumnsAndHorizontalScroll(
      this.attendanceOptionalColumns,
    );
  },
);
