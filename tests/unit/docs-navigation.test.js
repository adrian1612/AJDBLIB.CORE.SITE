// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { filterNavigation } from "../../assets/js/docs-navigation.js";

function createNavigation() {
  const nav = document.createElement("aside");
  nav.innerHTML = `
    <strong>Start here</strong>
    <a href="#overview">Overview</a>
    <a href="#install">Installation</a>
    <strong>Core API</strong>
    <a href="#query">Query methods</a>
  `;
  return nav;
}

describe("filterNavigation", () => {
  it("shows matching links and their group only", () => {
    const nav = createNavigation();
    const result = filterNavigation(nav, "install");

    expect(result).toEqual({ visibleLinks: 1, visibleGroups: 1 });
    expect(nav.querySelector('a[href="#install"]').hidden).toBe(false);
    expect(nav.querySelector('a[href="#overview"]').hidden).toBe(true);
    expect(nav.querySelectorAll("strong")[0].hidden).toBe(false);
    expect(nav.querySelectorAll("strong")[1].hidden).toBe(true);
  });

  it("restores all links when the query is cleared", () => {
    const nav = createNavigation();
    filterNavigation(nav, "install");
    const result = filterNavigation(nav, "");

    expect(result).toEqual({ visibleLinks: 3, visibleGroups: 2 });
    expect([...nav.querySelectorAll("a")].every((link) => !link.hidden)).toBe(true);
    expect([...nav.querySelectorAll("strong")].every((group) => !group.hidden)).toBe(true);
  });

  it("matches case-insensitively and trims whitespace", () => {
    const nav = createNavigation();
    const result = filterNavigation(nav, "  QUERY  ");

    expect(result.visibleLinks).toBe(1);
    expect(nav.querySelector('a[href="#query"]').hidden).toBe(false);
  });

  it("safely handles a missing navigation element", () => {
    expect(filterNavigation(null, "anything")).toEqual({
      visibleLinks: 0,
      visibleGroups: 0,
    });
  });
});
