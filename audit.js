// Одноразовый аудит целостности проекта (не является частью сайта)
const fs = require("fs");
const path = require("path");
const root = __dirname;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css/style.css"), "utf8");
const js = fs.readFileSync(path.join(root, "js/script.js"), "utf8");

const problems = [];

// 1. Все id в HTML
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));

// 2. Селекторы $("#...") в JS должны существовать в HTML
for (const m of js.matchAll(/\$\("#([\w-]+)"\)/g)) {
  if (!htmlIds.has(m[1])) problems.push(`JS использует #${m[1]}, но такого id нет в HTML`);
}

// 3. Якоря href="#x" должны иметь совпадающий id
for (const m of html.matchAll(/href="#([\w-]+)"/g)) {
  if (!htmlIds.has(m[1])) problems.push(`Ссылка на якорь #${m[1]}, но id не найден`);
}

// 4. Баланс скобок в CSS
const open = (css.match(/{/g) || []).length;
const close = (css.match(/}/g) || []).length;
if (open !== close) problems.push(`CSS: скобки не сбалансированы ({=${open}, }=${close})`);

// 4b. Каждое имя animation в CSS должно иметь @keyframes
const keyframes = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]));
for (const m of css.matchAll(/animation:\s*([\w-]+)\s/g)) {
  if (!keyframes.has(m[1])) problems.push(`CSS: animation "${m[1]}" без @keyframes`);
}

// 5. Баланс тегов в HTML (грубая проверка)
const tags = ["div", "section", "header", "footer", "nav", "main", "button", "span", "h1", "h2", "h3", "p", "ul", "li", "a"];
for (const t of tags) {
  const o = (html.match(new RegExp(`<${t}[\\s>]`, "g")) || []).length;
  const c = (html.match(new RegExp(`</${t}>`, "g")) || []).length;
  if (o !== c) problems.push(`HTML: <${t}> открытий ${o}, закрытий ${c}`);
}

// 6. Подключаемые файлы существуют
for (const m of html.matchAll(/(?:href|src)="(?!https?:|data:|#)([^"]+)"/g)) {
  const p = path.join(root, m[1]);
  if (!fs.existsSync(p)) problems.push(`HTML подключает "${m[1]}" — файл не найден`);
}
const audioInJs = js.match(/new Audio\("([^"]+)"\)/);
if (audioInJs && !fs.existsSync(path.join(root, audioInJs[1]))) {
  problems.push(`JS подключает аудио "${audioInJs[1]}" — файл не найден`);
}

// 7. Классы, которые стилизует CSS (простые селекторы), есть в HTML/JS
const htmlClasses = new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)));
// в JS: classList.add/toggle/remove("x"), className = "x", а также class="x" внутри innerHTML-шаблонов
const jsClasses = new Set([
  ...js.matchAll(/classList\.(?:add|toggle|remove)\(\s*["']([^"']+)/g).flatMap(m => m[1].split(/\s+/)),
  ...js.matchAll(/className\s*=\s*["']([^"']+)["']/g).flatMap(m => m[1].split(/\s+/)),
  ...js.matchAll(/class="([^"]+)"/g).flatMap(m => m[1].split(/\s+/)),
]);
for (const m of css.matchAll(/\.([a-zA-Z][\w-]*)\s*[,{:\s]/g)) {
  const cls = m[1];
  if (!htmlClasses.has(cls) && !jsClasses.has(cls)) {
    problems.push(`CSS стилизует .${cls}, но класс нигде не используется`);
  }
}

// Итог
if (problems.length) {
  console.log("НАЙДЕНЫ ПРОБЛЕМЫ:");
  problems.forEach(p => console.log(" -", p));
  process.exit(1);
} else {
  console.log("АУДИТ ПРОЙДЕН: id, якоря, теги, скобки и пути согласованы");
}
