/* ============================================================
   Hello, World! — креативная страница
   JavaScript: печатающийся текст, счётчики (localStorage),
   звёзды, искры, музыка, Konami-код и пасхалки.
   ============================================================ */
"use strict";

/* ---------- Хранилище (безопасно для file://) ---------- */
const memory = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem("hello:" + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem("hello:" + key, JSON.stringify(value));
    } catch (e) {
      /* приватный режим — просто забудем */
    }
  },
};

/* ---------- DOM-сокращения ---------- */
const $ = (sel) => document.querySelector(sel);
const greeting = $("#greeting");
const typedEl = $("#typed");
const likeBtn = $("#likeBtn");
const likeCount = $("#likeCount");
const musicToggle = $("#musicToggle");
const toastEl = $("#toast");
const fxLayer = $("#fx");

/* ============================================================
   1. Языки приветствий + печатающийся текст
   ============================================================ */
const LANGS = [
  { emoji: "🌍", lang: "JavaScript", hello: "Hello, World!", phrase: "Классика жанра — с неё всё началось." },
  { emoji: "🐍", lang: "Python", hello: "print('Привет, мир!')", phrase: "Питон здоровается лаконично." },
  { emoji: "☕", lang: "Java", hello: "System.out.println(\"Hello!\");", phrase: "Многословно, но надёжно." },
  { emoji: "⚙️", lang: "C++", hello: "std::cout << \"Hello!\";", phrase: "Быстро и со стрелочками." },
  { emoji: "🦀", lang: "Rust", hello: "println!(\"Hello!\");", phrase: "Безопасно заимствует твоё внимание." },
  { emoji: "🧮", lang: "1С", hello: "Сообщить(\"Привет!\");", phrase: "По-русски и по-бухгалтерски." },
  { emoji: "💠", lang: "Pascal", hello: "writeln('Hello!');", phrase: "Первый язык наших родителей." },
  { emoji: "🤖", lang: "Assembler", hello: "mov ah,09h ; int 21h", phrase: "Здоровается на самом низком уровне." },
];

let currentLang = memory.get("lang", 0);
let typeTimer = null;
let eraseTimer = null;

function typeText(text, speed = 45) {
  clearInterval(typeTimer);
  clearInterval(eraseTimer);
  let i = 0;
  typedEl.innerHTML = '<span class="cursor"></span>';
  const cursor = typedEl.querySelector(".cursor");
  typeTimer = setInterval(() => {
    cursor.insertAdjacentText("beforebegin", text[i]);
    i++;
    if (i >= text.length) {
      clearInterval(typeTimer);
      // через паузу начнём стирать — терминал живёт
      eraseTimer = setInterval(() => {
        const node = cursor.previousSibling;
        if (node) {
          node.textContent = node.textContent.slice(0, -1);
          if (!node.textContent) node.remove();
        } else {
          clearInterval(eraseTimer);
        }
      }, 1200 / Math.max(text.length, 1));
    }
  }, speed);
}

function sayHello(index, { silent = false } = {}) {
  currentLang = (index + LANGS.length) % LANGS.length;
  memory.set("lang", currentLang);
  const item = LANGS[currentLang];

  greeting.textContent = item.hello;
  greeting.classList.remove("pulse");
  void greeting.offsetWidth; // перезапуск CSS-анимации
  greeting.classList.add("pulse");

  typeText(item.phrase);
  document.querySelectorAll(".card").forEach((c, i) => {
    c.classList.toggle("chosen", i === currentLang);
  });
  document.title = item.hello + " — моя первая страница";

  if (!silent) toast(`«${item.hello}» — говорит ${item.lang} ${item.emoji}`);
}

/* ---------- Карточки языков (Flexbox-секция) ---------- */
function buildCards() {
  const wrap = $("#cards");
  LANGS.forEach((item, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card";
    btn.innerHTML = `
      <span class="card-face">${item.emoji}</span>
      <span class="card-lang">${item.lang}</span>
      <span class="card-hello">${item.hello}</span>`;
    btn.addEventListener("click", () => {
      sayHello(i);
      spawnSparks(btn, "✨", 6);
    });
    wrap.appendChild(btn);
  });
}

/* ============================================================
   2. Счётчики: клики по планете, лайки, визиты
   ============================================================ */
let clicks = memory.get("clicks", 0);
let likes = memory.get("likes", 0);
let musicOn = false;

function updateStats() {
  $("#statClicks").textContent = clicks;
  $("#statLikes").textContent = likes;
  likeCount.textContent = likes;
}

$("#planet").addEventListener("click", (e) => {
  clicks++;
  memory.set("clicks", clicks);
  updateStats();
  spawnSparks($("#planet"), ["✨", "💫", "⭐", "🌟"][clicks % 4], 10);
  if (clicks === 10) toast("10 кликов! Планета тебя запомнила 🌍");
  if (clicks === 50) toast("50 кликов — ты официально космонавт 🚀");
});

likeBtn.addEventListener("click", () => {
  likes++;
  memory.set("likes", likes);
  updateStats();
  likeBtn.classList.remove("bump");
  void likeBtn.offsetWidth;
  likeBtn.classList.add("bump");
  spawnSparks(likeBtn, "♥", 5);
  if (likes === 1) toast("Первый лайк! Спасибо ♥");
});

/* визиты */
const visits = memory.get("visits", 0) + 1;
memory.set("visits", visits);
$("#statVisits").textContent = visits;
if (visits > 1) {
  toast(`С возвращением! Это визит №${visits} 🙌`);
}

/* ============================================================
   3. Музыка (традиция лекции: клик по «Hello, World!»)
   ============================================================ */
const audio = new Audio("assets/audio/song.mp3");
audio.loop = true;
audio.volume = 0.55;

function setMusic(on) {
  musicOn = on;
  musicToggle.textContent = on ? "🎵 Играет" : "🔇 Музыка";
  musicToggle.classList.toggle("playing", on);
  if (on) {
    audio.play().catch(() => {
      setMusic(false);
      toast("Браузер не дал запустить звук — кликни ещё раз 🎧");
    });
  } else {
    audio.pause();
  }
}

greeting.addEventListener("click", () => {
  setMusic(!musicOn);
  if (musicOn) toast("🎶 Музыка из Demo.rar — привет лекции!");
});
musicToggle.addEventListener("click", () => setMusic(!musicOn));

/* ============================================================
   4. Звёздное небо (box-shadow трюк)
   ============================================================ */
function makeStars(el, count) {
  const shadows = [];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(Math.random() * 100);
    const y = Math.floor(Math.random() * 100);
    const size = Math.random() < 0.12 ? 3 : 2;
    shadows.push(`${x}vw ${y}vh 0 ${size === 3 ? "1px" : "0"} rgba(255,255,255,${(0.3 + Math.random() * 0.7).toFixed(2)})`);
  }
  el.style.boxShadow = shadows.join(", ");
}
makeStars($("#stars-a"), 90);
makeStars($("#stars-b"), 60);

/* ============================================================
   5. Искры/конфетти (FX-слой)
   ============================================================ */
function spawnSparks(fromEl, symbols, n) {
  const rect = fromEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const list = Array.isArray(symbols) ? symbols : [symbols];
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "spark";
    s.textContent = list[Math.floor(Math.random() * list.length)];
    const angle = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const dist = 60 + Math.random() * 70;
    s.style.left = cx + "px";
    s.style.top = cy + "px";
    s.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    s.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    fxLayer.appendChild(s);
    setTimeout(() => s.remove(), 950);
  }
}

function coinRain() {
  const symbols = ["🪙", "⭐", "🎉", "💛"];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement("span");
    c.className = "coin-rain";
    c.textContent = symbols[i % symbols.length];
    c.style.left = Math.random() * 100 + "vw";
    c.style.animationDuration = 2.2 + Math.random() * 2.4 + "s";
    c.style.animationDelay = Math.random() * 1.6 + "s";
    c.style.fontSize = 16 + Math.random() * 18 + "px";
    fxLayer.appendChild(c);
    setTimeout(() => c.remove(), 6500);
  }
}

/* ============================================================
   6. Тосты
   ============================================================ */
let toastTimer = null;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
}

/* ============================================================
   7. Пасхалки: Konami-код и кнопка «не нажимать»
   ============================================================ */
const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "b", "a",
];
let konamiPos = 0;

document.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  konamiPos = key === KONAMI[konamiPos] ? konamiPos + 1 : key === KONAMI[0] ? 1 : 0;
  if (konamiPos === KONAMI.length) {
    konamiPos = 0;
    coinRain();
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 700);
    toast("🎮 Konami-код принят! 30 жизней начислено.");
    likes += 30;
    memory.set("likes", likes);
    updateStats();
  }
});

const secretPhrases = [
  "Ну вот, ты всё-таки нажал 🙃",
  "Сказано же было — не нажимать! 🙀",
  "Ладно, приз: +1 лайк 💛",
  "Эту кнопку создал ты сам... в будущем 🌀",
  "Последнее предупреждение! (нет)",
];
let secretUses = memory.get("secretUses", 0);

$("#secretBtn").addEventListener("click", () => {
  secretUses++;
  memory.set("secretUses", secretUses);
  const phrase = secretPhrases[Math.min(secretUses - 1, secretPhrases.length - 1)];
  toast(phrase);
  document.body.classList.toggle("raining", secretUses % 2 === 1);
  if (secretUses % 2 === 1) {
    likes += 1;
    memory.set("likes", likes);
    updateStats();
    coinRain();
  }
  if (secretUses === secretPhrases.length) {
    toast("Достижение открыто: «Непослушный исследователь» 🏅");
  }
});

/* ============================================================
   8. Меню: подсветка активного пункта при прокрутке
   ============================================================ */
const navLinks = [...document.querySelectorAll(".navbar a")];
const sections = navLinks
  .map((a) => document.querySelector(a.getAttribute("href")))
  .filter(Boolean);

window.addEventListener("scroll", () => {
  const fromTop = window.scrollY + 90;
  let activeId = sections[0]?.id;
  sections.forEach((sec) => {
    if (sec.offsetTop <= fromTop) activeId = sec.id;
  });
  navLinks.forEach((a) => {
    a.classList.toggle("active", a.getAttribute("href") === "#" + activeId);
  });
}, { passive: true });

/* ============================================================
   9. Старт
   ============================================================ */
$("#year").textContent = new Date().getFullYear();
buildCards();
updateStats();
sayHello(currentLang, { silent: true });
setTimeout(() => toast("Кликни планету 🌍 или заголовок — здесь всё живое!"), 900);
