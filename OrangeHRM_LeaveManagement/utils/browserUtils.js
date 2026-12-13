const { chromium, firefox } = require('playwright');

const supportedBrowsers = ['chromium', 'chrome', 'edge', 'firefox'];

function normalizeBrowserName(browserName) {
  const selectedBrowser = String(browserName || process.env.BROWSER || 'chromium')
    .trim()
    .toLowerCase();

  if (!supportedBrowsers.includes(selectedBrowser)) {
    throw new Error(
      `Unsupported browser "${selectedBrowser}". Choose one of: chrome, edge, firefox, chromium.`,
    );
  }

  return selectedBrowser;
}

async function launchBrowser(browserName) {
  const selectedBrowser = normalizeBrowserName(browserName);
  const launchOptions = { headless: process.env.HEADLESS === 'true' };

  if (selectedBrowser === 'firefox') {
    return firefox.launch(launchOptions);
  }

  if (selectedBrowser === 'chrome') {
    launchOptions.channel = 'chrome';
  } else if (selectedBrowser === 'edge') {
    launchOptions.channel = 'msedge';
  }

  return chromium.launch(launchOptions);
}

module.exports = { launchBrowser, normalizeBrowserName };
