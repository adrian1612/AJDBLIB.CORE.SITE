# AJDBLIB CORE — Website

Public product and documentation website for AJDBLIB CORE.

## Local development

Requirements: Node.js 22 or later.

```bash
npm install
npm run watch
```

Open `index.html` in a local static server after the CSS build. The production build is run with `npm run build`. The generated stylesheet is `assets/css/site.css`.

## Styling

The site uses Tailwind CSS v4. Design tokens are defined in `src/styles.css`; compiled production CSS is generated at `assets/css/site.css`. Existing page-specific component selectors are retained in Tailwind's component layer during the migration, while new UI should use Tailwind utilities and shared theme tokens.

## Deployment

GitHub Actions builds Tailwind CSS and deploys the site to GitHub Pages on every push to `main`. In repository Settings → Pages, set the build and deployment source to **GitHub Actions**.

The workflow publishes the repository contents after building. It does not publish source-repository secrets or AJDBLIB CORE's private library source.

## Site content

The landing page describes the product family, database providers, capabilities, package lineup, getting-started direction, and license summary. The documentation page contains the developer guides and API reference.
