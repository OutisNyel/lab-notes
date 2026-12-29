import { randomUUID } from "node:crypto";
import { katex } from "@mdit/plugin-katex";
import GithubSlugger, { slug } from "github-slugger";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";

function safeUrl(value, kind) {
  if (typeof value !== "string" || !value.trim() || /[\x00-\x1f\x7f\\]/.test(value)) return false;
  const url = value.trim();
  return !url.startsWith("//") && (!/^[a-z][a-z\d+.-]*:/i.test(url) ||
    /^https?:\/\//i.test(url) || (kind === "link" && /^mailto:/i.test(url)));
}

// Markdown and raw HTML share the same URL policy, including after local path mapping.
function mapUrl(rewriteUrl) {
  return (tagName, attribs) => {
    const [key, kind] = tagName === "img" ? ["src", "image"] : ["href", "link"];
    const source = attribs[key];
    const target = safeUrl(source, kind) && rewriteUrl(source.trim(), kind);
    if (safeUrl(target, kind)) attribs[key] = target;
    else delete attribs[key];
    return { tagName, attribs };
  };
}

export function renderNote(markdown, { rewriteUrl = url => url } = {}) {
  const slugs = new GithubSlugger();
  const math = [];
  // Keep KaTeX's generated MathML, SVG and styles outside the note HTML allowlist.
  const marker = "note-math-" + randomUUID();
  const md = new MarkdownIt({ html: true, breaks: true }).use(katex, {
    delimiters: "all", trust: false, maxSize: 50, output: "htmlAndMathml",
    transformer(html) {
      const index = math.push(html.replace(/[ \t]+$/gm, "")) - 1;
      return `<${marker} data-i="${index}"></${marker}>`;
    }
  });
  // Leave Unicode paths and existing percent escapes to the site's resolver.
  md.normalizeLink = url => url;
  md.renderer.rules.heading_open = (tokens, index, options, env, renderer) => {
    const title = tokens[index + 1].children.filter(t => t.type !== "html_inline")
      .map(t => t.content).join("").trim();
    tokens[index].attrSet("id", slugs.slug(slug(title) || "section"));
    return renderer.renderToken(tokens, index, options);
  };

  const map = mapUrl(rewriteUrl);
  const html = sanitizeHtml(md.render(markdown), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "details", "summary", "del", "img", marker],
    allowedAttributes: {
      "*": ["id", "title"], a: ["href", "name"], img: ["src", "alt", "width", "height"],
      ol: ["start"], th: ["style", "colspan", "rowspan"], td: ["style", "colspan", "rowspan"],
      [marker]: ["data-i"]
    },
    allowedClasses: { code: ["language-*"] },
    allowedStyles: { "*": { "text-align": [/^(left|right|center)$/] } },
    allowedSchemes: ["https", "http", "mailto"], allowProtocolRelative: false,
    transformTags: { a: map, img: map }
  });
  return html.replace(new RegExp(`<${marker} data-i="(\\d+)"></${marker}>`, "g"),
    (_, index) => math[index]);
}
