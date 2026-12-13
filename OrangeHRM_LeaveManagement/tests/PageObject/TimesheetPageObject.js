const BaseClass = require('../BaseClass/BaseClass');

class TimesheetPageObject extends BaseClass {
  constructor(page) {
    super(page);

    this.usernameInput = this.page.locator('input[name="username"], #txtUsername').first();
    this.passwordInput = this.page.locator('input[name="password"], #txtPassword').first();
    this.loginButton = this.page.locator('button[type="submit"]').first();
    this.timeTrackingMenu = this.page.getByText('Time Tracking', { exact: true }).first();
    this.myTimesheetsMenu = this.page.getByText('My Timesheets', { exact: true }).first();
    this.timesheetFrame = this.page.frameLocator('iframe[name="noncoreIframe"]');
    this.timesheetBody = this.timesheetFrame.locator('body');
  }
}

module.exports = TimesheetPageObject;
