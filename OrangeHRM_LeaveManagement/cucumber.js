const format = process.env.SUMMARY_ONLY === 'true'
  ? ['summary']
  : [
    'progress',
    `html:reports/cucumber-report${['chrome', 'edge', 'firefox'].includes(
      (process.env.BROWSER || '').toLowerCase(),
    ) ? `-${process.env.BROWSER.toLowerCase()}` : ''}.html`,
  ];

module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: ['BDD/StepDefinitions/**/*.js', 'BDD/Hooks/**/*.js'],
    format,
  },
};
