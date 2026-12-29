// node docs/build.mjs refreshes the offline edition. CI passes --pages <new directory>.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, lstatSync, unlinkSync } from "node:fs";
import { posix } from "node:path";
import { renderNote } from "./render-note.mjs";

const { basename, dirname, join, relative } = posix;

const pages = process.argv[2] === "--pages";
const out = pages ? process.argv[3] : "docs";
const repo = "https://github.com/OutisNyel/lab-notes";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\0").filter(Boolean);
const tracked = new Set(git("ls-files", "-z", "--", "lib", "inbox", "now", "ref", "img"));
// Only this first-party diagram may ship as standalone HTML.
const diagram = "now/minimax-m4-topology.html";
const diagramURL = `https://outisnyel.github.io/lab-notes/${diagram}`;
const standalone = new Set();
const notes = new Set();
const images = new Set(["img/orbit.svg"]);
const titles = new Map();
const fragments = [];
const home = "README.md";
const page = file => file === home ? "index.html" : file.replace(/\.md$/i, ".html");

const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const encode = path => path.split("/").map(encodeURIComponent).join("/").replaceAll("(", "%28").replaceAll(")", "%29");
const decode = path => decodeURIComponent(path.replace(/%(?![\da-f]{2})/gi, "%25"));

// Consult Git only for outdated paths. Follow staged moves and committed rename chains.
let renames;
function resolve(path) {
  if (path === home || /^(lib|inbox|now|ref)\/$/.test(path) || tracked.has(path)) return path;
  if (!renames) {
    renames = new Map();
    const args = ["--diff-filter=R", "-M", "--name-status", "-z"];
    const moves = [...git("log", "--reverse", "--format=", ...args), ...git("diff", "--cached", ...args)];
    for (let i = 0; i < moves.length; i += 3) renames.set(moves[i + 1], moves[i + 2]);
  }
  const seen = new Set();
  while (renames.has(path) && !seen.has(path)) {
    seen.add(path);
    path = renames.get(path);
    if (tracked.has(path)) return path;
  }
  const matches = [...tracked].filter(file => basename(file) === basename(path));
  if (matches.length !== 1) throw new Error(`Missing or ambiguous link: ${path}`);
  return matches[0];
}

function source(file) {
  const kind = file.endsWith("/") ? "tree" : "blob";
  return `${repo}/${kind}/main/${encode(file)}`;
}

function href(target, from = home, kind = "link") {
  // The GitHub README links to Pages. Resolve that exact URL locally in both builds.
  if (target.split(/[?#]/, 1)[0] === diagramURL) {
    target = "/" + diagram + target.slice(diagramURL.length);
  }
  if (/^(https?:\/\/|mailto:)/i.test(target)) return target;
  const [, path, suffix] = target.match(/^([^?#]*)(.*)$/);
  const local = decode(path).replaceAll("\\", "/");
  const file = path ? resolve(local.startsWith("/") ? local.replace(/^\/(lab-notes\/)?/, "")
    : join(dirname(from), local)) : from;
  const dir = dirname(page(from));
  const offline = encode(relative(dir, "../" + file)) + (file.endsWith("/") ? "/" : "");
  if (/\.(png|jpe?g|gif|webp|avif)$/i.test(file) || file === "img/orbit.svg") {
    images.add(file);
    return (pages ? encode(relative(dir, file)) : offline) + suffix;
  }
  if (kind === "image") throw new Error(`Unsupported image: ${file}`);
  if (file === home || file === diagram || /^(now|inbox|lib|ref)\/.+\.md$/i.test(file)) {
    if (file === diagram) standalone.add(file);
    else if (file !== home) notes.add(file);
    const hash = suffix.split("#")[1];
    if (hash) fragments.push({ from, file, hash: decode(hash) });
    if (file === diagram && !pages) return offline + suffix;
    return (path ? encode(relative(dir, page(file))) : "") + suffix;
  }
  // Keep archives off the Pages origin, including HTML saved from third-party sites.
  return (pages || /\.html?$/i.test(file) ? source(file) : offline) + suffix;
}

function link(label, target) {
  return `<a href="${escape(href(target))}">${escape(label)}</a>`;
}

// README uses one paragraph, linked directory headings, lists and inline math.
function inline(text) {
  return escape(text)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) =>
      `<a href="${escape(href(url.replaceAll("&amp;", "&")))}">${label}</a>`)
    .replace(/\$([^$]+)\$/g, (_, formula) => "<i>" + formula
      .replaceAll("\\top", "⊤").replaceAll("-", "−")
      .replace(/_\{([^}]+)\}|_(\w)/g, (_, group, char) => `<sub>${group || char}</sub>`)
      .replace(/\^(.)/g, "<sup>$1</sup>") + "</i>");
}

const original = readFileSync("README.md", "utf8");
const readme = original.replace(/\]\(((?:lib|now|inbox|ref|img)\/[^)?#]*)([?#][^)]*)?\)/g,
  (_, path, suffix = "") => `](${encode(resolve(decode(path)))}${suffix})`);
const intro = readme.split(/\r?\n/).find(line => line && !/^[#\[<]/.test(line));
const sections = new Map();
const headings = /^## (.+?) · \[(lib|inbox|now|ref)\]\(\2\/\)/gm;
for (const [, label, dir] of readme.matchAll(headings)) {
  sections.set(dir, { label, items: [] });
}
if (sections.size !== 4 || !intro) throw new Error("Check README introduction and directory headings");

const [guide, rest] = readme.split("<!-- activity:start -->");
if (!rest?.includes("<!-- activity:end -->")) throw new Error("Missing README activity markers");
const activity = rest.split("<!-- activity:end -->")[0];
let current;
for (const line of guide.split(/\r?\n/)) {
  const heading = line.match(/^## .*?\[(lib|inbox|now|ref)\]/);
  if (heading) current = heading[1];
  const entry = line.match(/^(?:-|\d+\.) \[([^\]]+)\]\(([^)]+)\)\s*(.*)$/);
  if (!entry) continue;
  const [, title, target, description] = entry;
  titles.set(decode(target.split(/[?#]/)[0]), title);
  const dir = target.split("/")[0];
  const group = sections.get(dir) ?? sections.get(current);
  const lang = /[\u4e00-\u9fff]/.test(title) ? "zh-CN" : "en";
  group.items.push(`<li><h3 lang="${lang}">${link(title, target)}</h3><p>${inline(description)}</p></li>`);
}

const columns = Array.from(sections, ([dir, { label, items }]) => `      <section>
        <h2><a href="${href(dir + "/")}">${dir}<span aria-hidden="true">↗</span><small>${escape(label)}</small></a></h2>
        <ul>
          ${items.join("\n          ")}
        </ul>
      </section>`);
const updates = activity.split(/\r?\n/).filter(line => line.startsWith("- ")).map(line => {
  const match = line.match(/^- (\S+) \[([^\]]+)\]\(([^)]+)\)\s*(.*)$/);
  if (!match) return `<li>${inline(line.slice(2))}</li>`;
  const [, date, title, target, text] = match;
  return `<li><span>${escape(date)}</span>${link(title, target)}<p>${inline(text)}</p></li>`;
});
const main = `<main>
    <p class="intro">${escape(intro)}</p>
    <div class="columns">
${columns.join("\n")}
    </div>
    <section class="activity">
      <h2>近期动态</h2>
      <ul>
        ${updates.join("\n        ")}
      </ul>
    </section>
  </main>`;

const shell = readFileSync("docs/index.html", "utf8").replaceAll("\r\n", "\n");
if (!shell.includes("<main>") || !shell.includes("</main>")) throw new Error("Missing main in docs/index.html");
let html = shell.replace(/<main>[\s\S]*?<\/main>/, () => main);

function checkFile(file) {
  if (!tracked.has(file) || !lstatSync(file).isFile()) throw new Error(`Expected tracked file: ${file}`);
}

// Iterating the set also visits new links discovered in the body, once per note.
const marker = "<!-- Generated by docs/build.mjs. Edit the Markdown source. -->";
const rendered = new Map();
for (const file of notes) {
  checkFile(file);
  const body = renderNote(readFileSync(file, "utf8"), {
    rewriteUrl: (url, kind) => href(url, file, kind)
  });
  const title = escape(titles.get(file) ?? basename(file).replace(/\.md$/i, ""));
  const heading = /<h1\b/i.test(body) ? "" : `<h1>${title}</h1>\n`;
  const root = relative(dirname(page(file)), ".");
  const originalUrl = pages ? source(file) : `${root}/../${encode(file)}`;
  rendered.set(file, `<!doctype html>
${marker}
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Lab Notes</title>
  <link rel="icon" href="${href("/img/orbit.svg", file, "image")}" type="image/svg+xml">
  <link rel="stylesheet" href="${root}/vendor/katex/katex.css">
  <link rel="stylesheet" href="${root}/note.css">
</head>
<body class="note-page">
  <header class="note-nav">
    <a href="${root}/index.html">← Lab Notes</a>
    <a href="${escape(originalUrl)}">Markdown 原文</a>
  </header>
  <main><article class="note-body">
${heading}${body}</article></main>
</body>
</html>
`);
}
for (const file of standalone) checkFile(file);
for (const { from, file, hash } of fragments) {
  const target = file === home ? html : rendered.get(file) ?? readFileSync(file, "utf8");
  if (!target.includes(` id="${escape(hash)}"`) && !target.includes(` name="${escape(hash)}"`)) {
    throw new Error(`Broken anchor in ${from}: ${file}#${hash}`);
  }
}
for (const image of images) checkFile(image);

function destination(file) {
  const path = join(out, file);
  mkdirSync(dirname(path), { recursive: true });
  return path;
}

if (pages) {
  mkdirSync(out);
  for (const file of standalone) copyFileSync(file, destination(file));
  for (const image of images) copyFileSync(image, destination(image));
  html = html.replaceAll("../img/orbit.svg", "./img/orbit.svg");
  for (const file of ["note.css", "paper.css", "headline.js", "vendor/pretext-1.0.0.js", "vendor/pretext-LICENSE.txt",
    "vendor/instrument-serif-latin-400-normal.woff2", "vendor/instrument-serif-latin-400-italic.woff2",
    "vendor/instrument-serif-LICENSE.txt"]) {
    copyFileSync(join("docs", file), destination(file));
  }
} else {
  if (original !== readme) writeFileSync(home, readme);
  // Retire only our own previously published pages when a note moves or is delisted.
  const current = new Set([...notes].map(file => join(out, page(file))));
  const modified = new Set(git("ls-files", "-m", "-z", "--", "docs"));
  for (const file of git("ls-files", "-z", "--", "docs/now", "docs/lib", "docs/inbox", "docs/ref")) {
    if (!file.endsWith(".html") || current.has(file) || modified.has(file)) continue;
    if (readFileSync(file, "utf8").split(/\r?\n/, 2)[1] === marker) unlinkSync(file);
  }
}

// Ship KaTeX's local WOFF2 faces and license, without network or browser-side rendering.
const katex = "node_modules/katex";
const css = readFileSync(`${katex}/dist/katex.css`, "utf8")
  .replace(/format\("woff2"\),[^;]+;/g, 'format("woff2");');
writeFileSync(destination("vendor/katex/katex.css"), css);
copyFileSync(`${katex}/LICENSE`, destination("vendor/katex/LICENSE.txt"));
for (const [, font] of css.matchAll(/url\((fonts\/[\w-]+\.woff2)\)/g)) {
  copyFileSync(`${katex}/dist/${font}`, destination(`vendor/katex/${font}`));
}
for (const [file, content] of rendered) writeFileSync(destination(page(file)), content);
writeFileSync(join(out, "index.html"), html);
