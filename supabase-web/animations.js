/* Motion design — révélations douces au défilement.
   Observe les cartes et messages et les anime à leur entrée dans le viewport.
   Gère aussi les éléments ajoutés dynamiquement par l'app. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var TARGET_SELECTOR = ".card, .message, .grid > *";

  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  function observeNew(root) {
    var elements = [];
    if (root.matches && root.matches(TARGET_SELECTOR)) elements.push(root);
    if (root.querySelectorAll) {
      root.querySelectorAll(TARGET_SELECTOR).forEach(function (el) {
        elements.push(el);
      });
    }
    elements.forEach(function (el) {
      if (!el.classList.contains("reveal")) {
        el.classList.add("reveal");
        revealObserver.observe(el);
      }
    });
  }

  function start() {
    observeNew(document);
    var app = document.getElementById("app");
    if (app) {
      var mutationObserver = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
          mutation.addedNodes.forEach(function (node) {
            if (node.nodeType === 1) observeNew(node);
          });
        });
      });
      mutationObserver.observe(app, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
