const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup/test-setup.js'],
    coverage: {
      provider: 'v8',
      include: [
        'app.js',
        'bot/**/*.js',
        'config/**/*.js',
        'controllers/**/*.js',
        'middlewares/**/*.js',
        'models/**/*.js',
        'routes/**/*.js',
        'services/**/*.js',
        'utils/**/*.js',
      ],
      reporter: ['text', 'html'],
    },
  },
});