const { expect } = require('@playwright/test');
const BulkAssign03PageObject = require('../PageObject/BulkAssign03PageObject');

function collectDurationValues(value, parentKey = '', results = []) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectDurationValues(item, parentKey, results);
    }
    return results;
  }

  if (!value || typeof value !== 'object') {
    if (/duration|length.?days|requested.?days|daycount|deducted.?days/i.test(parentKey)) {
      const parsed = Number.parseFloat(String(value));
      if (Number.isFinite(parsed)) {
        results.push(parsed);
      }
    }
    return results;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    collectDurationValues(nestedValue, `${parentKey}.${key}`, results);
  }
  return results;
}

class BulkAssign03PageAction extends BulkAssign03PageObject {
  async openBulkAssignPage() {
    if (!this.username || !this.password) {
      throw new Error('ORANGEHRM_USERNAME and ORANGEHRM_PASSWORD must be set in the project .env file.');
    }

    await this.page.goto(this.baseUrl, {
      waitUntil: 'commit',
      timeout: 30000,
    });
    await this.usernameInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.usernameInput.fill(this.username);
    await this.passwordInput.fill(this.password);

    const authenticationResponse = this.page.waitForResponse((response) => (
      new URL(response.url()).pathname === '/auth/validateCredentials'
    ), { timeout: 30000 });
    await this.loginButton.click();
    const response = await authenticationResponse;
    if (!response.ok()) {
      throw new Error(`OrangeHRM login failed with HTTP ${response.status()}.`);
    }

    await this.openClientAfterLogin();
    await this.leaveMenu.click();
    await this.bulkAssignTab.waitFor({ state: 'visible', timeout: 30000 });
    await this.bulkAssignTab.click();
    await this.page.waitForURL(/#\/leave\/bulk-assign/, {
      timeout: 30000,
      waitUntil: 'commit',
    });

    await this.fromDateInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.toDateInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.commentInput.waitFor({ state: 'visible', timeout: 60000 });
    await this.assignButton.waitFor({ state: 'visible', timeout: 60000 });
  }

  async openClientAfterLogin() {
    const clientUrl = new URL('/client/', this.baseUrl).toString();
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await this.page.goto(clientUrl, { waitUntil: 'commit', timeout: 30000 });
        await expect(this.leaveMenu).toBeVisible({ timeout: 20000 });
        return;
      } catch (error) {
        lastError = error;
      }
    }

    throw new Error(`Could not load the authenticated OrangeHRM client: ${lastError.message}`);
  }

  async selectDropdownOption(selectElement, optionLabel) {
    const dropdown = selectElement
      .locator('xpath=..')
      .locator('input.select-dropdown')
      .first();
    await expect(dropdown).toBeVisible({ timeout: 15000 });

    if ((await this.dropdownValue(dropdown)) === optionLabel) {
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
    await expect.poll(() => this.dropdownValue(dropdown), { timeout: 15000 })
      .toBe(optionLabel);
  }

  async dropdownValue(dropdown) {
    return (await dropdown.inputValue()).replace(/\u00a0/g, ' ').trim();
  }

  async selectAnnualLeave() {
    await this.selectDropdownOption(this.leaveTypeSelect, 'Annual Leave - AU');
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
    await expect(dateInput).toHaveClass(/ng-valid-pattern/);
    await this.page.keyboard.press('Escape');
    await expect(dateInput).toHaveValue(dateValue);
  }

  async enterDateRange(fromDate, toDate) {
    await this.enterDate(this.fromDateInput, fromDate);
    await this.enterDate(this.toDateInput, toDate);
  }

  getFutureDate(daysFromToday) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    return this.toIsoDate(date);
  }

  getFreshFutureDate(minimumDays = 60, maximumDays = 300) {
    const dayOffset = minimumDays + Math.floor(Math.random() * (maximumDays - minimumDays + 1));
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + dayOffset);
    if (date.getDay() === 0) date.setDate(date.getDate() + 1);
    if (date.getDay() === 6) date.setDate(date.getDate() + 2);
    return this.toIsoDate(date);
  }

  toIsoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async selectAdministrationGroup() {
    await this.selectDropdownOption(this.subunitSelect, 'Administration');
    await expect(this.page.getByText('Matches 5 employee(s)', { exact: true }))
      .toBeVisible({ timeout: 45000 });
    return 5;
  }

  async prepareAssignment({ fromDate, toDate, comment, leaveType = 'Annual Leave - AU' }) {
    await this.selectDropdownOption(this.leaveTypeSelect, leaveType);
    await this.enterDateRange(fromDate, toDate);
    if (comment) {
      await this.commentInput.fill(comment);
      await expect(this.commentInput).toHaveValue(comment);
    }
    return this.selectAdministrationGroup();
  }

  async submitAndConfirmIfShown() {
    await this.assignButton.click();
    await this.page.waitForTimeout(500);

    const modal = this.page.locator('.modal:visible, [role="dialog"]:visible').first();
    if (await modal.count()) {
      const confirmButton = modal.getByRole('button', { name: /confirm|yes|assign|ok/i }).first();
      if (!(await confirmButton.count())) {
        throw new Error('Bulk Assign displayed a confirmation dialog without a confirm button.');
      }
      await confirmButton.click();
    }

    await expect(this.successMessage).toBeVisible({ timeout: 30000 });
  }

  async assignToAdministrationGroup({ fromDate, toDate, comment }) {
    const matchedEmployees = await this.prepareAssignment({ fromDate, toDate, comment });
    await this.submitAndConfirmIfShown();
    return matchedEmployees;
  }

  async openLeaveList() {
    const initialResults = this.page.waitForResponse((response) => (
      new URL(response.url()).pathname === '/api/leave/requests'
    ), { timeout: 30000 });
    await this.leaveMenu.click();
    await this.page.waitForURL(/#\/leave\/view_leave_list/, {
      timeout: 30000,
      waitUntil: 'commit',
    });
    await this.fromDateInput.waitFor({ state: 'visible', timeout: 30000 });
    await initialResults;
  }

  async searchLeaveList(fromDate, toDate) {
    await this.enterDateRange(fromDate, toDate);

    const responsePromise = this.page.waitForResponse((response) => {
      const requestUrl = new URL(response.url());
      return (
        requestUrl.pathname === '/api/leave/requests' &&
        requestUrl.searchParams.get('filter[from]') === fromDate &&
        requestUrl.searchParams.get('filter[to]') === toDate
      );
    }, { timeout: 30000 });
    await this.leaveListSearchButton.click({ force: true });
    const response = await responsePromise;
    if (!response.ok()) {
      throw new Error(`Leave List search failed with HTTP ${response.status()}.`);
    }

    const payload = await response.json();
    await this.page.waitForTimeout(1000);
    return {
      payload,
      rowCount: await this.leaveListRows.count(),
    };
  }

  async assertLeaveListEntries(fromDate, toDate, expectedCount) {
    await this.openLeaveList();
    const result = await this.searchLeaveList(fromDate, toDate);
    expect(
      result.rowCount,
      `Leave List should show at least ${expectedCount} entries for the assignment.`,
    ).toBeGreaterThanOrEqual(expectedCount);
  }

  async assertCommentInLeaveList(date, comment, expectedCount) {
    await this.openLeaveList();
    const result = await this.searchLeaveList(date, date);
    expect(
      result.rowCount,
      `Leave List should show at least ${expectedCount} entries for the commented assignment.`,
    ).toBeGreaterThanOrEqual(expectedCount);
    if (!JSON.stringify(result.payload).includes(comment)) {
      const commentIcon = this.page.getByText('ohrm_comment_oxd', { exact: true }).first();
      await expect(commentIcon).toBeVisible({ timeout: 10000 });
      await commentIcon.click({ force: true });
      await expect(this.page.getByText(comment, { exact: true })).toBeVisible({ timeout: 10000 });
    }
  }

  async applyHolidayCases(cases) {
    if (!Array.isArray(cases) || cases.length === 0) {
      throw new Error('Holiday date data must contain at least one case.');
    }

    this.holidayCaseResults = [];
    for (const testCase of cases) {
      const matchedEmployees = await this.assignToAdministrationGroup(testCase);
      await this.openLeaveList();
      const result = await this.searchLeaveList(testCase.fromDate, testCase.toDate);
      this.holidayCaseResults.push({
        ...testCase,
        matchedEmployees,
        rowCount: result.rowCount,
        durationValues: collectDurationValues(result.payload),
      });

      await this.page.locator('a[href="#/leave/bulk-assign"]:visible').first().click();
      await this.page.waitForURL(/#\/leave\/bulk-assign/, { timeout: 30000 });
    }

    return this.holidayCaseResults;
  }

  async assertHolidayCaseResults(cases, results, source) {
    expect(Array.isArray(cases), `${source} cases should be loaded.`).toBe(true);
    expect(Array.isArray(results), `${source} results should be recorded.`).toBe(true);
    expect(results).toHaveLength(cases.length);

    for (const result of results) {
      expect(
        result.rowCount,
        `${source} case "${result.name}" should appear for every matched employee.`,
      ).toBeGreaterThanOrEqual(result.matchedEmployees);
      expect(
        result.durationValues.some((value) => Math.abs(value - result.expectedWorkingDays) < 0.001),
        `${source} case "${result.name}" should deduct ${result.expectedWorkingDays} working day(s).`,
      ).toBe(true);
    }
  }

  async submitInsufficientBalanceCase() {
    const fromDate = this.getFreshFutureDate(300, 300);
    const endDate = new Date(`${fromDate}T12:00:00`);
    endDate.setDate(endDate.getDate() + 45);
    await this.prepareAssignment({
      fromDate,
      toDate: this.toIsoDate(endDate),
      leaveType: 'Annual Leave - AU',
    });
    await this.assignButton.click();
  }

  async assertInsufficientBalanceWarning() {
    await expect(this.insufficientBalanceWarning).toBeVisible({ timeout: 20000 });
  }

  async submitOverlappingAssignment(date) {
    await this.openLeaveList();
    let existing = await this.searchLeaveList(date, date);
    if (existing.rowCount < 1) {
      await this.page.locator('a[href="#/leave/bulk-assign"]:visible').first().click();
      await this.page.waitForURL(/#\/leave\/bulk-assign/, { timeout: 30000 });
      await this.assignToAdministrationGroup({ fromDate: date, toDate: date });
      await this.openLeaveList();
      existing = await this.searchLeaveList(date, date);
    }
    if (existing.rowCount < 1) {
      throw new Error(`Could not create or find an existing Administration leave for ${date}.`);
    }

    await this.page.locator('a[href="#/leave/bulk-assign"]:visible').first().click();
    await this.page.waitForURL(/#\/leave\/bulk-assign/, { timeout: 30000 });
    await this.prepareAssignment({ fromDate: date, toDate: date });
    await this.assignButton.click();
  }

  async assertOverlapWarning() {
    await expect(this.overlapWarning).toBeVisible({ timeout: 20000 });
  }

  async submitResetCase(date) {
    await this.assignToAdministrationGroup({ fromDate: date, toDate: date });
  }

  async assertFormReset() {
    const leaveTypeDropdown = this.leaveTypeSelect
      .locator('xpath=..')
      .locator('input.select-dropdown')
      .first();
    const subunitDropdown = this.subunitSelect
      .locator('xpath=..')
      .locator('input.select-dropdown')
      .first();
    const locationDropdown = this.locationSelect
      .locator('xpath=..')
      .locator('input.select-dropdown')
      .first();

    await expect.poll(() => this.dropdownValue(leaveTypeDropdown)).toBe('-- Select --');
    await expect(this.fromDateInput).toHaveValue('');
    await expect(this.toDateInput).toHaveValue('');
    await expect(this.commentInput).toHaveValue('');
    await expect.poll(() => this.dropdownValue(subunitDropdown)).toBe('All');
    await expect.poll(() => this.dropdownValue(locationDropdown)).toBe('All');
  }
}

module.exports = BulkAssign03PageAction;
