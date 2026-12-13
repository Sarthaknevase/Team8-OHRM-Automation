const { expect } = require('@playwright/test');
const AssignLeavePageObject = require('../PageObject/AssignLeavePageObject');

class AssignLeavePageAction extends AssignLeavePageObject {
  constructor(page) {
    super(page);
  }

  async login(username, password) {
    await this.usernameInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.typeSlowly(this.usernameInput, username);
    await this.typeSlowly(this.passwordInput, password);
    await this.loginButton.click();
    await expect(this.page).toHaveURL(/\/client\//, { timeout: 45000 });
  }

  async navigateToAssignLeave() {
    await expect(this.leaveMenu).toBeVisible({ timeout: 30000 });
    await this.leaveMenu.click();
 
    await expect(this.assignLeaveTab).toBeVisible({ timeout: 30000 });
    await this.assignLeaveTab.click();
    await expect(this.page).toHaveURL(/#\/leave\/assign/, { timeout: 30000 });
    await expect(this.assignButton).toBeVisible({ timeout: 30000 });
  }

  async typeEmployeeName(name) {
    await this.employeeNameInput.waitFor({ state: 'visible', timeout: 15000 }); 
    await this.typeSlowly(this.employeeNameInput, name);
  }

  async typeSlowly(input, value) {
    await input.fill('');
    await input.pressSequentially(value, { delay: 100 });
  }

  async selectFirstValidEmployee(searchHint = 'a') {
    await this.typeEmployeeName(searchHint);
    await this.employeeSuggestion.waitFor({ state: 'visible', timeout: 15000 });
    await this.employeeSuggestion.click();
  }

  async formatDateForInput(dateInput, isoDate) {
    const placeholder = (await dateInput.getAttribute('placeholder')) || 'yyyy-mm-dd';
    const [year, month, day] = isoDate.split('-');
    return placeholder.toLowerCase().startsWith('yyyy-dd-mm')
      ? `${year}-${day}-${month}`
      : `${year}-${month}-${day}`;
  }

  async enterDate(dateInput, isoDate) {
    const formatted = await this.formatDateForInput(dateInput, isoDate);
    await dateInput.click();
    await dateInput.press('Control+A');
    await dateInput.fill(formatted);
    await dateInput.press('Tab');
  }

  async enterFromAndToDate(fromIsoDate, toIsoDate) {
    await this.enterDate(this.fromDateInput, fromIsoDate);
    await this.enterDate(this.toDateInput, toIsoDate);
  }

  async clearToDate() {
    await this.toDateInput.click();
    await this.toDateInput.press('Control+A');
    await this.toDateInput.press('Backspace');
    await this.toDateInput.press('Tab');
  }

  async clickAssign() {
    await this.assignButton.waitFor({ state: 'visible', timeout: 20000 });
    await this.assignButton.click();
  }

  async leaveMandatoryFieldsEmpty() {
    await this.employeeNameInput.fill('');
    await this.fromDateInput.fill('');
    await this.toDateInput.fill('');
  }

  async enterFromDateLeavingToDateEmpty(fromDate) {
    await this.enterDate(this.fromDateInput, fromDate);
    await this.clearToDate();
  }

  async assertRequiredValidationMessage() {
    await expect(this.requiredErrorMessages.first()).toBeVisible({ timeout: 10000 });
  }

  async assertInvalidEmployeeNameMessage() {
    await expect(this.invalidErrorMessage).toBeVisible({ timeout: 10000 });
  }

  async assertFromDateDisplayed(date) {
    await expect(this.fromDateInput).toHaveValue(new RegExp(this.formatDateForAssertion(date)));
  }

  async assertToDateDisplayed(date) {
    await expect(this.toDateInput).toHaveValue(new RegExp(this.formatDateForAssertion(date)));
  }

  async assertBothDatesDisplayed(date) {
    const expectedValue = new RegExp(this.formatDateForAssertion(date));
    await expect(this.fromDateInput).toHaveValue(expectedValue);
    await expect(this.toDateInput).toHaveValue(expectedValue);
  }

  formatDateForAssertion(date) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const [year, month, day] = date.split('-');
    return `${day} ${monthNames[Number(month) - 1]} ${year}`;
  }
}

module.exports = AssignLeavePageAction;
