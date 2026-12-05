const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

// Имя на первом экране разбиваем на буквы — они «проявляются» по очереди
let letterIndex = 0;
document.querySelectorAll("[data-split]").forEach((line) => {
  const chars = [...line.textContent.trim()];
  line.textContent = "";
  chars.forEach((char) => {
    const letter = document.createElement("span");
    letter.className = "hero__letter";
    letter.textContent = char;
    letter.setAttribute("aria-hidden", "true");
    letter.style.setProperty("--i", letterIndex++);
    line.append(letter);
  });
});
document.querySelector(".hero__title")?.classList.add("hero__title_ready");

// Появление блоков при скролле. Если в кадр попало сразу несколько
// элементов без своей задержки — показываем их «лесенкой».
const revealTargets = new Map(); // за чем следим -> что показываем

document.querySelectorAll(".reveal").forEach((target) => {
  // у «шторки» собственный clip-path обнуляет пересечение, поэтому следим за родителем
  const watched = target.classList.contains("reveal_curtain") ? target.parentElement : target;
  if (!revealTargets.has(watched)) revealTargets.set(watched, []);
  revealTargets.get(watched).push(target);
});

const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .flatMap((entry) => {
        observer.unobserve(entry.target);
        return revealTargets.get(entry.target);
      });

    visible.forEach((target, index) => {
      if (visible.length > 1 && !target.style.getPropertyValue("--delay")) {
        target.style.setProperty("--delay", `${index * 0.08}s`);
      }
      target.classList.add("reveal_visible");
    });
  },
  { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
);
revealTargets.forEach((_, watched) => revealObserver.observe(watched));

// Параллакс: data-parallax="0.2" — насколько медленнее/быстрее скролла
// двигается элемент. Положение считаем по родителю, чтобы не ловить
// собственный transform.
const parallaxItems = [...document.querySelectorAll("[data-parallax]")];
let parallaxTicking = false;

function updateParallax() {
  const viewportHeight = window.innerHeight;
  parallaxItems.forEach((item) => {
    const rect = item.parentElement.getBoundingClientRect();
    if (rect.bottom < -100 || rect.top > viewportHeight + 100) return;
    const factor = parseFloat(item.dataset.parallax);
    const offset = (rect.top + rect.height / 2 - viewportHeight / 2) * -factor;
    item.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
  });
  parallaxTicking = false;
}

if (!motionQuery.matches && parallaxItems.length) {
  window.addEventListener(
    "scroll",
    () => {
      if (!parallaxTicking) {
        requestAnimationFrame(updateParallax);
        parallaxTicking = true;
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateParallax);
  updateParallax();
}

// «Full biography» — плавно раскрывает продолжение текста
const aboutToggle = document.querySelector(".about__toggle");
const aboutMore = document.querySelector(".about__more");

aboutToggle?.addEventListener("click", () => {
  const isOpen = aboutMore.classList.toggle("about__more_open");
  aboutToggle.setAttribute("aria-expanded", String(isOpen));
  aboutToggle.textContent = isOpen ? "Show less" : "Full biography";
});

// Актуальный год в футере
document.querySelectorAll(".footer__year").forEach((year) => {
  year.textContent = new Date().getFullYear();
});
