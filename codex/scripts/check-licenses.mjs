import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const packages = new Map();
const missing = [];

function licenseText(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(licenseText).filter(Boolean).join(" OR ");
  if (value && typeof value === "object" && typeof value.type === "string") return value.type;
  return "";
}

function walkNodeModules(directory) {
  if (!existsSync(directory)) return;
  for (const name of readdirSync(directory, { withFileTypes: true })) {
    if (!name.isDirectory() || name.name === ".bin") continue;
    const packageDirectory = join(directory, name.name);
    if (name.name.startsWith("@")) {
      walkNodeModules(packageDirectory);
      continue;
    }

    const manifestPath = join(packageDirectory, "package.json");
    if (!existsSync(manifestPath)) continue;
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const license = licenseText(manifest.license ?? manifest.licenses);
    const key = `${manifest.name ?? name.name}@${manifest.version ?? "unknown"}`;
    if (!license || /^(UNLICENSED|UNKNOWN)$/i.test(license)) missing.push(key);
    else packages.set(key, license);
    walkNodeModules(join(packageDirectory, "node_modules"));
  }
}

walkNodeModules(join(root, "node_modules"));

if (missing.length) {
  console.error(`Paquetes sin licencia declarada: ${missing.join(", ")}`);
  process.exitCode = 1;
}

console.log("| Paquete | Licencia declarada |\n| --- | --- |");
for (const [name, license] of [...packages.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`| ${name} | ${license.replace(/\|/g, "\\|")} |`);
}