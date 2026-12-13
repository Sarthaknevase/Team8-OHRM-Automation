const path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  override: true,
});

class BaseClass {
  constructor(page) {
    this.page = page;
    this.baseUrl = process.env.ORANGEHRM_URL;
    this.username = process.env.ORANGEHRM_USERNAME;
    this.password = process.env.ORANGEHRM_PASSWORD;
    if (!this.baseUrl) {
      throw new Error('ORANGEHRM_URL must be set in the project .env file.');
    }
  }

  async openApp() {
    await this.page.goto(this.baseUrl, {
      waitUntil: 'domcontentloaded',
    });
  }

  async refreshPage() {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
  }
}

module.exports = BaseClass;
