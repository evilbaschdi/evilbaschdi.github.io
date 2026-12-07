module.exports = {
  testEnvironment: "jsdom",
  testEnvironmentOptions: {
    url: "http://localhost",
    pretendToBeVisual: true
  },
  testMatch: ["<rootDir>/tests/**/*.test.js"]
};
