const { spawn } = require('child_process');
const path = require('path');

const supportedBrowsers = ['chrome', 'edge', 'firefox'];
const selection = (process.argv[2] || 'all').toLowerCase();
const cucumberArguments = process.argv.slice(3);
const cucumberCli = path.resolve(
  path.dirname(require.resolve('@cucumber/cucumber')),
  '../bin/cucumber.js',
);

if (selection !== 'all' && !supportedBrowsers.includes(selection)) {
  console.error('Usage: node utils/runCrossBrowser.js <chrome|edge|firefox|all> [Cucumber arguments]');
  process.exitCode = 2;
} else {
  const browsers = selection === 'all' ? supportedBrowsers : [selection];

  function runBrowser(browser) {
    return new Promise((resolve) => {
      console.log(`\n=== Running Cucumber scenarios on ${browser} ===\n`);

      const child = spawn(
        process.execPath,
        [cucumberCli, ...cucumberArguments],
        {
          env: { ...process.env, BROWSER: browser },
          stdio: 'inherit',
        },
      );

      let completed = false;
      child.once('error', (error) => {
        console.error(`Could not start Cucumber for ${browser}: ${error.message}`);
        completed = true;
        resolve(1);
      });
      child.once('close', (code, signal) => {
        if (completed) return;
        if (code !== 0) {
          console.error(`Cucumber on ${browser} exited ${signal ? `from ${signal}` : `with code ${code}`}.`);
        }
        resolve(code === 0 ? 0 : 1);
      });
    });
  }

  Promise.all(browsers.map(runBrowser))
    .then((exitCodes) => {
      if (exitCodes.some((code) => code !== 0)) process.exitCode = 1;
    })
    .catch((error) => {
      console.error(`Could not complete the cross-browser run: ${error.message}`);
      process.exitCode = 1;
    });
}
