import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["dist/**", ".ssr/**", "node_modules/**"] },
  {
    files: ["src/**/*.{ts,tsx}", "vite.config.ts"],
    extends: [...tseslint.configs.recommended],
  },
);
