const { execFileSync, execSync } = require("node:child_process");
const { lstatSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

async function trace(symbol, ...paths) {
  if (!symbol) throw new Error("Использование: node tools/trace.cjs <имя> [путь ...]");

  const root = execSync("npm root -g", { encoding: "utf8" }).trim();
  const { detectLanguage, isLanguageSupported, initGrammars, loadGrammarsForLanguages, extractFromSource } =
    require(join(root, "@google-cloud/spannercg/dist/extraction"));

  const args = ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...paths];
  const files = execFileSync("git", args, { encoding: "utf8" }).split("\0").filter(file =>
    file && isLanguageSupported(detectLanguage(file)) && lstatSync(file, { throwIfNoEntry: false })?.isFile()
  );
  if (!files.length) throw new Error("По указанным путям нет исходников на поддерживаемых языках.");

  await initGrammars();
  await loadGrammarsForLanguages([...new Set(files.map(file => detectLanguage(file)))]);
  for (const file of files) {
    const { nodes, unresolvedReferences, errors } = extractFromSource(file, readFileSync(file, "utf8"));
    for (const error of errors) {
      console.error(`${file}:${error.line ?? "?"}  ${error.message}`);
      process.exitCode = 1;
    }
    const names = new Map(nodes.map(node => [node.id, node.qualifiedName]));
    for (const node of nodes) {
      if (node.name === symbol || node.qualifiedName === symbol) {
        console.log(`${file}:${node.startLine}  ${node.kind} ${node.qualifiedName}`);
      }
    }
    for (const ref of unresolvedReferences) {
      if (ref.referenceKind !== "calls") continue;
      const from = names.get(ref.fromNodeId) ?? file;
      const to = ref.referenceName;
      if ([from, to].some(name => name === symbol || name.endsWith("." + symbol))) {
        console.log(`${file}:${ref.line}  ${from} -> ${to}`);
      }
    }
  }
}

trace(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
