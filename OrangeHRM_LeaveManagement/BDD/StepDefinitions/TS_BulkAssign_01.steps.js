const { Given, When, Then } = require('@cucumber/cucumber');
const BulkAssignPageAction = require('../../tests/PageAction/BulkAssignPageAction');
const {
  loadExcelCommentCases,
  parseFeatureCommentCases,
} = require('../Support/bulkAssignData');

Given(
  'the user is logged in and is on the Bulk Assign Leave page',
  { timeout: 120000 },
  async function () {
    this.bulkAssign = new BulkAssignPageAction(this.page);
    await this.bulkAssign.openBulkAssignPage();
  },
);

When(
  'the user selects a valid Bulk Assign Leave Type without submitting',
  async function () {
    await this.bulkAssign.selectLeaveType('Annual leave');
  },
);

Then(
  'From Date and To Date should remain empty',
  async function () {
    await this.bulkAssign.assertDatesRemainEmpty();
  },
);

When(
  'the user selects a valid Bulk Assign Leave Type and enters From Date',
  async function () {
    await this.bulkAssign.selectLeaveType('Annual leave');
    await this.bulkAssign.enterFromDate(this.bulkAssign.getFutureDate(5));
  },
);

Then('To Date should default to From Date', async function () {
  await this.bulkAssign.assertToDateMatchesFromDate();
});

When(
  'the user enters a Bulk Assign date range with To Date before From Date',
  async function () {
    await this.bulkAssign.selectLeaveType('Annual leave');
    await this.bulkAssign.enterDateRange(
      this.bulkAssign.getFutureDate(5),
      this.bulkAssign.getFutureDate(1),
    );
    await this.bulkAssign.submitForm();
  },
);

Then(
  'the Bulk Assign date range validation should be displayed',
  async function () {
    await this.bulkAssign.assertDateRangeValidation();
  },
);

When(
  'the user loads comment cases from this feature data table:',
  async function (dataTable) {
    this.bulkAssignCommentCases = parseFeatureCommentCases(dataTable.hashes());
  },
);

When(
  'the user loads comment cases from the Bulk Assign Excel workbook',
  async function () {
    this.bulkAssignCommentCases = await loadExcelCommentCases();
  },
);

Then(
  'the comment field should enforce the 250-character limit',
  async function () {
    await this.bulkAssign.verifyCommentBoundaryCases(this.bulkAssignCommentCases);
  },
);
