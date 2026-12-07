const terminalScript = "../js/terminal.js";

function loadTerminalScript() {
  jest.isolateModules(() => {
    require(terminalScript);
  });
}

describe("terminal.js", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    document.documentElement.lang = "de";
    document.body.innerHTML = `
      <span class="prompt">visitor@homepage:~$</span>
      <div id="terminal-output"></div>
    `;
    jest.spyOn(window, "scrollTo").mockImplementation(() => {});
    window.requestAnimationFrame = callback => {
      callback(0);
      return 1;
    };
    loadTerminalScript();
    document.dispatchEvent(new Event("DOMContentLoaded"));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete window.requestAnimationFrame;
  });

  test("renders localized commands and content when the site language changes", () => {
    const output = document.getElementById("terminal-output");
    expect(output.textContent).toContain("willkommen");

    document.dispatchEvent(
      new CustomEvent("site-language-change", { detail: { language: "en" } })
    );

    expect(output.textContent).toContain("welcome");
    expect(output.textContent).not.toContain("willkommen");

    jest.advanceTimersByTime(1000);

    expect(output.textContent).toContain("Welcome to my homepage!");
  });
});
