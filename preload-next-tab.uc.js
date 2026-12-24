// ==UserScript==
// @name         Zen Preload Next Tab
// @description  Automatically loads the tab directly below the active tab out of the pending state so Cmd+W steps down sequentially.
// @version      1.0.0
// @include      main
// ==/UserScript==

(function () {
  if (window.__zenPreloadNextTabLoaded) return;
  window.__zenPreloadNextTabLoaded = true;

  function findNextTabInOrder(currentTab) {
    if (!currentTab) return null;

    // Look for the immediate next tab sibling in the tab list
    let next = currentTab.nextElementSibling;
    while (next) {
      // Skip non-tab elements (like separators, folder labels, or collapsed group headers)
      if (next.tagName === "tab") {
        return next;
      }
      next = next.nextElementSibling;
    }
    return null;
  }

  function preloadNextTab() {
    // Small timeout ensures Zen finishes its internal tab-selection/closing transition first
    setTimeout(() => {
      try {
        const currentTab = gBrowser.selectedTab;
        if (!currentTab) return;

        const nextTab = findNextTabInOrder(currentTab);
        if (nextTab && nextTab.hasAttribute("pending")) {
          // Force the tab out of pending/unloaded state without stealing focus
          gBrowser.reloadTab(nextTab);
        }
      } catch (e) {
        console.error("[Zen Preload Next Tab] Error:", e);
      }
    }, 150);
  }

  // Trigger when switching tabs
  gBrowser.tabContainer.addEventListener("TabSelect", preloadNextTab);
  // Trigger right after closing a tab so the newly focused tab preloads the one below it
  gBrowser.tabContainer.addEventListener("TabClose", preloadNextTab);

  // Run once on startup for the initially active tab
  if (document.readyState === "complete") {
    preloadNextTab();
  } else {
    window.addEventListener("load", preloadNextTab, { once: true });
  }
})();
