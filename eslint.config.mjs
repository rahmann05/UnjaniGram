import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Layered Architecture & Dependency Rule enforcement
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server",
                "@/server/*",
                "@/features",
                "@/features/*",
                "@/components",
                "@/components/*",
                "@/app",
                "@/app/*",
                "mongodb",
                "redis",
                "next",
                "next/*",
              ],
              message:
                "Layer `src/shared` harus isomorphic dan tidak boleh mengimpor modul server, UI, Next.js, atau driver MongoDB/Redis.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server",
                "@/server/*",
                "@/features",
                "@/features/*",
                "@/app",
                "@/app/*",
                "mongodb",
                "redis",
              ],
              message:
                "Layer `src/components` berisi UI primitif/layout reusable dan tidak boleh mengimpor server, fitur domain, app, atau driver MongoDB/Redis.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/features",
                "@/features/*",
                "@/components",
                "@/components/*",
                "@/app",
                "@/app/*",
              ],
              message:
                "Layer `src/server` tidak boleh mengimpor modul frontend (`features`, `components`, atau `app`).",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/server/modules/**/*.{ts,tsx}",
      "src/server/db/**/*.{ts,tsx}",
      "src/server/cache/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*"],
              message:
                "Module domain (`src/server/modules`), DB infra (`src/server/db`), dan cache layer (`src/server/cache`) harus independen dari Next.js agar dapat diuji & dipakai CLI scripts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server/db",
                "@/server/db/*",
                "@/server/cache",
                "@/server/cache/*",
                "@/server/modules/**/*.repository",
                "mongodb",
                "redis",
              ],
              message:
                "Layer `src/app` dan `src/features` wajib mengakses backend melalui `*.service.ts` dan DTO, bukan repository, cache client, atau driver MongoDB/Redis secara langsung.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/features/**/hooks/**/*.{ts,tsx}",
      "src/features/**/api/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server", "@/server/*"],
              message:
                "Client hooks dan client API fetchers hanya boleh mengimpor kontrak dari `@/shared/*`, bukan `@/server/*`.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
