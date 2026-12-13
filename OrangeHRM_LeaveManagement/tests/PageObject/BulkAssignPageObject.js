const BaseClass = require('../BaseClass/BaseClass');

class BulkAssignPageObject extends BaseClass {
  constructor(page) {
    super(page);

    this.usernameInput = this.page.locator('input[name="username"], #txtUsername').first();
    this.passwordInput = this.page.locator('input[name="password"], #txtPassword').first();
    this.loginButton = this.page.locator('button[type="submit"]').first();
    this.leaveMenu = this.page.locator(
      'a.main-menu-item-1[href="#/leave/view_leave_list"]:visible',
    ).first();
    this.bulkAssignTab = this.page.locator('a[href="#/leave/bulk-assign"]:visible').first();

    this.leaveTypeSelect = this.page.locator('#leaveType');
    this.fromDateInput = this.page.locator('#from');
    this.toDateInput = this.page.locator('#to');
    this.commentInput = this.page.locator('#comment');
    this.assignButton = this.page.locator('#content button[type="submit"]');

    this.dateRangeError = this.page.getByText(/From date should be before to date/i);
    this.commentLimitError = this.page.getByText(
      'Should not exceed 250 characters',
      { exact: true },
    );
  }
}

module.exports = BulkAssignPageObject;
