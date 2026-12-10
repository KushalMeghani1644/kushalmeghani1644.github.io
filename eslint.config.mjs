import { tanstackConfig } from "@tanstack/eslint-config"

export default [
  ...tanstackConfig,
  {
    ignores: [
      ".next/**",
      ".vinxi/**",
      ".output/**",
      ".vercel/**",
      ".delta/**",
      "out/**",
      "build/**",
      "node_modules/**",
      "app.config.timestamp_*.js",
      "**/*.gen.ts",
      // Liquid Glass components are copied verbatim; customise only through props and classes.
      "components/liquid-glass/**",
    ],
  },
]
