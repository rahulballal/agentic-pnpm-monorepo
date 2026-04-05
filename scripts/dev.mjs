import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { spawn } from "node:child_process";

const appsDir = join(import.meta.dirname, "..", "apps");

const apps = readdirSync(appsDir)
  .filter((dir) => existsSync(join(appsDir, dir, "package.json")))
  .map((dir) => {
    const pkg = JSON.parse(
      readFileSync(join(appsDir, dir, "package.json"), "utf-8"),
    );
    return { name: pkg.name || dir, hasDev: !!pkg.scripts?.dev };
  })
  .filter((app) => app.hasDev);

if (apps.length === 0) {
  console.error("No apps with a dev script found in apps/");
  process.exit(1);
}

console.log("\nAvailable apps:\n");
apps.forEach((app, i) => {
  console.log(`  ${i + 1}. ${app.name}`);
});
console.log();

const rl = createInterface({ input: process.stdin, output: process.stdout });

rl.question("Select an app to run in dev mode: ", (input) => {
  rl.close();
  const index = Number.parseInt(input, 10) - 1;
  if (Number.isNaN(index) || index < 0 || index >= apps.length) {
    console.error("Invalid selection.");
    process.exit(1);
  }
  const selected = apps[index];
  console.log(`\nStarting ${selected.name}...\n`);
  const child = spawn("pnpm", ["--filter", selected.name, "dev"], {
    stdio: "inherit",
  });
  child.on("exit", (code) => process.exit(code ?? 0));
});
