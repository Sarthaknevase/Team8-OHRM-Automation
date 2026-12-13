const { expect } = require('@playwright/test');
const BulkAssignPageObject = require('../PageObject/BulkAssignPageObject');

class BulkAssignPageAction extends BulkAssignPageObject {
  async openBulkAssignPage() {
    if (!this.username || !this.password) {
      throw new Error('ORANGEHRM_USERNAME and ORANGEHRM_PASSWORD must be set in the project .env file.');
    }

    await this.page.goto(this.baseUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await this.usernameInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.usernameInput.fill(this.username);
    await this.passwordInput.fill(this.password);
    await this.loginButton.click();
    await this.page.waitForURL(/\/client\//, { timeout: 45000 });

    await this.leaveMenu.waitFor({ state: 'visible', timeout: 30000 });
    await this.leaveMenu.click();
    await this.bulkAssignTab.waitFor({ state: 'visible', timeout: 30000 });
    await this.bulkAssignTab.click();
    await this.page.waitForURL(/#\/leave\/bulk-assign/, { timeout: 30000 });

    await this.fromDateInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.toDateInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.commentInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.assignButton.waitFor({ state: 'visible', timeout: 60000 });
  }

  async submitForm() {
    await this.assignButton.click();
  }

  async assertDatesRemainEmpty() {
    await expect(this.fromDateInput).toHaveValue('');
    await expect(this.toDateInput).toHaveValue('');
  }

  async selectLeaveType(leaveType) {
    await this.selectDropdownOption(this.leaveTypeSelect, leaveType);
  }

  async selectDropdownOption(selectElement, optionLabel) {
    const dropdown = selectElement
      .locator('xpath=..')
      .locator('input.select-dropdown')
      .first();
    await expect(dropdown).toBeVisible({ timeout: 15000 });

    if ((await this.getDropdownValue(dropdown)) === optionLabel) {
      return;
    }

    await dropdown.click();
    const menuId = await dropdown.getAttribute('data-activates');
    if (!menuId) {
      throw new Error(`Could not find the dropdown menu for "${optionLabel}".`);
    }

    const option = this.page.locator(`#${menuId}`).getByText(optionLabel, { exact: true });
    await expect(option).toBeVisible({ timeout: 10000 });
    await option.click({ force: true });
    await expect.poll(() => this.getDropdownValue(dropdown), { timeout: 15000 })
      .toBe(optionLabel);
  }

  async getDropdownValue(dropdown) {
    return (await dropdown.inputValue()).replace(/\u00a0/g, ' ').trim();
  }

  async enterDate(dateInput, isoDate) {
    const [year, month, day] = isoDate.split('-');
    const date = new Date(Number(year), Number(month) - 1, Number(day), 12);
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dateValue = `${weekdays[date.getDay()]}, ${day} ${months[date.getMonth()]} ${year}`;

    await dateInput.click();
    await dateInput.press('Control+A');
    await dateInput.fill(dateValue);
    await expect(dateInput).toHaveValue(dateValue);
    await dateInput.press('Tab');
    await expect(dateInput).toHaveClass(/ng-valid-display-input-validity/);
    await this.page.keyboard.press('Escape');
    await expect(dateInput).toHaveValue(dateValue);
    await expect(dateInput).toHaveClass(/ng-valid-pattern/);
  }

  async enterFromDate(isoDate) {
    await this.enterDate(this.fromDateInput, isoDate);
  }

  async enterDateRange(fromDate, toDate) {
    await this.enterDate(this.fromDateInput, fromDate);
    await this.enterDate(this.toDateInput, toDate);
  }

  async assertToDateMatchesFromDate() {
    await expect(this.toDateInput).toHaveValue(await this.fromDateInput.inputValue());
  }

  getFutureDate(daysFromToday) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async assertDateRangeValidation() {
    await expect(this.dateRangeError).toBeVisible({ timeout: 15000 });
  }

  async verifyCommentBoundaryCases(cases) {
    if (!Array.isArray(cases) || cases.length === 0) {
      throw new Error('Bulk Assign comment data must contain at least one case.');
    }

    for (const testCase of cases) {
      await this.commentInput.fill(testCase.comment);
      await expect(this.commentInput).toHaveValue(testCase.comment);
      expect(testCase.comment.length, `${testCase.name} comment length`).toBe(testCase.expectedLength);

      if (testCase.expectedError) {
        await this.submitForm();
        await expect(this.commentLimitError).toBeVisible({ timeout: 10000 });
      } else {
        await expect(this.commentLimitError).toHaveCount(0);
      }
    }
  }
}

module.exports = BulkAssignPageAction;
