// Instagram account that receives bookings.

const $ = id => document.getElementById(id);
const form = $("trip");
const field = form.elements;

// Menu on small screens
const menu = document.querySelector(".menu");
const nav = $("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", () => setMenu(false));

// Booking message
const pad = n => String(n).padStart(2, "0");
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const showDate = v => v.split("-").reverse().join("-");
const totalDays = () => field.from.value && field.to.value
  ? Math.round((Date.parse(field.to.value) - Date.parse(field.from.value)) / 86400000) + 1 : 0;

function update() {
  field.from.min = today;
  field.to.min = field.from.value || today;
  const days = totalDays();
  const dayText = days > 0 ? `${days} ${days === 1 ? "day" : "days"}` : "";
  $("days").textContent = days < 0 || (days === 0 && field.from.value && field.to.value)
    ? "The To date must be on or after the From date"
    : dayText ? `Total: ${dayText}` : "Select From and To dates to see the total days";
  const place = field.place.value.trim();
  const name = field.name.value.trim();
  $("message").textContent = [
    "Hello 🙏 Sri Thirumalai Travels, I would like to book a trip.",
    `Vehicle: ${field.vehicle.value}`,
    `Trip: ${field.trip.value}`,
    place && `Place: ${place}`,
    field.from.value && `From date: ${showDate(field.from.value)}`,
    field.to.value && `To date: ${showDate(field.to.value)}`,
    dayText && `Total: ${dayText}`,
    field.people.value && `People: ${field.people.value}`,
    name && `Name: ${name}`,
    "Please share the fare and details. Thank you.",
  ].filter(Boolean).join("\n");
}
form.addEventListener("input", update);
update();

// Service, vehicle and place links fill in the form
document.addEventListener("click", event => {
  const link = event.target.closest('a[href="#book"]');
  if (!link) return;
  for (const key of ["vehicle", "trip", "place"]) {
    if (link.dataset[key]) field[key].value = link.dataset[key];
  }
  update();
});

// Destination board
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const places = document.querySelectorAll(".route button");
const roll = (el, from, to) => calm.matches ? null
  : el.animate([{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }], { duration: 220, easing: "ease-in-out" });
let turn = 0;
async function showOnBoard(place, note) {
  const mine = ++turn;
  const lines = [$("board-place"), $("board-note")];
  await Promise.all(lines.map(el => roll(el, "0", "-160%")?.finished));
  if (mine !== turn) return;
  lines[0].textContent = place;
  lines[1].textContent = note;
  lines.forEach(el => roll(el, "160%", "0"));
}
places.forEach(button => {
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    places.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    field.trip.value = button.dataset.trip;
    field.place.value = button.dataset.place;
    update();
    showOnBoard(button.dataset.place, button.dataset.note);
  });
});

// Quick booking on the home section
$("quick").addEventListener("submit", event => {
  event.preventDefault();
  const place = $("quick-place").value.trim();
  if (place) field.place.value = place;
  field.vehicle.value = document.querySelector(".picker [aria-pressed=true]").dataset.vehicle;
  update();
  $("book").scrollIntoView();
  (place ? field.from : field.place).focus({ preventScroll: true });
});

// Two ways to copy, because browsers inside apps such as Instagram often block one of them
async function copy(text) {
  const box = document.createElement("textarea");
  box.value = text;
  box.readOnly = true;
  box.style.cssText = "position:fixed;top:0;left:0;font-size:16px;opacity:0";
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  box.remove();
  try {
    const wait = new Promise((_, fail) => setTimeout(fail, 1500));
    await Promise.race([navigator.clipboard.writeText(text), wait]);
    ok = true;
  } catch {}
  return ok;
}

// Instagram's own browser opens the chat better in the same tab
const chat = $("chat");
const inInstagram = /Instagram/i.test(navigator.userAgent);
if (inInstagram) chat.removeAttribute("target");
form.addEventListener("input", () => {
  if (chat.hidden) return;
  chat.hidden = true;
  $("status").textContent = "You changed the details. Copy the message again.";
});

const problems = {
  place: "Enter where you want to go.",
  from: "Choose a From date from today onwards.",
  to: "Choose a To date on or after the From date.",
  people: "Enter the number of people, from 1 to 60.",
};
field.place.required = field.from.required = true;

// Shows what is missing; true when the booking can be sent
function ready() {
  update();
  const names = Object.keys(problems);
  const ok = n => field[n].checkValidity() && (n !== "place" || field.place.value.trim());
  names.forEach(n => field[n].setAttribute("aria-invalid", String(!ok(n))));
  const bad = names.find(n => !ok(n));
  if (bad) {
    $("status").textContent = problems[bad];
    field[bad].focus();
  }
  return !bad;
}

// WhatsApp number with country code, digits only
const WHATSAPP = "919095592755";
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!ready()) return;
  const link = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent($("message").textContent)}`;
  $("status").textContent = "WhatsApp is opening with your message. Tap Send to finish your booking.";
  if (!calm.matches) {
    const go = form.querySelector(".go");
    go.querySelector(":scope > svg").animate([{ transform: "translateX(-80px)" }, { transform: `translateX(${go.offsetWidth + 20}px)` }], { duration: 1400, easing: "ease-in" });
    go.querySelector("span").animate([{ opacity: 1 }, { opacity: .15, offset: .2 }, { opacity: .15, offset: .8 }, { opacity: 1 }], 1500);
  }
  if (inInstagram) location.href = link;
  else window.open(link, "_blank", "noopener");
});

$("insta").addEventListener("click", async () => {
  if (!ready()) return;
  const message = $("message");
  const copied = await copy(message.textContent);
  chat.hidden = false;
  if (copied) {
    $("status").textContent = "Message copied. Paste it in the Instagram chat and tap Send. If the chat did not open, tap the button below.";
    if (inInstagram) location.href = chat.href;
    else window.open(chat.href, "_blank", "noopener");
  } else {
    getSelection().selectAllChildren(message);
    $("status").textContent = "This browser blocked copying. Long-press the message above, tap Copy, then open the chat and paste it.";
  }
  // Keep the message, the note and the chat button together on screen
  requestAnimationFrame(() => (copied ? chat : message).scrollIntoView({ block: copied ? "nearest" : "start" }));
});

// Photo viewer
const viewer = $("viewer");
document.querySelector(".gallery").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const photo = viewer.querySelector("img");
  photo.src = button.dataset.photo;
  photo.alt = button.querySelector("img").alt;
  viewer.showModal();
});
viewer.addEventListener("click", event => {
  if (event.target.tagName !== "IMG") viewer.close();
});

// The small van in the header drives as the visitor scrolls
let waiting = false;
function drive() {
  waiting = false;
  const root = document.documentElement;
  const length = root.scrollHeight - innerHeight;
  root.style.setProperty("--p", length > 0 ? Math.min(1, Math.max(0, scrollY / length)).toFixed(4) : 0);
}
function askDrive() {
  if (!waiting) { waiting = true; requestAnimationFrame(drive); }
}
addEventListener("scroll", askDrive, { passive: true });
addEventListener("resize", askDrive);
drive();

// Vehicles pull in and safety icons draw once
const watcher = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) { entry.target.classList.add("seen"); watcher.unobserve(entry.target); }
  }
}, { threshold: .25 });
document.querySelectorAll(".vehicle, .safety li").forEach(el => watcher.observe(el));

// The 3D letters lean with the mouse
const heroBox = document.querySelector(".hero");
heroBox.addEventListener("pointermove", event => {
  if (calm.matches || event.pointerType !== "mouse") return;
  heroBox.style.setProperty("--x", ((.5 - event.clientX / innerWidth) * 1.6).toFixed(2));
});

// Welcome voice: uses the voices already on the visitor's phone or computer
const greetings = {
  ta: ["வணக்கம், ஸ்ரீ திருமலை டூர்ஸ் & டிராவல்ஸ் உங்களை அன்புடன் வரவேற்கிறது", "கேட்க தட்டவும்", "வணக்கம்! ஸ்ரீ திருமலை டூர்ஸ் அண்ட் டிராவல்ஸ் உங்களை அன்புடன் வரவேற்கிறது."],
  en: ["Hello, Sri Thirumalai Tours & Travels warmly welcomes you", "Tap to listen", "Hello! Sri Thirumalai Tours and Travels warmly welcomes you."],
  te: ["నమస్కారం, శ్రీ తిరుమల టూర్స్ & ట్రావెల్స్ మిమ్మల్ని ప్రేమతో స్వాగతిస్తోంది", "వినడానికి నొక్కండి", "నమస్కారం! శ్రీ తిరుమల టూర్స్ అండ్ ట్రావెల్స్ మిమ్మల్ని ప్రేమతో స్వాగతిస్తోంది."],
  ml: ["നമസ്കാരം, ശ്രീ തിരുമല ടൂർസ് & ട്രാവൽസ് നിങ്ങളെ സ്നേഹത്തോടെ സ്വാഗതം ചെയ്യുന്നു", "കേൾക്കാൻ തൊടുക", "നമസ്കാരം! ശ്രീ തിരുമല ടൂർസ് ആൻഡ് ട്രാവൽസ് നിങ്ങളെ സ്നേഹത്തോടെ സ്വാഗതം ചെയ്യുന്നു."],
  kn: ["ನಮಸ್ಕಾರ, ಶ್ರೀ ತಿರುಮಲ ಟೂರ್ಸ್ & ಟ್ರಾವೆಲ್ಸ್ ನಿಮ್ಮನ್ನು ಪ್ರೀತಿಯಿಂದ ಸ್ವಾಗತಿಸುತ್ತದೆ", "ಕೇಳಲು ಒತ್ತಿರಿ", "ನಮಸ್ಕಾರ! ಶ್ರೀ ತಿರುಮಲ ಟೂರ್ಸ್ ಅಂಡ್ ಟ್ರಾವೆಲ್ಸ್ ನಿಮ್ಮನ್ನು ಪ್ರೀತಿಯಿಂದ ಸ್ವಾಗತಿಸುತ್ತದೆ."],
  hi: ["नमस्ते, श्री तिरुमलै टूर्स & ट्रैवल्स आपका स्नेहपूर्वक स्वागत करता है", "सुनने के लिए छुएँ", "नमस्ते! श्री तिरुमलै टूर्स एंड ट्रैवल्स आपका स्नेहपूर्वक स्वागत करता है।"],
};
const synth = window.speechSynthesis;
const speakButton = $("speak"), language = $("voice-lang"), voiceNote = $("voice-note");
let line = null, watch = 0;
const findVoice = code => synth.getVoices().filter(v => v.lang.toLowerCase().startsWith(code))
  .sort((a, b) => /IN$/i.test(b.lang) - /IN$/i.test(a.lang))[0];
function showGreeting() {
  const [text, hint] = greetings[language.value];
  $("greeting").textContent = text;
  $("greeting").lang = language.value;
  voiceNote.textContent = hint;
}
function stopVoice() {
  line = null;
  clearInterval(watch);
  if (synth?.speaking || synth?.pending) synth.cancel();
  speakButton.classList.remove("speaking");
}
function playVoice() {
  stopVoice();
  showGreeting();
  if (!synth) { voiceNote.textContent = "This browser cannot play the voice."; return; }
  let code = language.value;
  // Phones without this language's voice still get a spoken welcome in English
  if (synth.getVoices().length && !findVoice(code)) {
    voiceNote.textContent = `No ${language.selectedOptions[0].text} voice on this device. Playing English.`;
    code = "en";
  }
  const mine = line = new SpeechSynthesisUtterance(greetings[code][2]);
  const voice = findVoice(code);
  if (voice) mine.voice = voice;
  mine.lang = voice?.lang || code + "-IN";
  mine.rate = .92;
  mine.onstart = () => speakButton.classList.add("speaking");
  mine.onend = mine.onerror = event => {
    if (line !== mine) return;
    stopVoice();
    if (event.type === "error") voiceNote.textContent = "The voice did not play. Try another language.";
  };
  synth.speak(mine);
  // Some browsers never report the end, so check for it
  let quiet = 0;
  watch = setInterval(() => {
    quiet = synth.speaking ? 0 : quiet + 1;
    if (quiet > 3) stopVoice();
  }, 400);
}
synth?.getVoices(); // starts loading the voice list
const voiceBox = $("voice-box");
speakButton.addEventListener("click", () => {
  voiceBox.hidden = false;
  if (line) stopVoice(); else playVoice();
});
$("voice-close").addEventListener("click", () => {
  stopVoice();
  voiceBox.hidden = true;
  speakButton.focus({ preventScroll: true });
});
language.addEventListener("change", playVoice);
showGreeting();
addEventListener("pagehide", stopVoice);

// Pause the driving scene: by button, or while it is off screen
const scene = document.querySelector(".stage");
const pause = scene.querySelector(".pause");
let paused = false, visible = true;
const setScene = () => scene.classList.toggle("stopped", paused || !visible);
pause.addEventListener("click", () => {
  paused = !paused;
  pause.textContent = paused ? "Play" : "Pause";
  pause.setAttribute("aria-label", pause.textContent + " animation");
  document.body.classList.toggle("still", paused);
  setScene();
});
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; setScene(); }).observe(scene);

// The van drives in first. The buttons, or a finger swipe, slide one vehicle out and the other in on the same road
const caption = scene.querySelector(".caption");
const picks = [...scene.querySelectorAll(".picker button")];
const slides = picks.map(b => scene.querySelector(`.rig.${b.dataset.show} .slide`));
const bookButton = document.querySelector("#quick button");
let shown = 0, side = 1, moving = false, movingTimer = 0, captionTimer = 0;
// side: where the waiting vehicle stands, 1 = right of the scene, -1 = left; pull: how far the finger has moved
const place = (pull = 0) => slides.forEach((slide, i) => {
  slide.style.transform = `translate3d(calc(${i === shown ? 0 : side * 175}cqw + ${pull}px), 0, 0)`;
});
const settle = () => {
  moving = true;
  clearTimeout(movingTimer);
  movingTimer = setTimeout(() => { moving = false; }, 850);
  scene.classList.remove("held");
  void scene.offsetWidth; // lets the slide start from where the finger left it
  place();
};
function choose(index) {
  if (paused) pause.click();
  if (index === shown) return;
  shown = index;
  side = -side; // the vehicle that leaves goes on in the same direction
  settle();
  const button = picks[index];
  picks.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
  field.vehicle.value = button.dataset.vehicle;
  update();
  bookButton.textContent = `Book the ${button.dataset.show}`;
  caption.classList.add("away");
  clearTimeout(captionTimer);
  captionTimer = setTimeout(() => {
    caption.children[0].textContent = button.dataset.name;
    caption.children[1].textContent = button.dataset.kind;
    caption.classList.remove("away");
  }, 300);
}
picks.forEach((button, i) => button.addEventListener("click", () => choose(i)));
scene.addEventListener("animationend", event => {
  if (event.animationName.startsWith("arrive")) scene.classList.remove("fresh");
});

let touch = null;
scene.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button || moving || event.target.closest("button")) return;
  touch = { id: event.pointerId, x: event.clientX, time: event.timeStamp, pull: 0 };
});
scene.addEventListener("pointermove", event => {
  if (!touch || event.pointerId !== touch.id) return;
  const pull = event.clientX - touch.x;
  if (!scene.classList.contains("held")) {
    if (Math.abs(pull) < 8) return;
    scene.classList.add("held");
    scene.setPointerCapture(event.pointerId);
  }
  touch.pull = pull;
  side = pull < 0 ? 1 : -1; // the next vehicle follows the finger in
  place(pull * 1.4);
});
const letGo = event => {
  if (!touch || event.pointerId !== touch.id) return;
  const { pull, time } = touch;
  touch = null;
  if (!scene.classList.contains("held")) return;
  const far = Math.abs(pull) > scene.clientWidth * .22 || Math.abs(pull) / (event.timeStamp - time) > .45;
  if (far && event.type === "pointerup") choose(1 - shown); else settle();
};
scene.addEventListener("pointerup", letGo);
scene.addEventListener("pointercancel", letGo);

// Phones: long place lists start short, and the bottom bar leaves while booking
for (const route of document.querySelectorAll(".route")) {
  const count = route.querySelectorAll("li").length;
  if (count < 9) continue;
  const all = document.createElement("button");
  all.type = "button";
  all.className = "all";
  all.textContent = `Show all ${count} places`;
  all.addEventListener("click", () => {
    route.classList.remove("short");
    route.querySelectorAll("li button")[6].focus({ preventScroll: true });
  });
  route.classList.add("short");
  route.append(all);
}
new IntersectionObserver(([entry]) => document.body.classList.toggle("booking", entry.isIntersecting), { rootMargin: "-45% 0px -45% 0px" }).observe($("book"));

// The travelling light and the floating run only on cards that are on screen
const lights = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle("lit", entry.isIntersecting);
    if (!entry.isIntersecting) entry.target.classList.remove("in"); // swing in again next time
  }
});
const arrivals = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add("in");
}, { rootMargin: "0px 0px -12% 0px" });
document.querySelectorAll(".hero, .board").forEach(el => lights.observe(el));
document.querySelectorAll(".vehicle, .service, .safety li, .gallery button").forEach(el => {
  el.classList.add("mover");
  lights.observe(el);
  arrivals.observe(el);
});
