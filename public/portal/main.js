(function () {
  const burgerBtn = document.getElementById("burgerBtn");
  const menuOverlay = document.getElementById("menuOverlay");
  const mobileMenu = document.getElementById("mobileMenu");
  const statsFooter = document.getElementById("statsFooter");

  function closeMenu() {
    if (!burgerBtn || !menuOverlay || !mobileMenu) return;
    burgerBtn.setAttribute("aria-expanded", "false");
    menuOverlay.hidden = true;
    mobileMenu.hidden = true;
    document.body.classList.remove("menu-open");
  }

  function toggleMenu() {
    if (!burgerBtn || !menuOverlay || !mobileMenu) return;
    const isOpen = burgerBtn.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMenu();
    } else {
      burgerBtn.setAttribute("aria-expanded", "true");
      menuOverlay.hidden = false;
      mobileMenu.hidden = false;
      document.body.classList.add("menu-open");
    }
  }

  if (burgerBtn) {
    burgerBtn.addEventListener("click", toggleMenu);
  }
  if (menuOverlay) {
    menuOverlay.addEventListener("click", closeMenu);
  }
  if (mobileMenu) {
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 720) closeMenu();
  });

  // Count-up stats (easeOutCubic)
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function runCountUp() {
    const values = document.querySelectorAll(".stat-value");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    values.forEach((el, i) => {
      const target = parseFloat(el.getAttribute("data-target") || "0");
      const suffix = el.getAttribute("data-suffix") || "";
      const decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);

      if (reduced) {
        el.textContent = target.toFixed(decimals) + suffix;
        return;
      }

      const duration = 1500 + i * 80;
      const delay = 480 + i * 90;

      window.setTimeout(() => {
        const start = performance.now();
        function frame(now) {
          const progress = Math.min(1, (now - start) / duration);
          const eased = easeOutCubic(progress);
          const current = target * eased;
          el.textContent = current.toFixed(decimals) + suffix;
          if (progress < 1) {
            window.requestAnimationFrame(frame);
          } else {
            el.textContent = target.toFixed(decimals) + suffix;
          }
        }
        window.requestAnimationFrame(frame);
      }, delay);
    });
  }

  if (statsFooter && "IntersectionObserver" in window) {
    let triggered = false;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !triggered) {
            triggered = true;
            runCountUp();
            io.disconnect();
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(statsFooter);
  } else {
    runCountUp();
  }
})();
