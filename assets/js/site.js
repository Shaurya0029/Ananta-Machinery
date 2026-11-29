/* Ananta Machinery — shared site behaviour (no dependencies) */
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Responsive navigation (popover when it doesn't fit) ---------- */
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = header?.querySelector(".site-menu");
  if (header && inner && menu) {
    let lastWidth = 0;
    const sync = () => {
      const width = inner.clientWidth;
      const wasWide = header.classList.contains("is-wide");
      // While collapsed, only re-measure when the header grew (avoids layout thrash).
      if (!wasWide && width <= lastWidth) { lastWidth = width; return; }
      lastWidth = width;
      const wasOpen = menu.matches(":popover-open, .\\:popover-open");
      header.classList.add("is-measuring", "is-wide");
      const fits = inner.scrollWidth <= inner.clientWidth;
      if (fits) {
        menu.removeAttribute("popover");
      } else {
        header.classList.remove("is-wide");
        if (!menu.hasAttribute("popover")) {
          menu.setAttribute("popover", "auto");
          if (wasOpen) menu.showPopover?.();
        }
      }
      requestAnimationFrame(() => header.classList.remove("is-measuring"));
    };
    const ro = new ResizeObserver(sync);
    ro.observe(header);
    ro.observe(menu);
    // Close the mobile menu after choosing a link.
    menu.addEventListener("click", (e) => {
      if (e.target.closest("a") && menu.hasAttribute("popover")) menu.hidePopover?.();
    });
  }

  /* ---------- Header shadow + back-to-top ---------- */
  const toTop = document.querySelector(".to-top");
  const onScroll = () => {
    const y = scrollY;
    header?.classList.toggle("is-scrolled", y > 12);
    toTop?.classList.toggle("is-visible", y > 700);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop?.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- Scroll reveal fallback (browsers without scroll-driven animations) ---------- */
  const nativeReveal = CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
  if (!nativeReveal && !reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-js");
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
  }

  /* ---------- Count-up numbers ---------- */
  const counters = document.querySelectorAll("[data-count]");
  const format = (n) => n.toLocaleString("en-IN");
  const run = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? "";
    if (reduceMotion) { el.textContent = format(target) + suffix; return; }
    const start = performance.now();
    const dur = 1600;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(Math.round(target * eased)) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { run(entry.target); cio.unobserve(entry.target); }
      }
    }, { threshold: 0.4 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Contact form ---------- */
  const form = document.querySelector("#contact-form");
  if (form) {
    // Pre-fill from links like form.html?subject=Quotation%20Request&product=Wood%20Chipper
    const params = new URLSearchParams(location.search);
    const subject = form.elements.subject;
    if (params.get("subject") && subject) {
      const opt = [...subject.options].find((o) => o.value === params.get("subject"));
      if (opt) subject.value = opt.value;
    }
    if (params.get("product") && form.elements.message && !form.elements.message.value) {
      form.elements.message.value = `I'm interested in the ${params.get("product")}. Please share pricing and details.`;
    }

    const status = form.querySelector(".form-status");
    const button = form.querySelector("button[type=submit]");
    const label = button?.innerHTML;

    const showError = (field) => {
      const err = form.querySelector(`#${field.id}-error`);
      if (!err) return;
      err.textContent = field.validity.valid ? "" : (
        field.validity.valueMissing ? "This field is required." :
        field.validity.typeMismatch ? "Please enter a valid email address." :
        field.validity.patternMismatch ? field.title || "Please check this value." :
        field.validationMessage
      );
      field.setAttribute("aria-invalid", String(!field.validity.valid));
    };
    form.querySelectorAll(".input").forEach((f) => {
      f.addEventListener("blur", () => showError(f));
      f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") showError(f); });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fields = [...form.querySelectorAll(".input")];
      fields.forEach(showError);
      const firstBad = fields.find((f) => !f.validity.valid);
      if (firstBad) { firstBad.focus(); return; }

      status.hidden = true;
      button.setAttribute("aria-busy", "true");
      button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(String(res.status));
        location.href = "submit.html";
      } catch {
        status.textContent = "Sorry, your message couldn't be sent. Please try again, or call us on +91 99996 69976.";
        status.hidden = false;
        button.removeAttribute("aria-busy");
        button.innerHTML = label;
      }
    });
  }
})();
