import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const workspaceDirs = ["apps", "packages"];

const allPackages = [];

for (const dir of workspaceDirs) {
  const dirPath = join(root, dir);
  if (!existsSync(dirPath)) continue;
  for (const pkgDir of readdirSync(dirPath)) {
    const pkgPath = join(dirPath, pkgDir, "package.json");
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
    allPackages.push(pkg);
  }
}

const localNames = new Set(allPackages.map((p) => p.name));

const graph = {};
for (const pkg of allPackages) {
  const deps = [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ];
  graph[pkg.name] = deps.filter((d) => localNames.has(d)).sort();
}

console.log(JSON.stringify(graph, null, 2));
