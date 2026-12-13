const { expect } = require('@playwright/test');
const AttendanceSheetPageObject = require('../PageObject/AttendanceSheetPageObject');

class AttendanceSheetPageAction extends AttendanceSheetPageObject {
  async openAttendanceSheets() {
    if (!this.username || !this.password) {
      throw new Error('ORANGEHRM_USERNAME and ORANGEHRM_PASSWORD must be set in the project .env file.');
    }

    await this.openApp();
    await this.login();

    await this.attendanceMenu.waitFor({ state: 'visible', timeout: 30000 });
    await this.attendanceMenu.click();
    await expect(this.page).toHaveURL(/Attendance_Pay_Hours_Report/, { timeout: 30000 });
    await expect(await this.getOptionalColumnCheckbox('Display Leave Types'))
      .toBeVisible({ timeout: 30000 });
  }

  async login() {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      await this.usernameInput.waitFor({ state: 'visible', timeout: 15000 });
      await this.usernameInput.fill(this.username);
      await this.passwordInput.fill(this.password);
      await this.loginButton.click();

      try {
        await this.page.waitForURL(/\/client\//, { timeout: 20000 });
        return;
      } catch (error) {
        if (error.name !== 'TimeoutError') {
          throw error;
        }

        if (await this.page.getByText(/Invalid credentials/i).isVisible()) {
          throw new Error('OrangeHRM rejected the configured credentials.');
        }
        if (attempt === maxAttempts) {
          throw new Error(`OrangeHRM login did not complete after ${maxAttempts} attempts.`);
        }

        await this.openApp();
      }
    }
  }

  async ensureCheckboxIsChecked(label) {
    await this.setOptionalColumnState(label, true);
  }

  async ensureCheckboxIsUnchecked(label) {
    await this.setOptionalColumnState(label, false);
  }

  async setOptionalColumnState(label, shouldBeChecked) {
    const checkbox = await this.getOptionalColumnCheckbox(label);
    await expect(checkbox).toBeVisible({ timeout: 15000 });
    if ((await checkbox.isChecked()) !== shouldBeChecked) {
      const labelElement = this.page
        .locator('label')
        .filter({ hasText: label })
        .first();
      if ((await labelElement.count()) > 0) {
        await labelElement.click({ force: true });
      } else {
        if (shouldBeChecked) {
          await checkbox.check({ force: true });
        } else {
          await checkbox.uncheck({ force: true });
        }
      }
    }
    if (shouldBeChecked) {
      await expect(checkbox).toBeChecked();
    } else {
      await expect(checkbox).not.toBeChecked();
    }
  }

  async getOptionalColumnCheckbox(label) {
    return this.page.getByRole('checkbox', { name: label, exact: true });
  }

  async getDataFormatInput() {
    const inputs = this.page.locator('input');
    const inputCount = await inputs.count();
    for (let index = 0; index < inputCount; index += 1) {
      const input = inputs.nth(index);
      if ((await input.inputValue()).startsWith('HH')) {
        return input;
      }
    }

    throw new Error('Could not find the Attendance Sheets Data Format control.');
  }

  async selectDecimalTimeFormat() {
    const formatInput = await this.getDataFormatInput();
    await expect(formatInput).toHaveValue('HHh MMm (08h 15m)');
    await this.waitForReportReady();

    const reportUpdate = this.page.waitForResponse((response) => {
      const requestPath = new URL(response.url()).pathname;
      return /^\/api\/reports\/\d+$/.test(requestPath);
    }, { timeout: 30000 });
    await this.page.getByRole('button', { name: /^HHh MMm/ }).click();
    await this.page.getByRole('option', { name: 'HH.HH (8.25)', exact: true }).click();
    await expect.poll(async () => (await this.getDataFormatInput()).inputValue())
      .toBe('HH.HH (8.25)');
    expect((await reportUpdate).ok()).toBe(true);
  }

  async getColumnValues(columnName) {
    const headers = await this.getHeaderNames();
    const columnIndex = headers.findIndex(
      (header) => header.toLowerCase() === columnName.toLowerCase(),
    );
    if (columnIndex < 0) {
      return [];
    }

    const values = [];
    for (const row of await this.getDataRows()) {
      const cells = row.locator('td');
      if (columnIndex < (await cells.count())) {
        values.push((await cells.nth(columnIndex).innerText()).trim());
      }
    }
    return values.filter(Boolean);
  }

  async verifyDefaultTimeFormat() {
    await expect(await this.getDataFormatInput()).toHaveValue('HHh MMm (08h 15m)');
    await this.verifyTimeColumnValues(/^\d+h\s+\d+m$/i);
  }

  async verifyDecimalTimeValues() {
    await expect(await this.getDataFormatInput()).toHaveValue('HH.HH (8.25)');
    await this.verifyTimeColumnValues(/^\d+(?:\.\d+)?$/);
  }

  async verifyTimeColumnValues(pattern) {
    const timeColumns = ['Regular Time', 'Over Time', 'Total Time'];
    const getValidationResults = async () => Promise.all(timeColumns.map(async (column) => {
      const values = await this.getColumnValues(column);
      const invalidCount = values.filter((value) => (
        !pattern.test(value) && !/^[-\u2013\u2014]+$/.test(value) && !/^n\/a$/i.test(value)
      )).length;
      return { column, valueCount: values.length, invalidCount };
    }));

    await expect
      .poll(async () => {
        const results = await getValidationResults();
        return results.every((result) => (
          result.valueCount > 0 && result.invalidCount === 0
        )) ? 'valid' : JSON.stringify(results);
      }, { timeout: 30000 })
      .toBe('valid');

    for (const result of await getValidationResults()) {
      expect(result.valueCount, `"${result.column}" should contain report values.`)
        .toBeGreaterThan(0);
      expect(
        result.invalidCount,
        `"${result.column}" has ${result.invalidCount} values outside the selected time format.`,
      ).toBe(0);
    }
  }

  async getLeaveTypeBreakdownHeaders() {
    const baseLeaveHeaders = new Set(['leave day', 'total leave time']);
    return (await this.getHeaderNames()).filter((header) => (
      header.toLowerCase().includes('leave') && !baseLeaveHeaders.has(header.toLowerCase())
    ));
  }

  async waitForReportReady() {
    await expect
      .poll(async () => {
        const headers = await this.getHeaderNames();
        const hasRequiredHeaders = ['Employee Id', 'Employee Name', 'Total Time'].every(
          (required) => headers.some((header) => header.toLowerCase() === required.toLowerCase()),
        );
        return hasRequiredHeaders && (await this.getDataRows()).length > 1;
      }, { timeout: 30000 })
      .toBe(true);
  }

  async verifyLeaveTypeColumns() {
    await expect
      .poll(async () => {
        const extraColumns = await this.getLeaveTypeBreakdownHeaders();
        return extraColumns.length > 1 && (await this.getDataRows()).length > 1;
      }, { timeout: 30000 })
      .toBe(true);
    await this.waitForReportReady();
  }

  async prepareLeaveTypeBreakdown() {
    await this.ensureCheckboxIsUnchecked('Display Leave Types');
    await this.waitForBaseColumnsWithoutLeaveBreakdown();
    await this.ensureCheckboxIsChecked('Display Leave Types');
  }

  async disableBothOptionalColumns() {
    const labels = ['Display Leave Types', 'Display Total Adjusted Break Time'];
    for (const label of labels) {
      await this.ensureCheckboxIsUnchecked(label);
    }
    await this.waitForBaseColumnsWithoutLeaveBreakdown();

    await this.ensureCheckboxIsChecked(labels[0]);
    await expect
      .poll(async () => {
        const extraColumns = await this.getLeaveTypeBreakdownHeaders();
        return extraColumns.length > 1 && (await this.getDataRows()).length > 1;
      }, { timeout: 30000 })
      .toBe(true);

    await this.ensureCheckboxIsChecked(labels[1]);
    await this.waitForReportReady();

    await this.ensureCheckboxIsUnchecked(labels[0]);
    await this.waitForBaseColumnsWithoutLeaveBreakdown();

    await this.ensureCheckboxIsUnchecked(labels[1]);
    await this.waitForBaseColumnsWithoutLeaveBreakdown();
  }

  async waitForBaseColumnsWithoutLeaveBreakdown() {
    await expect
      .poll(async () => {
        const headers = await this.getHeaderNames();
        const hasBaseHeaders = ['Employee Id', 'Employee Name', 'Total Time'].every(
          (required) => headers.some((header) => header.toLowerCase() === required.toLowerCase()),
        );
        return (
          hasBaseHeaders &&
          (await this.getLeaveTypeBreakdownHeaders()).length === 0 &&
          (await this.getDataRows()).length > 1
        );
      }, { timeout: 30000 })
      .toBe(true);
  }

  async verifyBaseColumnsAfterOptionalColumnsAreDisabled() {
    for (const label of ['Display Leave Types', 'Display Total Adjusted Break Time']) {
      await expect(await this.getOptionalColumnCheckbox(label)).not.toBeChecked();
    }
    await this.waitForBaseColumnsWithoutLeaveBreakdown();
    await this.assertHorizontalScroll();
  }

  async enableOptionalColumns(labels) {
    expect(Array.isArray(labels), 'Optional column data must be an array.').toBe(true);
    expect(labels.length, 'At least one optional column is required.').toBeGreaterThan(0);

    for (const label of labels) {
      await this.ensureCheckboxIsChecked(label);
    }

    await this.waitForReportReady();
  }

  async getDataRows() {
    const rows = this.dataTable.locator('tr');
    const rowCount = await rows.count();
    const dataRows = [];

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      const row = rows.nth(rowIndex);
      const rowClass = ((await row.getAttribute('class')) || '').split(/\s+/);
      if (rowClass.includes('group-headings')) {
        continue;
      }

      if ((await row.locator('td').count()) > 0) {
        dataRows.push(row);
      }
    }

    return dataRows;
  }

  async getHeaderNames() {
    const headers = this.table.locator(
      '.visible-report-table-header, [role="columnheader"], .oxd-table-header-cell, thead th',
    );
    const headerCount = await headers.count();
    const names = [];
    for (let index = 0; index < headerCount; index += 1) {
      names.push((await headers.nth(index).innerText()).replace(/\s+/g, ' ').trim());
    }
    return names;
  }

  async verifyOptionalColumnsAndHorizontalScroll(labels) {
    expect(Array.isArray(labels), 'Optional column data must be an array.').toBe(true);
    expect(labels.length, 'At least one optional column is required.').toBeGreaterThan(0);

    for (const label of labels) {
      const checkbox = await this.getOptionalColumnCheckbox(label);
      await expect(checkbox, `"${label}" should be enabled.`).toBeChecked();
    }

    await this.waitForReportReady();
    const headerNames = await this.getHeaderNames();
    for (const requiredHeader of ['Employee Id', 'Employee Name', 'Total Time']) {
      expect(
        headerNames.some((name) => name.toLowerCase() === requiredHeader.toLowerCase()),
        `The attendance report should contain the "${requiredHeader}" column.`,
      ).toBe(true);
    }

    expect((await this.getDataRows()).length, 'The report should display multiple employee rows.')
      .toBeGreaterThan(1);
    await this.assertHorizontalScroll();
  }

  async assertHorizontalScroll() {
    const tableHandle = await this.table.elementHandle();
    const scrollContainer = await tableHandle.evaluateHandle((table) => {
      let element = table;
      while (element && element !== document.body) {
        if (element.scrollWidth > element.clientWidth + 1) {
          return element;
        }
        element = element.parentElement;
      }
      return null;
    });
    const scrollElement = scrollContainer.asElement();
    expect(scrollElement, 'Expected the attendance table to have a horizontal scroll container.')
      .not.toBeNull();

    const dimensions = await scrollElement.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);

    await scrollElement.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    const scrollLeft = await scrollElement.evaluate((element) => element.scrollLeft);
    expect(scrollLeft).toBeGreaterThan(0);
  }

}

module.exports = AttendanceSheetPageAction;
