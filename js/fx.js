(function () {
  "use strict";

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("fx");

  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  function reveal(element, delay) {
    if (!element || element.dataset.fx) return;
    element.dataset.fx = "1";
    element.classList.add("reveal");
    element.style.setProperty("--d", (delay || 0) + "ms");
    revealObserver.observe(element);
  }

  function scan() {
    document.querySelectorAll(".catalog-head, .toolbar, .perks-row li, .info h2, .footer-grid > *").forEach(function (element, index) {
      reveal(element, index % 4 * 90);
    });
    document.querySelectorAll(".grid .card:not(.skeleton)").forEach(function (element, index) {
      reveal(element, index % 4 * 90);
    });
    document.querySelectorAll(".info-item").forEach(function (element, index) {
      reveal(element, index * 130);
    });
  }

  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

  var progress = document.createElement("div");
  progress.className = "progress";
  document.body.appendChild(progress);

  var header = document.querySelector(".site-header");
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
      if (header) header.classList.toggle("scrolled", scrollY > 8);
      ticking = false;
    });
  }

  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  document.addEventListener("click", function (event) {
    var button = event.target.closest && event.target.closest("[data-add]");
    var cart = document.querySelector(".cart-button");
    if (!button || !cart || !button.animate) return;

    var from = button.getBoundingClientRect();
    var to = cart.getBoundingClientRect();
    var dot = document.createElement("span");
    dot.className = "fly-dot";
    dot.style.left = from.left + from.width / 2 - 9 + "px";
    dot.style.top = from.top + from.height / 2 - 9 + "px";
    document.body.appendChild(dot);

    var dx = to.left + to.width / 2 - (from.left + from.width / 2);
    var dy = to.top + to.height / 2 - (from.top + from.height / 2);
    var flight = dot.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(" + dx * 0.5 + "px," + (dy * 0.5 - 70) + "px) scale(1.15)", opacity: 1, offset: 0.5 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.3)", opacity: 0.2 }
      ],
      { duration: 750, easing: "cubic-bezier(.5,0,.3,1)" }
    );
    flight.onfinish = function () { dot.remove(); };
  });
})();
