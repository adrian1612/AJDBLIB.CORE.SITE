# AJDBLIB CORE — Website

Public product and documentation website for AJDBLIB CORE.

## Local development

Requirements: Node.js 22 or later.

Install dependencies:

```bash
npm install
```

Build both production stylesheets:

```bash
npm run build
```

Run the homepage watcher in one terminal:

```bash
npm run watch
```

Run the documentation watcher in a second terminal:

```bash
npm run watch:docs
```

Serve the repository root with a local static server and open `index.html`. The documentation is available at `docs/`.

## Frontend quality checks

Run the JavaScript unit tests:

```bash
npm run test:unit
```

Run browser tests (Chromium, mobile Chromium, Firefox, and WebKit):

```bash
npx playwright install chromium firefox webkit
npm run test:e2e
```

Run the complete test suite:

```bash
npm test
```

The browser suite covers core navigation, documentation search and keyboard input, topbar hover styling, responsive overflow at multiple viewport widths, uncaught JavaScript errors, failed first-party assets, and serious/critical axe accessibility findings. It also saves full-page screenshots as CI artifacts for visual review. These screenshots are review evidence, not automated pixel-diff visual regression baselines.

Validate local links, fragment targets, duplicate IDs, page metadata, and generated stylesheet outputs:

```bash
npm run validate
```

Run validation after `npm run build`, because the validator checks that both compiled stylesheets exist.

## Styling

The site uses Tailwind CSS v4. Homepage and documentation styles are compiled separately from `src/styles.css` and `src/docs.css` into `assets/css/site.css` and `assets/css/docs.css`. Shared theme tokens currently live in each CSS entry point; keep them aligned when changing the design system.

## Deployment

GitHub Actions builds both stylesheets, runs unit and cross-browser tests, validates local site references, assembles the Pages artifact, and deploys to GitHub Pages on every push to `main`. Deployment is blocked unless the build-and-test job succeeds. In repository Settings → Pages, set the build and deployment source to **GitHub Actions**.

The build job has read-only repository permissions. The deployment job receives only the Pages and OIDC permissions it needs. The workflow uses Node.js 22. Browser traces, screenshots, and other Playwright evidence are uploaded for 14 days, including on test failures.

## Site content

The landing page describes the product family, database providers, capabilities, package lineup, getting-started direction, and license summary. The About page explains the project's SQL-first philosophy, product family, and licensing model. The documentation page contains the developer guides and API reference.
