module.exports = {
  timeout: 120000,
  expect: { timeout: 30000 },
  retries: 2,
  workers: 2,
  reporter: [['html', { open: 'never' }]],
  use: {
    actionTimeout: 30000,
    navigationTimeout: 60000
  }
};
