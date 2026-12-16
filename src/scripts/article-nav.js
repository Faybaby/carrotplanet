const article = document.querySelector(".guide-article");
if (article) {
  const header = document.querySelector(".site-header");
  const progress = article.querySelector(".guide-progress");
  const end = article.querySelector('[aria-labelledby="faq-heading"]') || article.querySelector(".prose");
  const compact = article.querySelector("details.toc");
  const rail = article.querySelector(".toc-sticky");
  const links = [...rail.querySelectorAll(".toc a")];
  const headings = links.map(link => document.getElementById(link.hash.slice(1)));
  const mobile = compact ? [...compact.querySelectorAll("a")] : [];
  const summary = compact?.querySelector("summary");
  const current = document.createElement("span");
  current.setAttribute("aria-hidden", "true");
  summary?.append(current);

  // Reveal the selected item inside the menu without scrolling the page.
  function reveal(item, panel) {
    if (!panel.clientHeight) return;
    if (!item) {
      panel.scrollTop = 0;
      return;
    }
    const box = panel.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    if (target.top < box.top || target.bottom > box.bottom) {
      panel.scrollTop += target.top - box.top - box.height / 2;
    }
  }

  let active, pending = false;
  function update() {
    pending = false;
    const offset = header.offsetHeight + (summary?.offsetHeight || 0) + 32;
    const next = headings.findLastIndex(h => h && h.getBoundingClientRect().top <= offset);
    const extent = end.getBoundingClientRect().bottom + scrollY - innerHeight;
    const fraction = Math.max(0, Math.min(1, scrollY / Math.max(1, extent)));
    progress.style.transform = `scaleX(${fraction})`;
    if (active === next) return;
    active = next;
    current.textContent = links[active]?.textContent || "";
    for (const group of [links, mobile]) {
      group.forEach((link, i) => {
        if (i === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    if (!rail.matches(":focus-within")) reveal(links[active], rail);
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(article);
  new ResizeObserver(() => {
    article.style.setProperty("--guide-top", header.offsetHeight + "px");
    schedule();
  }).observe(header);
  update();

  if (compact) {
    compact.classList.add("toc-menu");
    compact.addEventListener("toggle", () => {
      if (!compact.open) return;
      const panel = compact.querySelector("ol");
      panel.scrollIntoView({ block: "nearest" });
      reveal(mobile[active], panel);
    });
    compact.addEventListener("click", event => {
      if (event.target.closest("a")) compact.open = false;
    });
    compact.addEventListener("keydown", event => {
      if (event.key === "Escape" && compact.open) {
        compact.open = false;
        summary.focus({ preventScroll: true });
      }
    });
    function dismiss(event) {
      if (compact.open && !compact.contains(event.target)) compact.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
  }
}
