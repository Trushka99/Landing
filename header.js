const header = document.querySelector(".header");
const burger = header.querySelector(".header__burger");
const mobileMenu = document.querySelector(".mobile-menu");
const headerLinks = document.querySelectorAll(".header__link");

// Хедер: фон после начала скролла, прячется при скролле вниз и
// возвращается при скролле вверх, золотая полоска прогресса снизу.
let lastScrollY = window.scrollY;
let headerTicking = false;

function updateHeader() {
  const scrollY = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const isMenuOpen = header.classList.contains("header_menu-open");

  header.classList.toggle("header_scrolled", scrollY > 40);

  if (!isMenuOpen) {
    if (scrollY > lastScrollY && scrollY > 400) {
      header.classList.add("header_hidden");
    } else if (scrollY < lastScrollY) {
      header.classList.remove("header_hidden");
    }
  }

  header.style.setProperty("--progress", maxScroll > 0 ? scrollY / maxScroll : 0);
  lastScrollY = scrollY;
  headerTicking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (!headerTicking) {
      requestAnimationFrame(updateHeader);
      headerTicking = true;
    }
  },
  { passive: true }
);
updateHeader();

// Мобильное меню
function setMenu(isOpen) {
  header.classList.toggle("header_menu-open", isOpen);
  mobileMenu.classList.toggle("mobile-menu_open", isOpen);
  document.body.classList.toggle("page_locked", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
  burger.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  mobileMenu.inert = !isOpen;
}

function isMenuOpen() {
  return header.classList.contains("header_menu-open");
}

burger.addEventListener("click", () => setMenu(!isMenuOpen()));

mobileMenu.addEventListener("click", (evt) => {
  if (evt.target.closest("a")) {
    setMenu(false);
  }
});

document.addEventListener("keydown", (evt) => {
  if (evt.key === "Escape" && isMenuOpen()) {
    setMenu(false);
  }
});

window.matchMedia("(min-width: 1025px)").addEventListener("change", (evt) => {
  if (evt.matches && isMenuOpen()) {
    setMenu(false);
  }
});

// Подсветка пункта меню той секции, что сейчас в центре экрана
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      headerLinks.forEach((link) => {
        link.classList.toggle("header__link_active", link.hash === `#${entry.target.id}`);
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);

document.querySelectorAll("section[id], footer[id]").forEach((section) => {
  sectionObserver.observe(section);
});
