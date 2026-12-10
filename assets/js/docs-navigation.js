export function filterNavigation(nav, query) {
  if (!nav) return { visibleLinks: 0, visibleGroups: 0 };

  const normalizedQuery = String(query ?? "").trim().toLowerCase();
  const links = [...nav.querySelectorAll("a")];

  for (const link of links) {
    link.hidden = !link.textContent.toLowerCase().includes(normalizedQuery);
  }

  const groups = [...nav.querySelectorAll("strong")];
  for (const group of groups) {
    let next = group.nextElementSibling;
    let hasVisibleLink = false;

    while (next && next.tagName !== "STRONG") {
      if (next.tagName === "A" && !next.hidden) hasVisibleLink = true;
      next = next.nextElementSibling;
    }

    group.hidden = !hasVisibleLink;
  }

  return {
    visibleLinks: links.filter((link) => !link.hidden).length,
    visibleGroups: groups.filter((group) => !group.hidden).length,
  };
}
