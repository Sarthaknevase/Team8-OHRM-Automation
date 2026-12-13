const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const AssignLeaveScenario02PageAction = require('../../tests/PageAction/TS_AssignLeave_02PageAction');

Given('the user is authenticated and opens Assign Leave for TS_AssignLeave_02', async function () {
  this.assignLeaveScenario02 = new AssignLeaveScenario02PageAction(this.page);
  await this.assignLeaveScenario02.openApp();
  await this.assignLeaveScenario02.login(
    process.env.ORANGEHRM_USERNAME,
    process.env.ORANGEHRM_PASSWORD,
  );
  await this.assignLeaveScenario02.navigateToAssignLeave();
});

When('the user searches each Employee Name prefix and sees matching suggestions:', async function (dataTable) {
  const searchPrefixes = dataTable.hashes().map((row) => row['Search Prefix']);

  for (const searchPrefix of searchPrefixes) {
    await this.assignLeaveScenario02.typeEmployeePrefix(searchPrefix);
    await this.assignLeaveScenario02.waitForMatchingEmployeeHint(searchPrefix);
  }
});

When('the user selects {string} from Employee Name hints', async function (employeeName) {
  await this.assignLeaveScenario02.selectEmployeeFromHints(employeeName);
});

Then('the available Leave Type options should include:', async function (dataTable) {
  await expect(this.assignLeaveScenario02.leaveTypeOptions.first()).toBeVisible({ timeout: 15000 });
  const actualTypes = await this.assignLeaveScenario02.leaveTypeOptions.allInnerTexts();
  const expectedTypes = dataTable.hashes().map((row) => row['Leave Type']);

  for (const expected of expectedTypes) {
    expect(actualTypes.some((item) => item.includes(expected))).toBeTruthy();
  }
});

Then('selecting each Leave Type parameter should dynamically update the Leave Balance:', async function (dataTable) {
  const leaveTypes = dataTable.hashes().map((row) => row['Leave Type']);

  for (const leaveType of leaveTypes) {
    await this.assignLeaveScenario02.selectLeaveType(leaveType);
    const currentBalance = await this.assignLeaveScenario02.getLeaveTypeBalance(leaveType);
    expect(currentBalance).toMatch(/\d+(\.\d+)?d?/);
  }
});

Then("the Leave Balance should match each employee's entitlement:", async function (dataTable) {
  const employeeEntitlements = dataTable.hashes();

  for (const entitlement of employeeEntitlements) {
    await this.assignLeaveScenario02.selectEmployeeFromHints(entitlement['Employee Name']);
    await this.assignLeaveScenario02.selectLeaveType(entitlement['Leave Type']);
    const expectedBalance = entitlement['Expected Balance'].replace(/d$/i, '');
    expect(await this.assignLeaveScenario02.getLeaveTypeBalance(entitlement['Leave Type']))
      .toBe(expectedBalance);
  }
});

Then('the {string} link should be visible', async function (linkText) {
  if (linkText === 'View Leave Balance') {
    await expect(this.assignLeaveScenario02.viewLeaveBalanceLink).toBeVisible();
  }
});

Given('the Leave Balance field is visible', async function () {
  await expect(this.assignLeaveScenario02.leaveTypeOptions.first()).toBeVisible({ timeout: 15000 });
});

When('the user selects {string} Leave Type', async function (leaveType) {
  await this.assignLeaveScenario02.selectLeaveType(leaveType);
});

When('the user clears the Employee Name text box', async function () {
  await this.assignLeaveScenario02.clearEmployeeName();
});

Then('the Leave Type and Leave Balance fields should reset and hide cleanly', async function () {
  await expect(this.assignLeaveScenario02.employeeNameInput).toHaveValue('');
  await expect(this.assignLeaveScenario02.leaveTypeOptions.first()).toBeHidden();
});

Given('the user enters a multi-day date range from {string} to {string}', async function (fromDate, toDate) {
  await this.assignLeaveScenario02.setDateRange(fromDate, toDate);
});

Then('each Partial Days option should render its Duration sub-dropdown:', async function (dataTable) {
  const partialDaysOptions = dataTable.hashes().map((row) => row['Partial Days']);

  for (const partialDaysOption of partialDaysOptions) {
    await this.assignLeaveScenario02.selectPartialDays(partialDaysOption);
    await expect(this.assignLeaveScenario02.durationSubDropdown.first()).toBeVisible();
  }
});
