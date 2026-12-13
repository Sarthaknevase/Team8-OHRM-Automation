const { Before, After, AfterStep, setDefaultTimeout } = require('@cucumber/cucumber');
const { launchBrowser } = require('../../utils/browserUtils');
const fs = require('fs');
const path = require('path');

setDefaultTimeout(60000);

const screenshotDirectory = path.resolve(__dirname, '../../reports/test-artifacts/screenshots');
const videoDirectory = path.resolve(__dirname, '../../reports/test-artifacts/videos');

function scenarioFileName(name) {
  const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const browserName = (process.env.BROWSER || 'chromium').toLowerCase();
  return `${browserName}-${Date.now()}-${safeName}`;
}

Before(async function ({ pickle }) {
  fs.mkdirSync(screenshotDirectory, { recursive: true });
  fs.mkdirSync(videoDirectory, { recursive: true });
  this.artifactName = scenarioFileName(pickle.name);
  this.browser = await launchBrowser();
  this.context = await this.browser.newContext({
    recordVideo: {
      dir: videoDirectory,
      size: { width: 1280, height: 720 },
    },
  });
  this.page = await this.context.newPage();
});

AfterStep(async function () {
  if (this.page) await this.page.waitForTimeout(2000);
});

After(async function ({ result }) {
  if (!this.page) return;

  const screenshotPath = path.join(
    screenshotDirectory,
    `${this.artifactName}-${result.status.toLowerCase()}.png`,
  );
  const videoPath = path.join(videoDirectory, `${this.artifactName}.webm`);
  const video = this.page.video();

  try {
    await this.page.screenshot({ path: screenshotPath, fullPage: true });
  } finally {
    try {
      if (!this.page.isClosed()) await this.page.close();
      await this.context.close();
      const temporaryVideoPath = await video.path();
      await video.saveAs(videoPath);
      if (temporaryVideoPath !== videoPath && fs.existsSync(temporaryVideoPath)) {
        await fs.promises.unlink(temporaryVideoPath);
      }
    } finally {
      await this.browser.close();
    }
  }

  await this.attach(await fs.promises.readFile(screenshotPath), 'image/png');
  await this.attach(`Video recording: ${videoPath}`, 'text/plain');
});
