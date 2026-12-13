const { Given, Then } = require('@cucumber/cucumber');
const TimesheetPageAction = require('../../tests/PageAction/TimesheetPageAction');

Given(
  'the user is logged in and is on the My Timesheets page',
  { timeout: 180000 },
  async function () {
    this.timesheet = new TimesheetPageAction(this.page);
    await this.timesheet.openMyTimesheets();
  },
);

Then(
  'the selected week should be 07 Dec 2026 to 13 Dec 2026 with Submitted status',
  async function () {
    await this.timesheet.verifySelectedWeekAndStatus();
  },
);

Then(
  'the timesheet should show the expected project and activity',
  async function () {
    await this.timesheet.verifyProjectAndActivity();
  },
);

Then(
  'the daily hours and weekly total should match the timesheet data',
  async function () {
    await this.timesheet.verifyDailyHoursAndWeeklyTotal();
  },
);

Then(
  'Saturday and Sunday should be marked as weekends with zero hours',
  async function () {
    await this.timesheet.verifyWeekendIndicatorsAndHours();
  },
);

Then(
  'the submission audit history should show the expected performer and date',
  async function () {
    await this.timesheet.verifySubmissionAuditHistory();
  },
);
