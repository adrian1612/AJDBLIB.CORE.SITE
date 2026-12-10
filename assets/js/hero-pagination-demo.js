const code = `var page = db.QueryPaged<Person>(
    "SELECT Id, Name FROM dbo.People ORDER BY Id",
    pageNumber: 1,
    pageSize: 5
);

var people = page.Items;
long total = page.TotalRecords;`;

const records = [
  ["1", "Adrian"],
  ["2", "Michael"],
  ["3", "Sophia"],
  ["4", "Daniel"],
  ["5", "Olivia"],
  ["6", "Ethan"],
  ["7", "Isabella"],
  ["8", "Noah"],
  ["9", "Amelia"],
  ["10", "Lucas"],
  ["11", "Mia"],
  ["12", "James"],
  ["13", "Charlotte"],
  ["14", "Benjamin"],
  ["15", "Ava"],
  ["16", "Henry"],
  ["17", "Harper"],
  ["18", "Alexander"],
  ["19", "Evelyn"],
  ["20", "Mason"],
  ["21", "Ella"],
  ["22", "Logan"],
  ["23", "Grace"],
];

const pageSize = 5;
const root = document.querySelector(".hero-demo");

if (root) {
  const codeElement = root.querySelector("[data-demo-code]");
  const statusElement = root.querySelector("[data-demo-status]");
  const statusDot = root.querySelector("[data-demo-dot]");
  const caret = root.querySelector(".demo-caret");
  const codeTab = root.querySelector("[data-demo-tab=\"code\"]");
  const jsonTab = root.querySelector("[data-demo-tab=\"json\"]");
  const resultsTab = root.querySelector("[data-demo-tab=\"results\"]");
  const codePanel = root.querySelector("[data-demo-panel=\"code\"]");
  const jsonPanel = root.querySelector("[data-demo-panel=\"json\"]");
  const resultsPanel = root.querySelector("[data-demo-panel=\"results\"]");
  const jsonElement = root.querySelector("[data-demo-json]");
  const jsonEndpoint = root.querySelector("[data-demo-endpoint]");
  const rows = root.querySelector("[data-demo-rows]");
  const range = root.querySelector("[data-demo-range]");
  const pageLabel = root.querySelector("[data-demo-page]");
  const previous = root.querySelector("[data-demo-prev]");
  const next = root.querySelector("[data-demo-next]");
  const replay = root.querySelector("[data-demo-replay]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let currentPage = 1;
  let typingFrame = 0;
  let executionTimer = 0;
  let runToken = 0;

  function highlight(source) {
    const escaped = source.replace(/[&<>"]/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
    })[character]);

    const tokenPattern = /(\/\/[^\n]*|"[^"]*"|\b(?:var|long|new|using|int|true|false|null)\b|\b(?:QueryPaged|DbClient|Person|SqlConnection|DbClientOptions)\b|\b(?:Items|TotalRecords|SqlServer)\b|\b(?:pageNumber|pageSize)\b)/g;
    codeElement.innerHTML = escaped.replace(tokenPattern, (token) => {
      let className = "syntax-key";
      if (token.startsWith("//")) className = "syntax-comment";
      else if (token.startsWith('"')) className = "syntax-string";
      else if (/^(QueryPaged|DbClient|Person|SqlConnection|DbClientOptions)$/.test(token)) className = "syntax-type";
      else if (/^(Items|TotalRecords|SqlServer)$/.test(token)) className = "syntax-method";
      return '<span class="' + className + '">' + token + "</span>";
    });
  }

  function renderPage() {
    const start = (currentPage - 1) * pageSize;
    const visibleRecords = records.slice(start, start + pageSize);
    updateJsonResponse();
    rows.replaceChildren();

    for (const [id, name] of visibleRecords) {
      const row = document.createElement("tr");
      const idCell = document.createElement("td");
      const nameCell = document.createElement("td");
      idCell.textContent = id;
      nameCell.textContent = name;
      row.append(idCell, nameCell);
      rows.append(row);
    }

    const end = Math.min(start + pageSize, records.length);
    range.textContent = "Showing " + (start + 1) + "–" + end + " of " + records.length + " records";
    pageLabel.textContent = "Page " + currentPage + " of " + Math.ceil(records.length / pageSize);
    previous.disabled = currentPage === 1;
    next.disabled = end >= records.length;
  }

  function setStatus(message, state = "idle") {
    statusElement.textContent = message;
    statusDot.classList.toggle("is-running", state === "running");
    statusDot.classList.toggle("is-done", state === "done");
  }

  function activateTab(name) {
    const panels = { code: [codeTab, codePanel], json: [jsonTab, jsonPanel], results: [resultsTab, resultsPanel] };
    for (const [tabName, [tab, panel]] of Object.entries(panels)) {
      const active = tabName === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      panel.hidden = !active;
    }
  }

  function updateJsonResponse() {
    const start = (currentPage - 1) * pageSize;
    const payload = {
      items: records.slice(start, start + pageSize).map(([id, name]) => ({ id: Number(id), name })),
      pageNumber: currentPage,
      pageSize,
      totalRecords: records.length,
      totalPages: Math.ceil(records.length / pageSize)
    };
    jsonElement.textContent = JSON.stringify(payload, null, 2);
    jsonEndpoint.textContent = "GET /api/people?page=" + currentPage + "&pageSize=" + pageSize;
  }

  function showJson() {
    updateJsonResponse();
    jsonTab.disabled = false;
    activateTab("json");
    window.dispatchEvent(new CustomEvent("ajdb:query-response"));
    setStatus("Received JSON response · 200 OK", "running");
    executionTimer = window.setTimeout(() => {
      resultsTab.disabled = false;
      currentPage = 1;
      renderPage();
      activateTab("results");
      setStatus("Query completed · 23 records", "done");
    }, 1050);
  }

  function startDemo() {
    runToken += 1;
    const token = runToken;
    window.cancelAnimationFrame(typingFrame);
    window.clearTimeout(executionTimer);
    currentPage = 1;
    jsonTab.disabled = true;
    resultsTab.disabled = true;
    activateTab("code");
    caret.classList.remove("is-hidden");
    codeElement.textContent = "";
    setStatus("Typing pagination example…");

    if (reduceMotion.matches) {
      highlight(code);
      caret.classList.add("is-hidden");
      window.dispatchEvent(new CustomEvent("ajdb:query-start"));
      setStatus("Executing parameterized query…", "running");
      showJson();
      return;
    }

    let position = 0;
    let nextCharacterAt = 0;
    const typeNext = (timestamp) => {
      if (token !== runToken) return;
      if (!nextCharacterAt) nextCharacterAt = timestamp + 360;

      if (timestamp >= nextCharacterAt) {
        const remaining = code.length - position;
        const chunkSize = code.slice(position, position + 4).includes("\n") ? 1 : Math.min(4, remaining);
        position += chunkSize;
        codeElement.textContent = code.slice(0, position);
        nextCharacterAt = timestamp + (code[position - 1] === "\n" ? 105 : 32);
      }

      if (position < code.length) {
        typingFrame = window.requestAnimationFrame(typeNext);
        return;
      }

      highlight(code);
      caret.classList.add("is-hidden");
      window.dispatchEvent(new CustomEvent("ajdb:query-start"));
      setStatus("Executing parameterized query…", "running");
      executionTimer = window.setTimeout(() => {
        if (token === runToken) showJson();
      }, 650);
    };

    typingFrame = window.requestAnimationFrame(typeNext);
  }

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderPage();
      window.dispatchEvent(new CustomEvent("ajdb:query-page"));
    }
  });

  next.addEventListener("click", () => {
    if (currentPage < Math.ceil(records.length / pageSize)) {
      currentPage += 1;
      renderPage();
      window.dispatchEvent(new CustomEvent("ajdb:query-page"));
    }
  });

  renderPage();
  codeTab.addEventListener("click", () => activateTab("code"));
  jsonTab.addEventListener("click", () => {
    if (!jsonTab.disabled) activateTab("json");
  });
  resultsTab.addEventListener("click", () => {
    if (!resultsTab.disabled) activateTab("results");
  });
  replay.addEventListener("click", startDemo);
  startDemo();
}
