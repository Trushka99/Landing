const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Видео на первом экране
const hero = document.querySelector(".hero");
const heroMedia = hero.querySelector(".hero__media");
const heroVideo = hero.querySelector(".hero__video");
const soundButton = hero.querySelector(".hero__sound");
const soundLabel = soundButton.querySelector(".hero__sound-label");

function showHeroFallback() {
  heroMedia.classList.add("hero__media_fallback");
}

function revealHeroVideo() {
  heroVideo.classList.add("hero__video_playing");
}

// autoplay может стартовать раньше, чем загрузится этот скрипт
if (!heroVideo.paused && heroVideo.readyState > 2) {
  revealHeroVideo();
} else {
  heroVideo.addEventListener("playing", revealHeroVideo, { once: true });
}
// ошибка <source> не всплывает, поэтому ловим на фазе перехвата
heroVideo.addEventListener("error", showHeroFallback, true);

if (reducedMotion) {
  heroVideo.removeAttribute("autoplay");
  heroVideo.pause();
  showHeroFallback();
} else {
  setTimeout(() => {
    if (heroVideo.paused || heroVideo.readyState < 3) showHeroFallback();
  }, 3000);
}

soundButton.addEventListener("click", () => {
  heroVideo.muted = !heroVideo.muted;
  if (!heroVideo.muted) {
    heroVideo.play().catch(() => {});
  }
  const isOn = !heroVideo.muted;
  soundButton.classList.toggle("hero__sound_on", isOn);
  soundButton.setAttribute("aria-pressed", String(isOn));
  soundLabel.textContent = isOn ? "Sound off" : "Sound on";
});

// беззвучный фон не крутим, когда первый экран ушёл из вида (экономим ресурсы);
// если включён звук — музыка играет дальше, пока листают страницу
new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    if (!reducedMotion || !heroVideo.muted) heroVideo.play().catch(() => {});
  } else if (heroVideo.muted) {
    heroVideo.pause();
  }
}).observe(hero);

// ---------- YouTube: сначала только превью, плеер грузится по клику
function playVideo(card) {
  const button = card.querySelector(".video-card__button");
  const iframe = document.createElement("iframe");
  iframe.className = "video-card__frame";
  iframe.src = `https://www.youtube-nocookie.com/embed/${card.dataset.youtube}?autoplay=1&rel=0`;
  iframe.title = card.dataset.title;
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allowFullscreen = true;

  // чтобы не играли два звука сразу: фоновое видео со звуком встаёт на паузу
  if (!heroVideo.muted) heroVideo.pause();

  button.hidden = true;
  card.classList.add("video-card_playing");
  card.append(iframe);
  iframe.focus();
}

// убираем плееры обратно в превью — иначе спрятанное видео продолжит играть
function stopVideos(container) {
  container.querySelectorAll(".video-card_playing").forEach((card) => {
    card.querySelector(".video-card__frame").remove();
    card.querySelector(".video-card__button").hidden = false;
    card.classList.remove("video-card_playing");
  });
}

document.querySelectorAll(".video-card[data-youtube]").forEach((card) => {
  card.querySelector(".video-card__button").addEventListener("click", () => playVideo(card));
});

// ---------- Направления (DJ / Solo / Show): клик по фото раскрывает под ними видео.
// На телефоне плитки идут столбиком, поэтому панель с видео переносим прямо
// под нажатую плитку и плавно докручиваем к ней.
const programmes = document.querySelector(".programmes");
const programmeInner = programmes.querySelector(".programmes__inner");
const programmeCards = [...programmes.querySelectorAll(".programmes__card")];
const programmeStage = programmes.querySelector(".programmes__stage");
const programmeBox = programmes.querySelector(".programmes__box");
const mobileQuery = window.matchMedia("(max-width: 600px)");
const STAGE_DURATION = 800; // как transition у .programmes__stage
let activeProgramme = null;

function getPanel(card) {
  return document.getElementById(card.getAttribute("aria-controls"));
}

// где стоит панель: на телефоне — сразу под открытой плиткой, иначе — под всем рядом
function placeStage() {
  const isInline = mobileQuery.matches && activeProgramme !== null;
  const anchor = isInline ? activeProgramme : programmeInner;
  if (anchor.nextElementSibling !== programmeStage) anchor.after(programmeStage);
  programmeStage.classList.toggle("programmes__stage_inline", isInline);
}

// ромбик-указатель встаёт под центр открытой карточки
function movePointer() {
  if (!activeProgramme) return;
  const cardRect = activeProgramme.getBoundingClientRect();
  const boxRect = programmeBox.getBoundingClientRect();
  programmeBox.style.setProperty("--pointer-x", `${cardRect.left + cardRect.width / 2 - boxRect.left}px`);
}

// телефон: плавно докручиваем так, чтобы на экране были плитка и оба видео
// (если вместе не влезают — показываем видео целиком)
function scrollToProgramme(card) {
  const gap = 12;
  const stageTop = programmeStage.getBoundingClientRect().top + window.scrollY;
  // панель ещё раскрывается, поэтому берём её итоговую высоту
  const stageBottom = stageTop + programmeBox.offsetHeight + parseFloat(getComputedStyle(programmeBox).marginTop);
  let target = card.getBoundingClientRect().top + window.scrollY - gap;

  // при прокрутке вверх выезжает хедер и закрывает верх плитки
  if (target < window.scrollY) target -= document.querySelector(".header").offsetHeight;
  if (stageBottom - target > window.innerHeight) target = stageBottom - window.innerHeight + gap;

  window.scrollTo({ top: target, behavior: reducedMotion ? "auto" : "smooth" });
}

function openProgramme(card) {
  const wasClosed = !activeProgramme;

  programmeCards.forEach((item) => {
    const isActive = item === card;
    const panel = getPanel(item);
    item.classList.toggle("programmes__card_active", isActive);
    item.setAttribute("aria-expanded", String(isActive));
    if (!isActive) stopVideos(panel);
    panel.hidden = !isActive;
  });

  activeProgramme = card;
  placeStage();
  movePointer();

  if (wasClosed) {
    // фиксируем закрытое состояние, чтобы раскрытие было плавным,
    // а ромбик сразу стоял на месте, а не «ехал» из угла
    programmeBox.getBoundingClientRect();
    programmes.classList.add("programmes_open");
  }

  if (mobileQuery.matches) scrollToProgramme(card);
}

function closeProgramme() {
  stopVideos(getPanel(activeProgramme));
  activeProgramme.classList.remove("programmes__card_active");
  activeProgramme.setAttribute("aria-expanded", "false");
  activeProgramme = null;
  // панель не прячем: она остаётся видна, пока блок схлопывается,
  // а потом возвращается на место под рядом плиток
  programmes.classList.remove("programmes_open");
  setTimeout(placeStage, reducedMotion ? 0 : STAGE_DURATION);
}

programmeCards.forEach((card) => {
  card.addEventListener("click", () => {
    if (card === activeProgramme) {
      closeProgramme();
    } else {
      openProgramme(card);
    }
  });
});

// поворот телефона / смена ширины: панель переезжает на нужное место, ромбик — под плитку
window.addEventListener("resize", () => {
  placeStage();
  movePointer();
});

// ---------- Лайтбокс для галереи
const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox.querySelector(".lightbox__image");
const lightboxCounter = lightbox.querySelector(".lightbox__counter");
const galleryItems = [...document.querySelectorAll(".gallery__item")];
let currentPhoto = 0;

// ---------- Галерея: раскладываем фото по колонкам сами, чтобы низ у колонок совпадал.
// Каждое фото кладём в самую короткую колонку, а остаток высоты добирают фото колонки
// (чуть вытягиваются, лишнее обрезает object-fit). Без JS остаётся обычная раскладка CSS-колонками.
const galleryGrid = document.querySelector(".gallery__grid");
const galleryNarrow = window.matchMedia("(max-width: 900px)");
const GALLERY_GAP = 0.06; // отступ между фото в долях ширины колонки — чтобы точнее считать высоту

function layoutGallery() {
  const count = galleryNarrow.matches ? 2 : 3;
  const columns = Array.from({ length: count }, () => {
    const column = document.createElement("div");
    column.className = "gallery__column";
    return column;
  });
  const heights = columns.map(() => 0);
  const ratio = (item) => {
    const image = item.querySelector("img");
    return image.getAttribute("height") / image.getAttribute("width");
  };

  galleryItems.forEach((item) => {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].append(item);
    heights[shortest] += ratio(item) + GALLERY_GAP;
  });

  // разницу в высоте делим между всеми колонками: высокие чуть ужимаются, низкие чуть тянутся —
  // так каждое фото обрезается меньше, чем если бы добирали только короткие колонки
  const target = heights.reduce((sum, height) => sum + height, 0) / count;
  columns.forEach((column, index) => {
    const photos = heights[index] - column.children.length * GALLERY_GAP;
    const scale = (target - column.children.length * GALLERY_GAP) / photos;
    [...column.children].forEach((item) => {
      item.style.aspectRatio = `1 / ${ratio(item) * scale}`;
    });
  });

  galleryGrid.replaceChildren(...columns);
  galleryGrid.classList.add("gallery__grid_columns");
}

if (galleryGrid) {
  layoutGallery();
  galleryNarrow.addEventListener("change", layoutGallery);
}

function formatNumber(number) {
  return String(number).padStart(2, "0");
}

function preload(index) {
  const item = galleryItems[(index + galleryItems.length) % galleryItems.length];
  new Image().src = item.href;
}

function showPhoto(index) {
  currentPhoto = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[currentPhoto];
  const loader = new Image();

  lightboxImage.classList.add("lightbox__image_hidden");
  lightboxCounter.textContent = `${formatNumber(currentPhoto + 1)} / ${formatNumber(galleryItems.length)}`;

  loader.src = item.href;
  loader
    .decode()
    .catch(() => {})
    .then(() => {
      if (galleryItems[currentPhoto] !== item) return; // уже листнули дальше
      lightboxImage.src = item.href;
      lightboxImage.alt = item.querySelector("img").alt;
      lightboxImage.classList.remove("lightbox__image_hidden");
      preload(currentPhoto + 1);
      preload(currentPhoto - 1);
    });
}

galleryItems.forEach((item, index) => {
  item.addEventListener("click", (evt) => {
    evt.preventDefault();
    showPhoto(index);
    lightbox.showModal();
    document.body.classList.add("page_locked");
  });
});

function closeLightbox() {
  lightbox.close();
  document.body.classList.remove("page_locked");
}

// Esc закрывает диалог сам — снимаем блокировку скролла по событию close
lightbox.addEventListener("close", () => document.body.classList.remove("page_locked"));
lightbox.querySelector(".lightbox__btn_close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lightbox__btn_prev").addEventListener("click", () => showPhoto(currentPhoto - 1));
lightbox.querySelector(".lightbox__btn_next").addEventListener("click", () => showPhoto(currentPhoto + 1));

// клик по тёмному фону закрывает
lightbox.addEventListener("click", (evt) => {
  if (evt.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (evt) => {
  if (!lightbox.open) return;
  if (evt.key === "ArrowLeft") showPhoto(currentPhoto - 1);
  if (evt.key === "ArrowRight") showPhoto(currentPhoto + 1);
});

let touchStartX = 0;
lightbox.addEventListener("touchstart", (evt) => {
  touchStartX = evt.touches[0].clientX;
}, { passive: true });
lightbox.addEventListener("touchend", (evt) => {
  const deltaX = evt.changedTouches[0].clientX - touchStartX;
  if (Math.abs(deltaX) > 50) showPhoto(currentPhoto + (deltaX < 0 ? 1 : -1));
});
