"use strict";

/* =========================================================
   account.js – Λογαριασμοί χρηστών
   Φορτώνεται σε όλες τις σελίδες ΠΡΙΝ από το app.js.
   Δίνει στο app.js:
     currentUser  : Promise με τον χρήστη ({id, name, email}) ή null
     loginLink()  : διεύθυνση login.html?next=<τρέχουσα σελίδα>
   Ό,τι έρχεται από τον server μπαίνει στη σελίδα με textContent.
   ========================================================= */

// Αίτημα προς τον server. Επιστρέφει { ok, status, data, server }.
// server: false όταν δεν απάντησε server με JSON (π.χ. GitHub Pages).
async function accAitima(method, url, body) {
  const epiloges = { method };
  if (body !== undefined) {
    epiloges.headers = { "Content-Type": "application/json" };
    epiloges.body = JSON.stringify(body);
  }
  try {
    const apantisi = await fetch(url, epiloges);
    const eidos = apantisi.headers.get("Content-Type") || "";
    if (!eidos.includes("application/json")) {
      return { ok: false, status: apantisi.status, data: {}, server: false };
    }
    return { ok: apantisi.ok, status: apantisi.status, data: await apantisi.json(), server: true };
  } catch (e) {
    return { ok: false, status: 0, data: { error: "Ο server δεν απαντά. Δοκιμάστε ξανά σε λίγο." }, server: false };
  }
}

/* ---------- Ο τρέχων χρήστης ---------- */

// Μία μόνο κλήση του GET /api/me ανά φόρτωση σελίδας.
const currentUser = accAitima("GET", "api/me").then((a) => (a.ok ? a.data : null));

function accSelidaTora() {
  return location.pathname.split("/").pop() || "index.html";
}

// login.html?next=<η τρέχουσα σελίδα, μαζί με τις παραμέτρους της>
// Στις σελίδες login/register κρατά το next που ήδη υπάρχει.
function loginLink() {
  const selida = accSelidaTora();
  if (selida === "login.html" || selida === "register.html") {
    return "login.html" + location.search;
  }
  return "login.html?next=" + encodeURIComponent(selida + location.search);
}

// Η σελίδα στην οποία πάμε μετά από επιτυχία: μόνο σελίδα .html του ίδιου site.
function accNext() {
  const next = new URLSearchParams(location.search).get("next");
  if (!next) return "index.html";
  try {
    const u = new URL(next, location.href);
    if (u.origin !== location.origin) return "index.html";
    const selida = u.pathname.split("/").pop();
    if (!/^[\w-]+\.html$/.test(selida) || selida === "login.html" || selida === "register.html") {
      return "index.html";
    }
    return selida + u.search;
  } catch (e) {
    return "index.html";
  }
}

/* ---------- Μενού: «Σύνδεση» ή όνομα + «Αποσύνδεση» ---------- */

currentUser.then((user) => {
  const li = document.getElementById("account");
  if (!li) return;
  li.textContent = "";

  if (!user) {
    const link = document.createElement("a");
    link.href = loginLink();
    link.textContent = "Σύνδεση";
    li.appendChild(link);
    return;
  }

  const onoma = document.createElement("span");
  onoma.className = "account-onoma";
  onoma.textContent = user.name;

  const koumpi = document.createElement("button");
  koumpi.type = "button";
  koumpi.className = "koumpi";
  koumpi.textContent = "Αποσύνδεση";

  const minima = document.createElement("span");
  minima.setAttribute("role", "alert");

  koumpi.addEventListener("click", async () => {
    koumpi.disabled = true;
    minima.textContent = "";
    const apantisi = await accAitima("POST", "api/logout");
    if (apantisi.ok) {
      location.href = "index.html";
    } else {
      koumpi.disabled = false;
      minima.textContent = apantisi.data.error || "Η αποσύνδεση δεν ολοκληρώθηκε.";
    }
  });

  li.append(onoma, koumpi, minima);
});

/* ---------- Βοηθητικά για τις φόρμες ---------- */

// Σφάλμα κάτω από ένα πεδίο (<p id="<id>-sfalma">) + aria-invalid.
function accSfalmaPediou(pedio, minima) {
  const p = document.getElementById(pedio.id + "-sfalma");
  if (p) p.textContent = minima;
  if (minima) pedio.setAttribute("aria-invalid", "true");
  else pedio.removeAttribute("aria-invalid");
}

function accMinimaServer(apantisi, parapompi) {
  if (apantisi.server) return apantisi.data.error || "Κάτι πήγε στραβά.";
  return apantisi.data.error || parapompi;
}

/* ---------- Σελίδα σύνδεσης (login.html) ---------- */

function accFormaSyndesis() {
  const forma = document.getElementById("forma-login");
  if (!forma) return;

  const pedioEmail = document.getElementById("email");
  const pedioKodikou = document.getElementById("kodikos");
  const minimaServer = document.getElementById("minima-server");
  const koumpi = forma.querySelector("button[type=submit]");

  // Ο σύνδεσμος προς την εγγραφή κρατά το next
  document.getElementById("link-eggrafis").href = "register.html" + location.search;

  forma.addEventListener("submit", async (e) => {
    e.preventDefault();
    minimaServer.textContent = "";

    const email = pedioEmail.value.trim();
    const kodikos = pedioKodikou.value;

    const lathosEmail = email ? "" : "Συμπληρώστε email.";
    const lathosKodikou = kodikos ? "" : "Συμπληρώστε κωδικό.";
    accSfalmaPediou(pedioEmail, lathosEmail);
    accSfalmaPediou(pedioKodikou, lathosKodikou);
    if (lathosEmail) { pedioEmail.focus(); return; }
    if (lathosKodikou) { pedioKodikou.focus(); return; }

    koumpi.disabled = true;
    const apantisi = await accAitima("POST", "api/login", { email, password: kodikos });
    if (apantisi.ok) {
      location.href = accNext();
      return;
    }
    koumpi.disabled = false;
    minimaServer.textContent = accMinimaServer(apantisi, "Η σύνδεση δεν γίνεται χωρίς server.");
  });
}

/* ---------- Σελίδα εγγραφής (register.html) ---------- */

function accFormaEggrafis() {
  const forma = document.getElementById("forma-eggrafis");
  if (!forma) return;

  const pedioOnomatos = document.getElementById("onoma");
  const pedioEmail = document.getElementById("email");
  const pedioKodikou = document.getElementById("kodikos");
  const minimaServer = document.getElementById("minima-server");
  const koumpi = forma.querySelector("button[type=submit]");

  document.getElementById("link-syndesis").href = "login.html" + location.search;

  forma.addEventListener("submit", async (e) => {
    e.preventDefault();
    minimaServer.textContent = "";

    const name = pedioOnomatos.value.trim();
    const email = pedioEmail.value.trim();
    const kodikos = pedioKodikou.value;

    const lathosOnomatos = name ? "" : "Συμπληρώστε ονοματεπώνυμο.";
    const lathosEmail = !email
      ? "Συμπληρώστε email."
      : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Το email δεν είναι έγκυρο, π.χ. it2xxxx@hua.gr.");
    const lathosKodikou = kodikos.length >= 8 ? "" : "Ο κωδικός πρέπει να έχει τουλάχιστον 8 χαρακτήρες.";
    accSfalmaPediou(pedioOnomatos, lathosOnomatos);
    accSfalmaPediou(pedioEmail, lathosEmail);
    accSfalmaPediou(pedioKodikou, lathosKodikou);
    if (lathosOnomatos) { pedioOnomatos.focus(); return; }
    if (lathosEmail) { pedioEmail.focus(); return; }
    if (lathosKodikou) { pedioKodikou.focus(); return; }

    koumpi.disabled = true;
    const apantisi = await accAitima("POST", "api/register", { name, email, password: kodikos });
    if (apantisi.ok) {
      // Ο server συνδέει τον χρήστη μετά την εγγραφή
      location.href = accNext();
      return;
    }
    koumpi.disabled = false;
    minimaServer.textContent = accMinimaServer(apantisi, "Η εγγραφή δεν γίνεται χωρίς server.");
  });
}

accFormaSyndesis();
accFormaEggrafis();