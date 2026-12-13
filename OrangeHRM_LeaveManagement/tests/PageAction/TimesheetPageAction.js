const { expect } = require('@playwright/test');
const TimesheetPageObject = require('../PageObject/TimesheetPageObject');

class TimesheetPageAction extends TimesheetPageObject {
  async openMyTimesheets() {
    if (!this.username || !this.password) {
      throw new Error('ORANGEHRM_USERNAME and ORANGEHRM_PASSWORD must be set in the project .env file.');
    }

    await this.openApp();
    await this.usernameInput.waitFor({ state: 'visible', timeout: 30000 });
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

    await this.page.goto(new URL('/client/', this.baseUrl).toString(), {
      waitUntil: 'commit',
      timeout: 30000,
    });
    await expect(this.timeTrackingMenu).toBeVisible({ timeout: 30000 });

    await this.timeTrackingMenu.click();
    await expect(this.page).toHaveURL(/#\/time\/employee_timesheets/, { timeout: 30000 });
    await expect(this.myTimesheetsMenu).toBeVisible({ timeout: 30000 });
    await this.myTimesheetsMenu.click();
    await expect(this.page).toHaveURL(/#\/noncore\/time\/viewMyTimesheet/, { timeout: 30000 });
    await expect(this.timesheetBody).toContainText(
      'Actions Performed on the Timesheet',
      { timeout: 90000 },
    );
  }

  async getNormalizedTimesheetText() {
    await expect(this.timesheetBody).toContainText(
      'Actions Performed on the Timesheet',
      { timeout: 30000 },
    );
    return (await this.timesheetBody.innerText()).replace(/\s+/g, ' ').trim();
  }

  async verifySelectedWeekAndStatus() {
    const text = await this.getNormalizedTimesheetText();
    expect(text).toContain('Status Submitted');
    expect(text).toContain('Friday DEC 11 2026');
    expect(text).toMatch(/Mon 7 L Tue 8 L Wed 9 L Thu 10 L Fri 11 L Sat 12 W Sun 13 W/);
  }

  async verifyProjectAndActivity() {
    const text = await this.getNormalizedTimesheetText();
    expect(text).toContain('Apache Software Foundation - ASP - phase 2');
    expect(text).toContain('Estimating');
  }

  async verifyDailyHoursAndWeeklyTotal() {
    const text = await this.getNormalizedTimesheetText();
    const timeValues = text.match(/\b\d+:\d{2}\b/g) || [];
    expect(timeValues.slice(0, 8)).toEqual([
      '0:00',
      '0:00',
      '4:00',
      '8:00',
      '8:00',
      '0:00',
      '0:00',
      '20:00',
    ]);
    expect(timeValues.slice(8)).toEqual(timeValues.slice(0, 8));
  }

  async verifyWeekendIndicatorsAndHours() {
    const text = await this.getNormalizedTimesheetText();
    expect(text).toMatch(/Sat 12 W Sun 13 W/);
    expect(text).toContain('W - Weekend');
    const timeValues = text.match(/\b\d+:\d{2}\b/g) || [];
    expect(timeValues[5]).toBe('0:00');
    expect(timeValues[6]).toBe('0:00');
  }

  async verifySubmissionAuditHistory() {
    const text = await this.getNormalizedTimesheetText();
    expect(text).toMatch(/Actions Performed on the Timesheet .* Submitted Aaron Hamilton Tue, 08 Dec 2026/);
  }
}

module.exports = TimesheetPageAction;
