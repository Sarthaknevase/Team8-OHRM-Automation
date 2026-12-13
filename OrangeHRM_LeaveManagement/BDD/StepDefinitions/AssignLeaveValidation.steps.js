const { Given, When, Then } = require('@cucumber/cucumber');
const AssignLeavePageAction = require('../../tests/PageAction/AssignLeavePageAction');

Given('the user is logged in as an HR Manager and is on the Assign Leave page', async function () {
  this.action = new AssignLeavePageAction(this.page);
  await this.action.openApp();

  const username = process.env.ORANGEHRM_USERNAME;
  const password = process.env.ORANGEHRM_PASSWORD;
  await this.action.login(username, password);
  await this.action.navigateToAssignLeave();
});

When('the user leaves all mandatory fields empty', async function () {
  await this.action.leaveMandatoryFieldsEmpty();
});

When('clicks on the Assign button', async function () {
  await this.action.clickAssign();
});

Then('the system should display required field validation messages', async function () {
  await this.action.assertRequiredValidationMessage();``
});

When('the user enters an invalid employee name {string}', async function (employeeName) {
  await this.action.typeEmployeeName(employeeName);
});

When('enters From Date {string} and To Date {string}', async function (fromDate, toDate) {
  await this.action.enterFromAndToDate(fromDate, toDate);
});

Then('the system should display an invalid employee name message', async function () {
  await this.action.assertInvalidEmployeeNameMessage();
});

When('the user selects a valid employee', async function () {
  await this.action.selectFirstValidEmployee();
});

When('clicks on the Assign button without entering dates', async function () {
  await this.action.clickAssign();
});

When('enters From Date {string} while leaving To Date empty', async function (fromDate) {
  await this.action.enterFromDateLeavingToDateEmpty(fromDate);
});

Then('the system should display a required validation message', async function () {
  await this.action.assertRequiredValidationMessage();
});

Then('the From Date field should display {string}', async function (date) {
  await this.action.assertFromDateDisplayed(date);
});

Then('the To Date field should display {string}', async function (date) {
  await this.action.assertToDateDisplayed(date);
});

Then('both date fields should display {string}', async function (date) {
  await this.action.assertBothDatesDisplayed(date);
});
