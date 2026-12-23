// Número de WhatsApp en formato internacional (549 + código de área + número)
const WHATSAPP = "5491127972045";
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

/* ---------- Botones de WhatsApp con mensaje armado ---------- */
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink(a.dataset.wa);
  a.target = "_blank";
  a.rel = "noopener";
});

/* ---------- Menú del celular ---------- */
const menu = document.getElementById("menu");
const menuBtn = document.querySelector(".menu-btn");
function setMenu(open) {
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.textContent = open ? "Cerrar" : "Menú";
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- Consulta por shows ---------- */
const form = document.getElementById("show-form");
const send = document.getElementById("show-send");
function updateShow() {
  const value = (id) => document.getElementById(id).value.trim();
  const lines = [`¡Hola! Quiero consultar por: ${value("tipo")}.`];
  if (value("fecha")) lines.push(`Fecha: ${value("fecha").split("-").reverse().join("/")}`);
  if (value("lugar")) lines.push(`Localidad: ${value("lugar")}`);
  if (value("detalle")) lines.push(`Detalle: ${value("detalle")}`);
  send.href = waLink(lines.join("\n"));
}
form.addEventListener("input", updateShow);
form.addEventListener("submit", (e) => { e.preventDefault(); send.click(); });
updateShow();

/* ---------- Inscripción: ficha de Google + aviso por WhatsApp ---------- */
const GOOGLE_FORM = "https://docs.google.com/forms/d/e/1FAIpQLScPnEPMc5FQZ_50dqcuMyDVvfS4Be8-xokWdHtRR3R3swr8kA/viewform";
const signup = document.getElementById("signup-form");
const signupGoogle = document.getElementById("signup-google");
const signupWa = document.getElementById("signup-wa");
function updateSignup() {
  const name = document.getElementById("nombre").value.trim();
  const level = document.getElementById("nivel").value;
  const checked = [...signup.querySelectorAll("[name=actividad]:checked")];

  // La ficha de Google se abre con la actividad y el nivel ya marcados
  const params = new URLSearchParams({ usp: "pp_url" });
  checked.forEach((c) => params.append("entry.479301265", c.value));
  params.append("entry.588393791", level);
  signupGoogle.href = `${GOOGLE_FORM}?${params}`;

  const lines = ["¡Hola! Completé la ficha de inscripción 2026."];
  if (name) lines.push(`Nombre: ${name}`);
  if (checked.length) lines.push(`Actividad: ${checked.map((c) => c.parentElement.textContent.trim()).join(", ")}`);
  lines.push(`Nivel: ${level}`);
  signupWa.href = waLink(lines.join("\n"));
}
signup.addEventListener("input", updateSignup);
signup.addEventListener("submit", (e) => e.preventDefault());
// Después de abrir la ficha, se destaca el paso 2
signupGoogle.addEventListener("click", () => {
  signupGoogle.classList.add("btn-line");
  signupWa.classList.remove("btn-line");
});
updateSignup();

/* ---------- Visor de fotos de la galería ---------- */
const viewer = document.getElementById("viewer");
const viewerImg = document.getElementById("viewer-img");
const viewerCount = document.getElementById("viewer-count");
const photos = [...document.querySelectorAll(".photos img")];
let current = 0;
function showPhoto(i) {
  current = (i + photos.length) % photos.length;
  viewerImg.src = photos[current].src;
  viewerImg.alt = photos[current].alt;
  viewerCount.textContent = `${current + 1} de ${photos.length}`;
}
// Cada foto queda dentro de un botón, para abrirla con mouse, dedo o teclado
photos.forEach((img, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = img.className;
  img.className = "";
  img.replaceWith(button);
  button.append(img);
  button.addEventListener("click", () => { showPhoto(i); viewer.showModal(); });
});
document.getElementById("viewer-prev").addEventListener("click", () => showPhoto(current - 1));
document.getElementById("viewer-next").addEventListener("click", () => showPhoto(current + 1));
document.getElementById("viewer-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showPhoto(current - 1);
  if (e.key === "ArrowRight") showPhoto(current + 1);
});

/* ---------- Guitarra que suena ---------- */
const svg = document.getElementById("guitar");
const group = document.getElementById("strings");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const END = 1234; // donde las cuerdas llegan al puente

// De arriba hacia abajo: Mi grave, La, Re, Sol, Si, Mi agudo
const strings = [82.41, 110, 146.83, 196, 246.94, 329.63].map((freq, i) => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("stroke-width", 6 - i * 0.7);
  group.append(path);
  return { freq, path, y: 130 + i * 32, amp: 0, x: 850, buffer: null };
});
const draw = (s, offset) =>
  s.path.setAttribute("d", `M0 ${s.y}Q${s.x} ${s.y + offset} ${END} ${s.y}`);
strings.forEach((s) => draw(s, 0));

let audio;
function getAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!audio && Ctx) audio = new Ctx();
  if (audio && audio.state === "suspended") audio.resume();
  return audio;
}

// Sonido de cuerda pulsada (algoritmo Karplus-Strong)
function makeBuffer(ctx, freq) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, rate * 2.5, rate);
  const data = buffer.getChannelData(0);
  const period = Math.round(rate / freq);
  for (let i = 0; i < data.length; i++) {
    data[i] = i < period
      ? Math.random() * 2 - 1
      : 0.498 * (data[i - period] + data[Math.max(0, i - period - 1)]);
  }
  for (let i = 1; i <= 2000; i++) data[data.length - i] *= i / 2000;
  return buffer;
}

function playSound(s, delay) {
  const ctx = getAudio();
  if (!ctx) return;
  s.buffer = s.buffer || makeBuffer(ctx, s.freq);
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = 0.22;
  source.buffer = s.buffer;
  source.connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + delay);
}

let running = false;
function animate(time) {
  let moving = false;
  strings.forEach((s, i) => {
    s.amp *= 0.95;
    if (s.amp < 0.4) s.amp = 0;
    else moving = true;
    draw(s, s.amp * Math.sin(time * (0.045 + i * 0.006)));
  });
  running = moving;
  if (moving) requestAnimationFrame(animate);
}

function pluck(s, x = 850, delay = 0) {
  playSound(s, delay);
  if (calm.matches) return;
  setTimeout(() => {
    s.x = Math.min(Math.max(x, 100), END - 60);
    s.amp = 34;
    if (!running) {
      running = true;
      requestAnimationFrame(animate);
    }
  }, delay * 1000);
}

// Clic o toque: suena la cuerda más cercana. Arrastrar: suenan las que se cruzan.
let last = null;
function toSvg(e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
}
svg.addEventListener("pointerdown", (e) => {
  const p = toSvg(e);
  const near = strings.reduce((a, b) => (Math.abs(b.y - p.y) < Math.abs(a.y - p.y) ? b : a));
  if (Math.abs(near.y - p.y) < 40) pluck(near, p.x);
  last = p.y;
});
svg.addEventListener("pointermove", (e) => {
  if (last === null) return;
  const p = toSvg(e);
  strings.forEach((s) => { if ((last - s.y) * (p.y - s.y) < 0) pluck(s, p.x); });
  last = p.y;
});
["pointerup", "pointercancel"].forEach((type) => window.addEventListener(type, () => { last = null; }));

// El micrófono lleva a Shows sin hacer sonar las cuerdas
document.getElementById("mic").addEventListener("pointerdown", (e) => e.stopPropagation());

document.getElementById("strum").addEventListener("click", () => {
  strings.forEach((s, i) => pluck(s, 850, i * 0.05));
});