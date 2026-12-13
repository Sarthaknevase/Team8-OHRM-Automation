const BaseClass = require('../BaseClass/BaseClass');

class BulkAssign03PageObject extends BaseClass {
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
    this.subunitSelect = this.page.locator('#subunit');
    this.locationSelect = this.page.locator('#location');
    this.assignButton = this.page.locator('#content button[type="submit"]');
    this.successMessage = this.page.getByText(/Successfully Assigned/i).first();
    this.insufficientBalanceWarning = this.page.getByText(
      /insufficient.*balance|balance.*insufficient|balance.*not sufficient|exceeds?.*balance|balance.*exceed/i,
    );
    this.overlapWarning = this.page.getByText(
      /overlap|conflict|already.*leave|leave.*already|scheduled.*leave/i,
    );

    this.leaveListSearchButton = this.page
      .locator('#content button')
      .filter({ hasText: /SEARCH/i })
      .first();
    this.leaveListRows = this.page.locator('#content table tbody tr');
  }
}

module.exports = BulkAssign03PageObject;
