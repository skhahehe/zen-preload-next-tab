// Zen Preload Next Tab — entry point.
// Loaded by Sine/Cosine as an ES module (.uc.mjs).

const LOG = "[Zen Preload Next Tab]";
const url = window.location.href;
const isBrowserContext = url === "chrome://browser/content/browser.xhtml";

const forceLoadTab = (tab) => {
  if (!tab || tab.closing) return;

  const isPending =
    tab.hasAttribute("pending") ||
    tab.getAttribute("pending") === "true" ||
    !tab.linkedBrowser?.currentURI ||
    tab.linkedBrowser.currentURI.spec === "about:blank";

  if (!isPending) return;

  console.log(`${LOG} Loading next tab:`, tab.label);
  try {
    if (typeof SessionStore !== "undefined" && SessionStore.restoreTabContent) {
      SessionStore.restoreTabContent(tab);
    } else {
      gBrowser.reloadTab(tab);
    }
  } catch (e) {
    console.warn(`${LOG} restoreTabContent failed, falling back to reloadTab:`, e);
    gBrowser.reloadTab(tab);
  }
};

const preloadNextTab = () => {
  setTimeout(() => {
    try {
      const tabs = Array.from(gBrowser.tabs).filter((t) => !t.closing && !t.hidden);
      const currentIndex = tabs.indexOf(gBrowser.selectedTab);
      if (currentIndex === -1 || currentIndex + 1 >= tabs.length) return;

      const nextTab = tabs[currentIndex + 1];
      console.log(
        `${LOG} Current: "${gBrowser.selectedTab?.label}" -> Next: "${nextTab?.label}" (pending: ${nextTab?.hasAttribute("pending")})`
      );

      forceLoadTab(nextTab);
    } catch (e) {
      console.error(`${LOG} preload error:`, e);
    }
  }, 150);
};

let initInterval = null;

const tryInitializeBrowser = () => {
  const gBrowserReady = typeof gBrowser !== "undefined" && !!gBrowser?.tabContainer;
  const gZenWorkspacesReady = typeof window.gZenWorkspaces !== "undefined";

  if (gBrowserReady && gZenWorkspacesReady) {
    if (window.__zenPreloadNextTabLoaded) return true;
    window.__zenPreloadNextTabLoaded = true;

    gBrowser.tabContainer.addEventListener("TabSelect", preloadNextTab);
    gBrowser.tabContainer.addEventListener("TabClose", preloadNextTab);

    preloadNextTab();
    console.log(`${LOG} initialized (browser)`);
    return true;
  }
  return false;
};

const cleanup = () => {
  if (initInterval) {
    clearInterval(initInterval);
    initInterval = null;
  }
  try {
    if (typeof gBrowser !== "undefined" && gBrowser?.tabContainer) {
      gBrowser.tabContainer.removeEventListener("TabSelect", preloadNextTab);
      gBrowser.tabContainer.removeEventListener("TabClose", preloadNextTab);
    }
  } catch (e) {
    console.error(`${LOG} cleanup error:`, e);
  }
};

const entryPoint = () => {
  if (!isBrowserContext) return;

  if (tryInitializeBrowser()) return;

  let checkCount = 0;
  initInterval = setInterval(() => {
    checkCount++;
    if (tryInitializeBrowser()) {
      clearInterval(initInterval);
      initInterval = null;
    } else if (checkCount > 50) {
      clearInterval(initInterval);
      initInterval = null;
      console.warn(`${LOG} init timed out`);
    }
  }, 100);
};

if (document.readyState === "complete") {
  entryPoint();
} else {
  window.addEventListener("load", entryPoint, { once: true });
}

window.addEventListener("unload", cleanup, { once: true });
window.addEventListener("beforeunload", cleanup, { once: true });
