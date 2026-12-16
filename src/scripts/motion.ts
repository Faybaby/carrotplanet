// Content stays visible without JS, when motion is reduced, and while the page loads.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const easing = "cubic-bezier(.22,1,.36,1)";
const entrances = new Map<Element, Animation>();

export function reveal(elements: Iterable<Element>) {
  if (reduced.matches || !Element.prototype.animate) return;
  let delay = 0;
  for (const item of elements) {
    entrances.get(item)?.cancel();
    const animation = item.animate(
      [{ opacity: .52, translate: "0 18px" }, { opacity: 1, translate: "0 0" }],
      { duration: 460, delay, easing, fill: "backwards" }
    );
    entrances.set(item, animation);
    const clear = () => {
      if (entrances.get(item) === animation) entrances.delete(item);
    };
    animation.onfinish = animation.oncancel = clear;
    delay = Math.min(delay + 55, 165);
  }
}

export function initMotion() {
  const mast = document.querySelector<HTMLElement>(".site-header");
  if (mast && "ResizeObserver" in window) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty("--anchor-gap", (mast.offsetHeight + 16) + "px");
    }).observe(mast);
  }
  const banner = document.querySelector<HTMLElement>(".hero-keyart");
  const resume = banner?.querySelector<HTMLAnchorElement>(".guide-shortcut");
  if (resume) {
    const updateShortcut = () => {
      try {
        const last = JSON.parse(sessionStorage.getItem("carrot:reading") || "null");
        if (!last) return;
        // Only render the label and path from a published card, never stored markup.
        const card = Array.from(document.querySelectorAll<HTMLAnchorElement>("#guides .guide-card-link"))
          .find(link => link.pathname === last.path);
        if (!card) return;
        resume.href = card.href;
        if (typeof last.section === "string") resume.hash = last.section;
        resume.querySelector("span")!.textContent = "Continue";
        resume.querySelector("strong")!.textContent = card.textContent;
      } catch { /* Retain the starter link with storage disabled. */ }
    };
    window.addEventListener("pageshow", updateShortcut);
    updateShortcut();
  }
  const art = banner?.querySelectorAll<HTMLElement>(".hero-keyart-bg");
  const pointer = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 761px)");
  function center() {
    art?.forEach(layer => layer.style.removeProperty("translate"));
  }
  if (banner && art) {
    banner.addEventListener("pointermove", event => {
      if (reduced.matches || !pointer.matches || event.pointerType === "touch") return;
      const rect = banner.getBoundingClientRect();
      const x = .5 - (event.clientX - rect.left) / rect.width;
      const y = .5 - (event.clientY - rect.top) / rect.height;
      art.forEach(layer => layer.style.translate = `${x * 9}px ${y * 5}px`);
    });
    banner.addEventListener("pointerleave", center);
    pointer.addEventListener("change", center);
    // Shift the decorative orbit only. Art, text and controls keep their crop and position.
    const orbit = banner.querySelector<SVGElement>(".orbit");
    if (orbit && "IntersectionObserver" in window) {
      let inView = false;
      let frame = 0;
      const draw = () => {
        frame = 0;
        const rect = banner.getBoundingClientRect();
        orbit.style.translate = "0 " + (Math.min(1, Math.max(0, -rect.top / rect.height)) * 20) + "px";
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(draw);
      };
      const sync = () => {
        if (inView && pointer.matches && !reduced.matches) {
          window.addEventListener("scroll", schedule, { passive: true });
          schedule();
        } else {
          window.removeEventListener("scroll", schedule);
          cancelAnimationFrame(frame);
          frame = 0;
          orbit.style.removeProperty("translate");
        }
      };
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      }).observe(banner);
      pointer.addEventListener("change", sync);
      reduced.addEventListener("change", sync);
    }
  }

  // Observe once. Never leave cards hidden while waiting for the observer.
  if ("IntersectionObserver" in window) {
    const incoming = new IntersectionObserver(entries => {
      const items = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
      items.forEach(item => incoming.unobserve(item));
      reveal(items);
    });
    document.querySelectorAll(".guide-card, .portal-pair > section, .clip, .review-card, .directory-entry").forEach(card => {
      const box = card.getBoundingClientRect();
      if (box.top >= innerHeight || box.left >= innerWidth || box.bottom < 0) incoming.observe(card);
    });
  }

  // Clip the ink to the control, never the focus outline. No layout changes on press.
  document.addEventListener("pointerdown", event => {
    if (reduced.matches || event.button !== 0 || !event.isPrimary || !Element.prototype.animate) return;
    const button = (event.target as Element).closest<HTMLElement>(".hero-actions .btn, .guide-filters button");
    if (!button) return;
    const bounds = button.getBoundingClientRect();
    const ink = document.createElement("span");
    ink.setAttribute("aria-hidden", "true");
    ink.className = "press-ink";
    const origin = `${event.clientX - bounds.left}px ${event.clientY - bounds.top}px`;
    button.append(ink);
    const wave = ink.animate(
      [
        { clipPath: `circle(0 at ${origin})`, opacity: .28 },
        { clipPath: `circle(${Math.hypot(bounds.width, bounds.height)}px at ${origin})`, opacity: 0 }
      ],
      { duration: 440, easing: "ease-out" }
    );
    wave.onfinish = wave.oncancel = () => ink.remove();
  });

  reduced.addEventListener("change", () => {
    center();
    entrances.forEach(animation => animation.cancel());
    document.querySelectorAll(".press-ink").forEach(ink => ink.remove());
  });
}
