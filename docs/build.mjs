// node docs/build.mjs refreshes the offline edition. CI passes --pages <new directory>.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const pages = process.argv[2] === "--pages";
const out = pages ? process.argv[3] : "docs";
const repo = "https://github.com/OutisNyel/lab-notes";
const tracked = execFileSync("git", ["ls-files", "-z", "--", "lib", "inbox", "now", "ref", "img"],
  { encoding: "utf8" }).split("\0").filter(Boolean);

const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const encode = path => path.split("/").map(encodeURIComponent).join("/");

// Follow a note moved with git mv, but never guess between duplicates or list private drafts.
function resolve(path) {
  if (/^(lib|inbox|now|ref)\/$/.test(path) || tracked.includes(path)) return path;
  const matches = tracked.filter(file => basename(file) === basename(path));
  if (matches.length !== 1) throw new Error(`Check missing or ambiguous README link: ${path}`);
  return matches[0];
}

function href(target) {
  if (/^https?:\/\//.test(target)) return target;
  const [path, hash] = target.split("#");
  const kind = path.endsWith("/") ? "tree" : "blob";
  const base = pages ? `${repo}/${kind}/main/` : "../";
  return base + path + (hash ? "#" + hash : "");
}

function link(label, target) {
  return `<a href="${escape(href(target))}">${escape(label)}</a>`;
}

// README uses one paragraph, linked directory headings, lists and inline math.
function inline(text) {
  return escape(text)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) =>
      `<a href="${href(url)}">${label}</a>`)
    .replace(/\$([^$]+)\$/g, (_, formula) => "<i>" + formula
      .replaceAll("\\top", "⊤").replaceAll("-", "−")
      .replace(/_\{([^}]+)\}|_(\w)/g, (_, group, char) => `<sub>${group || char}</sub>`)
      .replace(/\^(.)/g, "<sup>$1</sup>") + "</i>");
}

const original = readFileSync("README.md", "utf8");
const readme = original.replace(/\]\(((?:lib|now|inbox|ref|img)\/[^)#]*)(#[^)]*)?\)/g,
  (_, path, hash = "") => `](${encode(resolve(decodeURIComponent(path)))}${hash})`);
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
if (pages) {
  // Only these files enter the Pages artifact. Papers, notes and diagrams stay on GitHub.
  mkdirSync(out);
  mkdirSync(join(out, "img"));
  mkdirSync(join(out, "vendor"));
  copyFileSync("img/orbit.svg", join(out, "img/orbit.svg"));
  html = html.replaceAll("../img/orbit.svg", "./img/orbit.svg");
  for (const file of ["paper.css", "headline.js", "vendor/pretext-1.0.0.js", "vendor/pretext-LICENSE.txt",
    "vendor/instrument-serif-latin-400-normal.woff2", "vendor/instrument-serif-latin-400-italic.woff2",
    "vendor/instrument-serif-LICENSE.txt"]) {
    copyFileSync(join("docs", file), join(out, file));
  }
} else if (original !== readme) {
  writeFileSync("README.md", readme);
}
writeFileSync(join(out, "index.html"), html);
