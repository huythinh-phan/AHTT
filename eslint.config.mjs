import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
    },
  },
  {
    // Domain logic must stay framework-free (agent/AGENTS.md rule 2).
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "next", "next/*"],
              message: "src/domain phải là hàm thuần.",
            },
            {
              group: ["@supabase/*", "@/server/*", "@/app/*", "@/components/*"],
              message: "src/domain phải là hàm thuần.",
            },
          ],
        },
      ],
    },
  },
  {
    // Components receive data via props; they must not reach into the data layer.
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*"],
              message: "Component không import server; truyền dữ liệu qua props.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    ".e2e/**",
    "next-env.d.ts",
    "src/server/db-types.ts",
  ]),
]);

export default eslintConfig;
