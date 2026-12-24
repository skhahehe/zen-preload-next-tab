// ==UserScript==
// @name         Zen Preload Next Tab
// @description  Automatically loads the tab directly below the active tab out of the pending state.
// @version      1.1.0
// @include      main
// ==/UserScript==

(function () {
  if (window.__zenPreloadNextTabLoaded) return;
  window.__zenPreloadNextTabLoaded = true;

  function forceLoadTab(tab) {
    if (!tab) return;
    const isPending =
      tab.hasAttribute("pending") ||
      tab.getAttribute("pending") === "true" ||
      !tab.linkedBrowser?.currentURI ||
      tab.linkedBrowser.currentURI.spec === "about:blank";

    if (!isPending) return;

    console.log("[Zen Preload Next Tab] Loading:", tab.label);
    try {
      // Primary: Firefox/Zen native lazy-tab restorer
      if (typeof SessionStore !== "undefined" && SessionStore.restoreTabContent) {
        SessionStore.restoreTabContent(tab);
      } else {
        gBrowser.reloadTab(tab);
      }
    } catch (e) {
      gBrowser.reloadTab(tab);
    }
  }

  function preloadNextTab() {
    setTimeout(() => {
      try {
        const tabs = Array.from(gBrowser.tabs).filter((t) => !t.closing && !t.hidden);
        const currentIndex = tabs.indexOf(gBrowser.selectedTab);
        if (currentIndex === -1 || currentIndex + 1 >= tabs.length) return;

        const nextTab = tabs[currentIndex + 1];
        console.log(
          "[Zen Preload Next Tab] Current:",
          gBrowser.selectedTab?.label,
          "-> Next:",
          nextTab?.label,
          "pending:",
          nextTab?.hasAttribute("pending")
        );

        forceLoadTab(nextTab);
      } catch (e) {
        console.error("[Zen Preload Next Tab] Error:", e);
      }
    }, 150);
  }

  gBrowser.tabContainer.addEventListener("TabSelect", preloadNextTab);
  gBrowser.tabContainer.addEventListener("TabClose", preloadNextTab);

  if (document.readyState === "complete") {
    preloadNextTab();
  } else {
    window.addEventListener("load", preloadNextTab, { once: true });
  }
})();
