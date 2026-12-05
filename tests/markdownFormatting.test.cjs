const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");

const helperPath = path.join(__dirname, "../lib/remarkPreserveLineBreaks.ts");
const helperSource = fs.readFileSync(helperPath, "utf8");
const compiled = ts.transpileModule(helperSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const helperModule = new Module(helperPath, module);
helperModule.filename = helperPath;
helperModule.paths = Module._nodeModulePaths(path.dirname(helperPath));
helperModule._compile(compiled, helperPath);
const { normalizeScreenplayDialogue, remarkPreserveLineBreaks } = helperModule.exports;

test("speaker labels become dash-led paragraphs with or without colon spacing", () => {
  assert.equal(normalizeScreenplayDialogue("Лёша:— Где ты?"), "— Лёша: Где ты?");
  assert.equal(normalizeScreenplayDialogue("Лёша: — Где ты?"), "— Лёша: Где ты?");
  assert.equal(normalizeScreenplayDialogue("Плюгавый:\n— Я здесь."), "— Плюгавый: Я здесь.");
  assert.equal(normalizeScreenplayDialogue("Муж:\n\n— Я приехал."), "— Муж: Я приехал.");
});

test("narrative attribution is left intact", () => {
  const text = "Лёша недоверчиво нахмурился:\n\n— Всё хорошо?";
  assert.equal(normalizeScreenplayDialogue(text), text);
});

test("soft line breaks in verse become explicit Markdown breaks and stanzas stay separate", async () => {
  const [{ unified }, remarkParse] = await Promise.all([import("unified"), import("remark-parse")]);
  const processor = unified().use(remarkParse.default).use(remarkPreserveLineBreaks);
  const tree = await processor.run(processor.parse("строка первая\nстрока вторая\n\nновая строфа"));

  assert.equal(tree.children.length, 2);
  assert.deepEqual(tree.children[0].children, [
    { type: "text", value: "строка первая" },
    { type: "break" },
    { type: "text", value: "строка вторая" },
  ]);
  assert.equal(tree.children[1].children[0].type, "text");
  assert.equal(tree.children[1].children[0].value, "новая строфа");
});
