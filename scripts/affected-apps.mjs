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
    allPackages.push({ ...pkg, dir: join(dir, pkgDir) });
  }
}

const localNames = new Set(allPackages.map((p) => p.name));

const graph = {};
for (const pkg of allPackages) {
  const deps = [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ];
  graph[pkg.name] = deps.filter((d) => localNames.has(d));
}

const reverseGraph = {};
for (const pkg of allPackages) {
  reverseGraph[pkg.name] = [];
}
for (const [name, deps] of Object.entries(graph)) {
  for (const dep of deps) {
    reverseGraph[dep].push(name);
  }
}

const appNames = new Set(
  allPackages.filter((p) => p.dir.startsWith("apps/")).map((p) => p.name),
);

function fileToPackageName(filePath) {
  for (const pkg of allPackages) {
    if (filePath.startsWith(pkg.dir + "/")) {
      return pkg.name;
    }
  }
  return null;
}

function findAffectedApps(changedPackages) {
  const affected = new Set(changedPackages);
  const queue = [...changedPackages];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const dependent of reverseGraph[current] ?? []) {
      if (!affected.has(dependent)) {
        affected.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return [...affected].filter((name) => appNames.has(name)).sort();
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node affected-apps.mjs <file1> [file2] ... | all");
  process.exit(1);
}

let affectedApps;
if (args[0] === "all") {
  affectedApps = [...appNames].sort();
} else {
  const changedPackages = new Set();
  for (const file of args) {
    const pkg = fileToPackageName(file);
    if (pkg) changedPackages.add(pkg);
  }
  affectedApps = findAffectedApps([...changedPackages]);
}

console.log(JSON.stringify(affectedApps));
