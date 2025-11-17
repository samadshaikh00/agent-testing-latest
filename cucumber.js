module.exports = {
  default: {
    parallel: 1,
    require: [
      'features/step_definitions/**/*.js',
      'features/support/**/*.js'
    ],
    format: [
      'progress-bar',
      'html:reports/cucumber-report.html',
      'json:reports/cucumber-report.json'
    ]
    // worldParameters: {
    //   headless: false
    // }
  }
};