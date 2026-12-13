const BaseClass = require('../BaseClass/BaseClass');

class AssignLeavePageObject extends BaseClass {
  constructor(page) {
    super(page);

    // 1. CSS Selectors (attribute & class selectors)
    this.usernameInput = this.page.locator('input[name="username"], #txtUsername').first();
    this.loginButton = this.page.locator('button[type="submit"]').first();
    this.employeeSuggestion = this.page
      .locator('.oxd-autocomplete-option')
      .filter({ hasNotText: 'Searching' })
      .first();
    // 2. XPath Locators
    this.passwordInput = this.page.locator('input[name="password"], #txtPassword').first();
    this.fromDateInput = this.page.locator('(//div[contains(@class,"oxd-date-input")]//input)[1]');
    this.toDateInput = this.page.locator('(//div[contains(@class,"oxd-date-input")]//input)[2]');

    // 3. Playwright getByRole() Locators
    this.leaveMenu = this.page.locator('a.main-menu-item-1[href="#/leave/view_leave_list"]:visible').first();
    this.assignButton = this.page.getByRole('button', { name: 'Assign' }).first();

    // 4. Playwright getByPlaceholder() Locator
    this.employeeNameInput = this.page.getByPlaceholder('Type for hints...').first();

    // 5. Playwright getByText() Locators
    this.assignLeaveTab = this.page.locator('a[href="#/leave/assign"]:visible').first();
    this.requiredErrorMessages = this.page.getByText('Required', { exact: true });
    this.invalidErrorMessage = this.page.getByText('Invalid', { exact: true }).first();
  }
}

module.exports = AssignLeavePageObject;
