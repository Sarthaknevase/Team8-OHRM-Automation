const BaseClass = require('../BaseClass/BaseClass');

class AttendanceSheetPageObject extends BaseClass {
  constructor(page) {
    super(page);

    this.usernameInput = this.page.locator('input[name="username"], #txtUsername').first();
    this.passwordInput = this.page.locator('input[name="password"], #txtPassword').first();
    this.loginButton = this.page.locator('button[type="submit"]').first();
    this.attendanceMenu = this.page.getByText('Attendance', { exact: true }).first();
    this.table = this.page.locator('table.classic-table.report-results:visible').first();
    this.dataTable = this.page.locator('#pim_report_table:visible');
  }
}

module.exports = AttendanceSheetPageObject;
