const { expect } = require('@playwright/test');
const AssignLeavePageAction = require('./AssignLeavePageAction');

class AssignLeaveScenario02PageAction extends AssignLeavePageAction {
  constructor(page) {
    super(page);
    this.autoCompleteOptions = page.locator('[role="listbox"] [role="option"]');
    this.leaveTypeOptions = page.locator('.tile-card');
    this.viewLeaveBalanceLink = page.getByRole('link', { name: /view leave balance/i });
    this.fromDateInput = page.locator('[id="leave.assign_fromDate"]');
    this.toDateInput = page.locator('[id="leave.assign_toDate"]');
    this.durationSubDropdown = page.locator(
      '[id="leave.assign_startDayDuration"], [id="leave.assign_endDayDuration"]',
    );
  }

  async typeEmployeePrefix(prefix) {
    await this.employeeNameInput.click();
    await this.employeeNameInput.fill(prefix);
  }

  async waitForMatchingEmployeeHint(searchText) {
    const option = this.autoCompleteOptions.filter({ hasText: searchText }).first();
    await expect(option).toBeVisible({ timeout: 15000 });
    return option;
  }

  async selectEmployeeFromHints(employeeName) {
    await this.typeEmployeePrefix(employeeName.slice(0, 3));
    const option = await this.waitForMatchingEmployeeHint(employeeName);
    await option.click();
  }

  async selectLeaveType(leaveTypeName) {
    const option = this.leaveTypeOptions.filter({ hasText: leaveTypeName }).first();
    await expect(option).toBeVisible({ timeout: 30000 });
    await option.click();
  }

  async getLeaveTypeBalance(leaveTypeName) {
    const option = this.leaveTypeOptions.filter({ hasText: leaveTypeName }).first();
    await expect(option).toBeVisible({ timeout: 30000 });
    const balance = (await option.innerText()).match(/(\d+(?:\.\d+)?)\s*\(Balance Days\)/i);

    if (!balance) {
      throw new Error(`Could not read the balance for leave type "${leaveTypeName}".`);
    }

    return balance[1];
  }

  async setDateRange(fromDate, toDate) {
    const formatDate = (value) => {
      const [year, month, day] = value.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      const weekday = date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      const monthName = date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      return `${weekday}, ${String(day).padStart(2, '0')} ${monthName} ${year}`;
    };

    const fillDate = async (input, value) => {
      await input.click();
      await input.press('Control+A');
      await input.press('Backspace');
      await input.pressSequentially(value);
      await input.press('Tab');
    };

    await fillDate(this.fromDateInput, formatDate(fromDate));
    await fillDate(this.toDateInput, formatDate(toDate));
  }

  async selectPartialDays(optionText) {
    const option = this.page.getByText(optionText, { exact: true });
    await expect(option).toBeVisible();
    await option.click();
  }
}

module.exports = AssignLeaveScenario02PageAction;
