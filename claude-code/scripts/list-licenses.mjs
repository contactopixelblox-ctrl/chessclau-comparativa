// Lista las dependencias directas con su licencia y genera docs/DEPENDENCIES.md
import { readFileSync, writeFileSync } from "node:fs";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const rows = [];
for (const [group, deps] of [["producción", pkg.dependencies], ["desarrollo", pkg.devDependencies]]) {
  for (const name of Object.keys(deps ?? {})) {
    const p = JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8"));
    rows.push({ name, version: p.version, license: typeof p.license === "string" ? p.license : JSON.stringify(p.license), group });
  }
}
const md = ["# Dependencias directas y licencias", "", "Generado con `npm run licenses`.", "", "| Paquete | Versión | Licencia | Uso |", "|---|---|---|---|", ...rows.map((r) => `| ${r.name} | ${r.version} | ${r.license} | ${r.group} |`), ""].join("\n");
writeFileSync("docs/DEPENDENCIES.md", md);
console.log(md);
