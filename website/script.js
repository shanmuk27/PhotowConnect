const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });
}

const tabs = Array.from(document.querySelectorAll(".role-tab"));
const panels = Array.from(document.querySelectorAll(".steps"));

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-selected", String(selected));
    });

    panels.forEach((panel) => {
      const selected = panel.id === tab.getAttribute("aria-controls");
      panel.classList.toggle("is-active", selected);
      panel.hidden = !selected;
    });
  });
});

/* --- Scroll Reveal Animations --- */
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.15
};

const observer = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target); // Optional: Stop observing once revealed
    }
  });
}, observerOptions);

// Select elements to animate and add initial classes
const animatedElements = document.querySelectorAll('.feature-card, .phone-frame, .status-item, .section-heading, .intro-grid > div, .services-grid > div, .role-tabs');

animatedElements.forEach((el, index) => {
  el.classList.add('reveal-up');
  
  // Stagger animation delay slightly for sibling items like feature cards
  if(el.classList.contains('feature-card') || el.classList.contains('phone-frame') || el.classList.contains('status-item')) {
      el.style.transitionDelay = `${(index % 3) * 0.1}s`;
  }

  observer.observe(el);
});
