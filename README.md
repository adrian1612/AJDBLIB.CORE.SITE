# AJDBLIB CORE — Website

Public product and documentation website for AJDBLIB CORE.

## Local preview

Open `index.html` in a browser. The site is static HTML/CSS and has no build step or runtime dependency.

## GitHub Pages deployment

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. GitHub Pages will publish the site at:

   https://adrian1612.github.io/AJDBLIB.CORE.SITE/

The site is intentionally kept separate from the private AJDBLIB.CORE source repository. Do not put source code, secrets, connection strings, private design notes, or unreleased internal implementation details here.

## Before the first public package release

- Confirm the public Pages URL is live.
- Update `PackageProjectUrl` in all seven AJDBLIB CORE package projects to the public site URL.
- Keep `RepositoryUrl` pointed at the private source repository only if you intentionally want that metadata visible; otherwise omit it from public package metadata.
- Add the public documentation URL to each package README.
- Add versioned installation instructions only after the matching packages are published.
- Keep the license wording aligned with the LICENSE file shipped in the packages.

## Site content

The current landing page describes the product family, supported database providers, key capabilities, package lineup, getting-started direction, and license summary. Expand it with detailed guides and examples as the public API stabilizes.
