import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["dist/**", ".ssr/**", "node_modules/**", ".qa/**", "test-results/**", "playwright-report/**"] },
  {
    files: ["src/**/*.{ts,tsx}", "vite.config.ts", "playwright.config.ts",
      "playwright.audit.config.ts", "tests/**/*.ts"],
    extends: [...tseslint.configs.recommended],
  },
);
