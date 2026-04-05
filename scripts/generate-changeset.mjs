import { writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const changesetDir = join(root, ".changeset");

const changedPackages = process.argv.slice(2);
if (changedPackages.length === 0) process.exit(0);

const existingChangesets = readdirSync(changesetDir).filter(
  (f) => f.endsWith(".md") && f !== "README.md",
);

const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const filePath = join(changesetDir, `${id}.md`);

const content = `---
${changedPackages.map((p) => `"${p}": patch`).join("\n")}
---

Auto-generated changeset from CI deployment.
`;

writeFileSync(filePath, content);
console.log(`Created changeset: ${filePath}`);
