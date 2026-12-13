const { Given, When, Then } = require('@cucumber/cucumber');
const BulkAssign03PageAction = require('../../tests/PageAction/BulkAssign03PageAction');
const { loadHolidayCases } = require('../Support/bulkAssign03Data');

Given(
  'the user is logged in and is on the Bulk Assign Leave page for TS_BulkAssign_03',
  { timeout: 180000 },
  async function () {
    this.bulkAssign03 = new BulkAssign03PageAction(this.page);
    await this.bulkAssign03.openBulkAssignPage();
  },
);

When(
  'the user assigns Annual Leave to the Administration group using a fresh date',
  { timeout: 120000 },
  async function () {
    const assignmentDate = this.bulkAssign03.getFreshFutureDate(125, 130);
    this.bulkAssign03ExpectedEmployees = await this.bulkAssign03.assignToAdministrationGroup({
      fromDate: assignmentDate,
      toDate: assignmentDate,
    });
    this.bulkAssign03AssignmentDate = assignmentDate;
  },
);

Then(
  'all matched employees should have Leave List entries for the fresh date',
  { timeout: 120000 },
  async function () {
    await this.bulkAssign03.assertLeaveListEntries(
      this.bulkAssign03AssignmentDate,
      this.bulkAssign03AssignmentDate,
      this.bulkAssign03ExpectedEmployees,
    );
  },
);

When(
  'the user assigns Annual Leave with a unique comment for TC_BulkAssign_14',
  { timeout: 120000 },
  async function () {
    const date = this.bulkAssign03.getFreshFutureDate(166, 170);
    const uniqueComment = `Automation leave check ${Date.now()}`;
    this.bulkAssign03ExpectedEmployees = await this.bulkAssign03.assignToAdministrationGroup({
      fromDate: date,
      toDate: date,
      comment: uniqueComment,
    });
    this.bulkAssign03Comment = uniqueComment;
    this.bulkAssign03CommentDate = date;
  },
);

Then(
  'the comment should be present on the corresponding Leave List entries',
  { timeout: 120000 },
  async function () {
    await this.bulkAssign03.assertCommentInLeaveList(
      this.bulkAssign03CommentDate,
      this.bulkAssign03Comment,
      this.bulkAssign03ExpectedEmployees,
    );
  },
);

When(
  'the user loads and applies the holiday date cases from {word}',
  { timeout: 240000 },
  async function (source) {
    this.bulkAssign03HolidayCases = await loadHolidayCases(source);
    this.bulkAssign03ExpectedDurations = await this.bulkAssign03.applyHolidayCases(
      this.bulkAssign03HolidayCases,
    );
  },
);

Then(
  'the Leave List durations should match the {word} working-day expectations',
  { timeout: 120000 },
  async function (source) {
    await this.bulkAssign03.assertHolidayCaseResults(
      this.bulkAssign03HolidayCases,
      this.bulkAssign03ExpectedDurations,
      source,
    );
  },
);

When(
  'the user submits a 45-day Annual Leave assignment for the Administration group',
  async function () {
    await this.bulkAssign03.submitInsufficientBalanceCase();
  },
);

Then(
  'a warning should identify employees with insufficient leave balance',
  async function () {
    await this.bulkAssign03.assertInsufficientBalanceWarning();
  },
);

When(
  'the user retries an Annual Leave assignment using a fresh date',
  { timeout: 120000 },
  async function () {
    await this.bulkAssign03.submitOverlappingAssignment(
      this.bulkAssign03.getFreshFutureDate(255, 260),
    );
  },
);

Then(
  'the overlapping leave should be flagged without confirming the batch',
  async function () {
    await this.bulkAssign03.assertOverlapWarning();
  },
);

When(
  'the user completes a valid Annual Leave assignment for TC_BulkAssign_18',
  { timeout: 120000 },
  async function () {
    await this.bulkAssign03.submitResetCase(this.bulkAssign03.getFreshFutureDate(210, 215));
  },
);

Then(
  'the Bulk Assign form should return to its default state',
  { timeout: 120000 },
  async function () {
    await this.bulkAssign03.assertFormReset();
  },
);
