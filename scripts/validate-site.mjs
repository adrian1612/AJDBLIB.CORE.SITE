import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pages = ["index.html", "docs/index.html"];
const errors = [];
const warnings = [];

function reportError(message) {
  errors.push(message);
}

for (const page of pages) {
  const absolutePage = path.join(root, page);
  if (!fs.existsSync(absolutePage)) {
    reportError(`Missing page: ${page}`);
    continue;
  }

  const html = fs.readFileSync(absolutePage, "utf8");
  const ids = new Set();
  const duplicateIds = new Set();

  for (const match of html.matchAll(/\\bid\\s*=\\s*["']([^"']+)["']/gi)) {
    const id = match[1];
    if (ids.has(id)) duplicateIds.add(id);
    ids.add(id);
  }

  for (const id of duplicateIds) {
    reportError(`${page}: duplicate id="${id}"`);
  }

  for (const match of html.matchAll(/\\bhref\\s*=\\s*["']([^"']+)["']/gi)) {
    const href = match[1].trim();
    if (!href || href.startsWith("#") || /^(?:[a-z][a-z0-9+.-]*:|\\/\\/)/i.test(href)) {
      if (href.startsWith("#") && href.length > 1 && !ids.has(decodeURIComponent(href.slice(1)))) {
        reportError(`${page}: missing fragment target ${href}`);
      }
      continue;
    }

    let pathname;
    let fragment;
    try {
      const parsed = new URL(href, "https://local.invalid/");
      pathname = decodeURIComponent(parsed.pathname);
      fragment = parsed.hash ? decodeURIComponent(parsed.hash.slice(1)) : "";
    } catch {
      reportError(`${page}: invalid href ${href}`);
      continue;
    }

    const target = path.resolve(path.dirname(absolutePage), `.${pathname}`);
    if (!target.startsWith(root + path.sep) && target !== root) {
      reportError(`${page}: href escapes site root: ${href}`);
      continue;
    }

    let resolved = target;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      resolved = path.join(resolved, "index.html");
    }
    if (!fs.existsSync(resolved)) {
      reportError(`${page}: missing local target ${href}`);
      continue;
    }

    if (fragment && resolved.endsWith(".html")) {
      const targetHtml = fs.readFileSync(resolved, "utf8");
      const targetIds = new Set([...targetHtml.matchAll(/\\bid\\s*=\\s*["']([^"']+)["']/gi)].map(item => item[1]));
      if (!targetIds.has(fragment)) reportError(`${page}: ${href} points to a missing fragment`);
    }
  }

  if (!/<title>\\s*[^<]+\\s*<\\/title>/i.test(html)) {
    reportError(`${page}: missing or empty title element`);
  }
  if (!/<html\\b[^>]*\\blang=["'][^"']+["']/i.test(html)) {
    reportError(`${page}: missing html lang attribute`);
  }
}

for (const stylesheet of ["assets/css/site.css", "assets/css/docs.css"]) {
  const absolute = path.join(root, stylesheet);
  if (!fs.existsSync(absolute) || fs.statSync(absolute).size === 0) {
    reportError(`Missing or empty generated stylesheet: ${stylesheet}. Run npm run build first.`);
  }
}

if (errors.length) {
  console.error("Site validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Site validation passed for ${pages.length} HTML pages and both generated stylesheets.`);
}
