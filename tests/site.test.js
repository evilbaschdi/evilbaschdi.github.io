const siteScript = "../js/site.js";

function loadSiteScript() {
  jest.isolateModules(() => {
    require(siteScript);
  });
}

function setUpPage() {
  document.head.innerHTML = `
    <meta name="theme-color" content="#202020">
    <meta name="description" data-page-description>
    <meta property="og:title">
    <meta property="og:description">
    <meta property="og:locale">
  `;
  document.body.innerHTML = `
    <button id="theme-toggle"><span></span></button>
    <div class="language-switch">
      <button data-language="de"></button>
      <button data-language="en"></button>
    </div>
    <span data-i18n="nav.info"></span>
    <button class="collapsible-header" aria-expanded="false"></button>
    <div></div>
    <span id="year"></span>
  `;
  document.body.dataset.page = "home";
  document.documentElement.lang = "de";
  document.documentElement.dataset.theme = "dark";
}

describe("site.js", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-06-15T12:00:00") });
    localStorage.clear();
    setUpPage();
    loadSiteScript();
  });

  afterEach(() => {
    jest.useRealTimers();
    localStorage.clear();
  });

  test("changes translated page metadata and language button state", () => {
    document.querySelector('[data-language="en"]').click();

    expect(document.documentElement.lang).toBe("en");
    expect(document.querySelector("[data-i18n='nav.info']").textContent).toBe("About");
    expect(document.querySelector('[data-page-description]').content).toContain(
      "software developer"
    );
    expect(document.querySelector('[data-language="en"]').getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(document.querySelector('[data-language="de"]').getAttribute("aria-pressed")).toBe(
      "false"
    );
    expect(document.querySelector('meta[property="og:locale"]').content).toBe("en_US");
  });

  test("toggles the theme and persists the selection", () => {
    document.getElementById("theme-toggle").click();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.getElementById("theme-toggle").getAttribute("aria-checked")).toBe("false");
    expect(document.querySelector('meta[name="theme-color"]').content).toBe("#f3f4ed");
    expect(localStorage.getItem("evilbaschdi-theme")).toBe("light");
  });

  test("toggles a collapsible section and updates its expanded state", () => {
    const header = document.querySelector(".collapsible-header");
    const content = header.nextElementSibling;

    header.click();

    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect(header.classList.contains("active")).toBe(true);
    expect(content.classList.contains("active")).toBe(true);
  });
});
