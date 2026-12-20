"use strict";

/*
  Wedding Photo Delivery — demo frontend logic.

  IMPORTANT (honest limits):
  - Face matching here is SIMULATED demo logic. It does not recognise faces.
    A real deployment must send the selfie + gallery photos to a backend
    face-recognition service and only return that guest's matched photos.
  - The studio lock below is a UI demo only, not real authentication.
  - Live FTP photos arrive through the laptop bridge (bridge/camera_bridge.py),
    which uploads to your backend API. This static page only simulates that
    arrival so the flow can be tried without a camera.
*/

const $ = (id) => document.getElementById(id);

// ---------- Sample gallery (SVG/CSS placeholders, no stock photos) ----------
const SAMPLE_PHOTOS = [
  { id: "sample-1", label: "Haldi", emoji: "🌼", hue: 45, guests: ["priya", "rahul"] },
  { id: "sample-2", label: "Varmala", emoji: "💐", hue: 330, guests: ["priya"] },
  { id: "sample-3", label: "Baraat", emoji: "🥁", hue: 20, guests: ["rahul", "aman"] },
  { id: "sample-4", label: "Reception", emoji: "✨", hue: 265, guests: ["priya", "aman"] },
  { id: "sample-5", label: "Sangeet", emoji: "🎶", hue: 200, guests: ["aman"] },
  { id: "sample-6", label: "Vidaai", emoji: "🕊️", hue: 150, guests: ["priya", "rahul", "aman"] },
];

let photos = SAMPLE_PHOTOS.map((p) => ({ ...p, live: false, url: null }));
let liveCounter = 0;
let guestMatched = false;

function placeholderSvg(photo) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${photo.hue},65%,55%)"/>` +
    `<stop offset="1" stop-color="hsl(${(photo.hue + 60) % 360},65%,35%)"/>` +
    `</linearGradient></defs>` +
    `<rect width="600" height="450" fill="url(#g)"/>` +
    `<text x="300" y="215" font-size="90" text-anchor="middle">${photo.emoji}</text>` +
    `<text x="300" y="300" font-size="42" fill="white" text-anchor="middle" font-family="sans-serif">${photo.label}</text>` +
    `</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function photoCard(photo, matchPercent) {
  const figure = document.createElement("figure");
  figure.className = "photo";
  const src = photo.url || placeholderSvg(photo);
  figure.innerHTML =
    (photo.live ? `<span class="badge">Camera live</span>` : "") +
    `<img alt="${photo.label}" src="${src}" />` +
    `<figcaption><span>${photo.label}</span>` +
    (matchPercent ? `<span class="match">${matchPercent}% match</span>` : "") +
    `<a class="download" href="${src}" download="${photo.id}.jpg">⬇️ Download karo</a>` +
    `</figcaption>`;
  return figure;
}

function renderGallery() {
  const gallery = $("gallery");
  gallery.innerHTML = "";
  photos.forEach((photo) => gallery.appendChild(photoCard(photo)));
  $("photo-count").textContent = String(photos.length);
}

// ---------- Tabs ----------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${btn.dataset.tab}`);
    });
  });
});

// ---------- Studio lock (demo only) ----------
$("unlock-btn").addEventListener("click", () => {
  if ($("studio-password").value.trim().length < 4) {
    alert("Password kam se kam 4 character ka dalo (demo lock).");
    return;
  }
  $("studio-lock").classList.add("hidden");
  $("studio").classList.remove("hidden");
});

// ---------- Wedding create + QR placeholder ----------
function drawQrPlaceholder(canvas, text) {
  // Deterministic pseudo-QR pattern for demo. Real deployment: generate a
  // real QR code of the guest link with a QR library / backend.
  const ctx = canvas.getContext("2d");
  const cells = 25;
  const size = canvas.width / cells;
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111";
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if (rand() > 0.52) ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const finder = (x, y) => {
    ctx.fillStyle = "#111"; ctx.fillRect(x * size, y * size, size * 7, size * 7);
    ctx.fillStyle = "#fff"; ctx.fillRect((x + 1) * size, (y + 1) * size, size * 5, size * 5);
    ctx.fillStyle = "#111"; ctx.fillRect((x + 2) * size, (y + 2) * size, size * 3, size * 3);
  };
  finder(0, 0); finder(cells - 7, 0); finder(0, cells - 7);
}

$("create-wedding-btn").addEventListener("click", () => {
  const name = $("wedding-name").value.trim() || "Priya & Arjun";
  const date = $("wedding-date").value || "date TBD";
  const code = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wedding";
  $("wedding-title").textContent = `${name} · ${date}`;
  $("wedding-code").textContent = code;
  $("wedding-link").textContent = `${location.origin}${location.pathname}?wedding=${code}`;
  $("guest-code").value = code;
  drawQrPlaceholder($("qr-canvas"), code);
  $("wedding-result").classList.remove("hidden");
});

// ---------- Photographer upload ----------
$("photo-upload").addEventListener("change", (event) => {
  [...event.target.files].forEach((file, i) => {
    photos.unshift({
      id: `upload-${Date.now()}-${i}`,
      label: file.name.replace(/\.[^.]+$/, "") || "Uploaded photo",
      emoji: "📸",
      hue: 40,
      guests: ["priya", "rahul", "aman"],
      live: false,
      url: URL.createObjectURL(file),
    });
  });
  renderGallery();
});

// ---------- Live FTP panel (simulated arrival) ----------
$("live-toggle").addEventListener("change", (event) => {
  const on = event.target.checked;
  $("live-state").textContent = on ? "LIVE" : "OFF";
  $("ftp-details").classList.toggle("hidden", !on);
  $("live-banner").classList.toggle("hidden", !on);
});

function addLivePhoto() {
  liveCounter += 1;
  photos.unshift({
    id: `live-${liveCounter}`,
    label: `Live photo ${liveCounter}`,
    emoji: "📷",
    hue: (liveCounter * 47) % 360,
    guests: ["priya", "rahul", "aman"],
    live: true,
    url: null,
  });
  renderGallery();
  if (guestMatched) renderGuestGallery();
}

$("simulate-live-btn").addEventListener("click", () => {
  if (!$("live-toggle").checked) {
    alert("Pehle Live Camera ON karo.");
    return;
  }
  addLivePhoto();
});

// ---------- Guest selfie + simulated matching ----------
$("selfie-upload").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const preview = $("selfie-preview");
  preview.src = URL.createObjectURL(file);
  preview.classList.remove("hidden");
});

function renderGuestGallery() {
  // SIMULATED matching: in this demo every guest is treated as "priya" plus
  // all live/uploaded photos, so only a subset is shown. Replace this with
  // a real backend face-recognition call in production.
  const matched = photos.filter((p) => p.live || p.guests.includes("priya"));
  const gallery = $("guest-gallery");
  gallery.innerHTML = "";
  matched.forEach((photo, i) => gallery.appendChild(photoCard(photo, 98 - i * 2)));
  $("guest-gallery-title").textContent = `Tumhari ${matched.length} photos mil gayi!`;
  $("guest-gallery-wrap").classList.remove("hidden");
}

$("match-btn").addEventListener("click", () => {
  const status = $("match-status");
  status.textContent = "AI tumhari photos dhoondh raha hai… (demo matching)";
  setTimeout(() => {
    guestMatched = true;
    status.textContent = "Match ho gaya — neeche sirf tumhari photos hain.";
    renderGuestGallery();
  }, 900);
});

$("check-new-btn").addEventListener("click", () => {
  renderGuestGallery();
  $("match-status").textContent = "Nayi live photos check kar li — dobara selfie nahi chahiye.";
});

// Prefill wedding code from ?wedding= link (QR scan).
const params = new URLSearchParams(location.search);
if (params.get("wedding")) $("guest-code").value = params.get("wedding");

renderGallery();
