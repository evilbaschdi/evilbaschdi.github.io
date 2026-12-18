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

function loadSiteOnDate(date, { reducedMotion = false } = {}) {
  jest.setSystemTime(date);
  setUpPage();

  const context = Object.fromEntries([
    "arc", "beginPath", "clearRect", "clip", "closePath", "fill",
    "fillRect", "lineTo", "moveTo", "rect", "restore", "rotate",
    "save", "setTransform", "stroke", "translate"
  ].map(method => [method, jest.fn()]));
  const animationFrames = [];

  window.matchMedia = () => ({ matches: reducedMotion });
  window.HTMLCanvasElement.prototype.getContext = () => context;
  jest.spyOn(window.Math, "random").mockReturnValue(0.9);
  window.requestAnimationFrame = callback => {
    animationFrames.push(callback);
    return animationFrames.length;
  };
  window.cancelAnimationFrame = jest.fn();
  loadSiteScript();

  return {
    context,
    drawFrame() {
      animationFrames.shift()?.(Date.now());
    }
  };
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
    jest.restoreAllMocks();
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

describe("December snow", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-01T12:00:00") });
  });

  afterEach(() => {
    jest.useRealTimers();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  test("runs only in December and respects reduced-motion preferences", () => {
    loadSiteOnDate(new Date("2026-11-30T12:00:00"));
    expect(document.querySelector(".snowfall-canvas")).toBeNull();
    expect(document.querySelector(".snowplow")).toBeNull();

    loadSiteOnDate(new Date("2026-12-24T12:00:00"), { reducedMotion: true });
    expect(document.querySelector(".snowfall-canvas")).toBeNull();
    expect(document.querySelector(".snowplow")).toBeNull();
  });

  test("accumulates snow every ten seconds and clears it with a plow after a minute", () => {
    const { context, drawFrame } = loadSiteOnDate(new Date("2026-12-01T12:00:00"));
    const snowplow = document.querySelector(".snowplow");

    expect(snowplow.getAttribute("viewBox")).toBe("0 0 220 100");
    expect(snowplow.style.visibility).toBe("hidden");

    drawFrame();
    expect(context.closePath).not.toHaveBeenCalled();

    jest.advanceTimersByTime(10 * 1000);
    drawFrame();
    expect(context.closePath).toHaveBeenCalled();
    expect(context.lineTo).toHaveBeenCalledWith(0, window.innerHeight - 4);

    jest.advanceTimersByTime(49_999);
    drawFrame();
    expect(snowplow.style.visibility).toBe("hidden");

    jest.advanceTimersByTime(1);
    drawFrame();
    expect(snowplow.style.visibility).toBe("visible");
    expect(snowplow.style.transform).toMatch(/^translate3d\(-\d/);
    expect(snowplow.style.getPropertyValue("--snowplow-cab")).toBe("#9ab66b");
    const expectedBottom = -Math.min(192, Math.max(128, window.innerWidth * 0.18)) * 100 / 220 * 0.08;
    expect(Number.parseFloat(snowplow.style.bottom)).toBeCloseTo(expectedBottom);

    context.closePath.mockClear();
    jest.advanceTimersByTime(7000);
    drawFrame();
    expect(snowplow.style.visibility).toBe("hidden");
    expect(context.closePath).not.toHaveBeenCalled();
  });

  test("adds star sparkles on December 24, 25, and 26", () => {
    const ordinaryDay = loadSiteOnDate(new Date("2026-12-23T12:00:00"));
    ordinaryDay.drawFrame();
    expect(ordinaryDay.context.stroke).not.toHaveBeenCalled();

    for (const day of [24, 25, 26]) {
      const holiday = loadSiteOnDate(new Date(`2026-12-${day}T12:00:00`));
      holiday.drawFrame();
      expect(holiday.context.stroke).toHaveBeenCalledTimes(14);
      expect(holiday.context.strokeStyle).toBe("#ffd166");
    }
  });

  test("adds fireworks and sparkler effects on December 31", () => {
    const newYear = loadSiteOnDate(new Date("2026-12-31T23:59:00"));
    const rocketColors = [];
    newYear.context.stroke.mockImplementation(() => {
      if (newYear.context.lineWidth === 2.5) {
        rocketColors.push(newYear.context.strokeStyle);
      }
    });

    newYear.drawFrame();
    const launchStrokes = newYear.context.stroke.mock.calls.length;
    expect(newYear.context.strokeStyle).toBe("#ffd166");
    expect(rocketColors[rocketColors.length - 1]).toBe("#ffd166");

    jest.advanceTimersByTime(1100);
    newYear.drawFrame();

    expect(launchStrokes).toBeGreaterThan(0);
    expect(newYear.context.stroke.mock.calls.length).toBeGreaterThan(launchStrokes);

    let delayUntilNextRocket = 1700;
    for (const color of ["#fff0a6", "#4f78aa", "#bd4d58"]) {
      jest.advanceTimersByTime(delayUntilNextRocket);
      newYear.drawFrame();
      expect(rocketColors[rocketColors.length - 1]).toBe(color);
      delayUntilNextRocket = 2800;
    }
  });
});
