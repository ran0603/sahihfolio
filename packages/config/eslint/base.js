module.exports = [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/.turbo/**",
      "**/.open-next/**",
      "**/.wrangler/**",
      "**/test-results/**",
      "**/playwright-report/**",
    ],
  },
  {
    rules: {
      "no-unused-vars": "off",
      "prefer-const": "warn",
    },
  },
];
