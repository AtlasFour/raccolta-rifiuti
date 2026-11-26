/* Raccolta rifiuti: calendario e promemoria la sera prima.
   Sul telefono (app Android) le notifiche le programma il sistema e arrivano anche ad app chiusa.
   Sul PC (pagina aperta nel browser) la notifica arriva solo se la pagina e' aperta. */
(function () {
  "use strict";

  var ICONE = { residuo: "🗑️", organico: "🍎", carta: "📄", plastica: "🧴", vetro: "🍾", pannolini: "🧷" };
  var GIORNI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
  var MAX_NOTIFICHE = 60; // circa 4 mesi: si riprogrammano a ogni apertura

  var comuni = window.COMUNI || {};
  var nomiComuni = Object.keys(comuni).sort();
  var imp = leggiImpostazioni();
  var meseVisto = primoDelMese(new Date());

  function leggiImpostazioni() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem("impostazioni") || "{}"); } catch (e) {}
    return {
      comune: comuni[d.comune] ? d.comune : nomiComuni[0],
      ora: d.ora || "20:00",
      attivo: d.attivo !== false
    };
  }
  function salvaImpostazioni() { localStorage.setItem("impostazioni", JSON.stringify(imp)); }

  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function primoDelMese(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function piuGiorni(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function oggiZero() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function dataLunga(d) {
    return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function dati() { return comuni[imp.comune] || { tipi: {}, consigli: {}, raccolte: {} }; }
  function raccolta(d) { return dati().raccolte[iso(d)] || []; }
  function chip(t) {
    return '<span class="chip ' + t + '" style="background:var(--' + t + ')">' + ICONE[t] + " " + esc(dati().tipi[t] || t) + "</span>";
  }
  function consigli(lista) {
    var c = dati().consigli;
    var righe = lista.filter(function (t) { return c[t]; }).map(function (t) {
      return "<li><b>" + esc(dati().tipi[t]) + ":</b> " + esc(c[t]) + "</li>";
    });
    return righe.length ? '<ul class="consigli piccolo">' + righe.join("") + "</ul>" : "";
  }

  /* ---------- Riquadro "stasera" ---------- */
  function disegnaStasera() {
    var box = document.getElementById("stasera");
    var oggi = oggiZero();
    var domani = piuGiorni(oggi, 1);
    var lista = raccolta(domani);
    var html = "<h2>" + esc(imp.comune) + " · stasera, " + esc(dataLunga(oggi)) + "</h2>";
    if (lista.length) {
      html += '<div class="grande">Porta fuori:</div>' + lista.map(chip).join("") +
        '<p class="piccolo">Raccolta di ' + esc(dataLunga(domani)) + ". Esporre dopo il tramonto o entro le 6:00.</p>" +
        consigli(lista);
    } else {
      var prossimo = null;
      for (var i = 2; i < 30 && !prossimo; i++) {
        if (raccolta(piuGiorni(oggi, i)).length) prossimo = piuGiorni(oggi, i);
      }
      html += '<div class="grande">Stasera niente da portare fuori 🙂</div>';
      if (prossimo) {
        html += '<p class="piccolo">Prossima raccolta ' + esc(dataLunga(prossimo)) + ":</p>" + raccolta(prossimo).map(chip).join("");
      } else {
        html += '<p class="piccolo">Non ci sono altre date nel calendario di ' + esc(imp.comune) +
          ". Serve il calendario del nuovo anno.</p>";
      }
    }
    var oggiLista = raccolta(oggi);
    if (oggiLista.length) {
      html += '<p class="piccolo" style="margin-top:12px">Oggi passano a ritirare: ' +
        oggiLista.map(function (t) { return ICONE[t] + " " + esc(dati().tipi[t]); }).join(", ") + "</p>";
    }
    box.innerHTML = html;
  }

  /* ---------- Calendario del mese ---------- */
  function disegnaMese() {
    document.getElementById("mese-titolo").textContent =
      meseVisto.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    var g = document.getElementById("griglia");
    g.innerHTML = "";
    GIORNI.forEach(function (n) { g.appendChild(el("div", "intest", n)); });
    var vuoti = (meseVisto.getDay() + 6) % 7;
    for (var i = 0; i < vuoti; i++) g.appendChild(el("div", "giorno vuoto"));

    var oggi = iso(oggiZero()), domani = iso(piuGiorni(oggiZero(), 1));
    var d = new Date(meseVisto);
    while (d.getMonth() === meseVisto.getMonth()) {
      var lista = raccolta(d);
      var cls = "giorno";
      if (iso(d) === oggi) cls += " oggi";
      if (iso(d) === domani) cls += " domani";
      if (d.getDay() === 0) cls += " festa";
      var cella = el("div", cls,
        '<span class="num">' + d.getDate() + "</span>" +
        '<span class="icone">' + lista.map(function (t) { return ICONE[t]; }).join("") + "</span>" +
        '<span class="segni">' + lista.map(function (t) { return '<i class="segno" style="background:var(--' + t + ')"></i>'; }).join("") + "</span>");
      cella.title = lista.map(function (t) { return dati().tipi[t]; }).join(", ");
      cella.addEventListener("click", mostraDettaglio.bind(null, new Date(d)));
      g.appendChild(cella);
      d = piuGiorni(d, 1);
    }

    var leg = document.getElementById("legenda");
    leg.innerHTML = Object.keys(dati().tipi).map(function (t) {
      return '<span><i style="background:var(--' + t + ')"></i>' + ICONE[t] + " " + esc(dati().tipi[t]) + "</span>";
    }).join("");
  }

  function mostraDettaglio(d) {
    var box = document.getElementById("dettaglio");
    var lista = raccolta(d);
    box.classList.remove("nascosto");
    box.innerHTML = "<h2 style='margin-top:0;text-transform:capitalize'>" + esc(dataLunga(d)) + "</h2>" +
      (lista.length
        ? "<p>Raccolta di:</p>" + lista.map(chip).join("") +
          '<p class="piccolo">Da portare fuori la sera di ' + esc(dataLunga(piuGiorni(d, -1))) + ".</p>" + consigli(lista)
        : "<p>Nessuna raccolta.</p>");
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------- Notifiche ---------- */
  function prossimiPromemoria() {
    var hm = imp.ora.split(":").map(Number);
    var adesso = new Date();
    return Object.keys(dati().raccolte).sort().map(function (giorno) {
      var p = giorno.split("-").map(Number);
      var quando = new Date(p[0], p[1] - 1, p[2] - 1, hm[0], hm[1]);
      var lista = dati().raccolte[giorno];
      return {
        id: p[0] * 10000 + p[1] * 100 + p[2],
        at: quando,
        titolo: "🗑️ Stasera porta fuori",
        testo: lista.map(function (t) { return ICONE[t] + " " + dati().tipi[t]; }).join(" + ")
      };
    }).filter(function (n) { return n.at > adesso; }).slice(0, MAX_NOTIFICHE);
  }

  function pluginNotifiche() {
    return window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() &&
      window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  }

  // Telefono: programma le notifiche nel sistema, arrivano anche ad app chiusa.
  async function programmaSulTelefono(LN) {
    var stato = document.getElementById("stato-notifiche");
    try {
      var perm = await LN.checkPermissions();
      if (perm.display !== "granted") perm = await LN.requestPermissions();
      var pendenti = await LN.getPending();
      if (pendenti.notifications.length) {
        await LN.cancel({ notifications: pendenti.notifications.map(function (n) { return { id: n.id }; }) });
      }
      if (!imp.attivo) { stato.textContent = "Notifiche spente."; return; }
      if (perm.display !== "granted") {
        stato.textContent = "Notifiche non permesse: attivale dalle impostazioni di Android per questa app.";
        return;
      }
      try { await LN.createChannel({ id: "rifiuti", name: "Promemoria raccolta", importance: 4, visibility: 1 }); } catch (e) {}
      var lista = prossimiPromemoria();
      if (lista.length) {
        await LN.schedule({
          notifications: lista.map(function (n) {
            return { id: n.id, title: n.titolo, body: n.testo, channelId: "rifiuti", schedule: { at: n.at, allowWhileIdle: true } };
          })
        });
      }
      stato.textContent = lista.length
        ? "Promemoria programmati: " + lista.length + ". Il prossimo: " + lista[0].at.toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + "."
        : "Nessuna data futura nel calendario: serve quello del nuovo anno.";
    } catch (e) {
      stato.textContent = "Errore nel programmare le notifiche: " + e.message;
    }
  }

  // PC: notifica del browser se la pagina e' aperta all'ora giusta.
  function controlloSulPC() {
    if (!imp.attivo || !("Notification" in window) || Notification.permission !== "granted") return;
    var hm = imp.ora.split(":").map(Number);
    var adesso = new Date();
    var chiave = "notificato-" + iso(adesso);
    if (adesso.getHours() * 60 + adesso.getMinutes() < hm[0] * 60 + hm[1]) return;
    if (localStorage.getItem(chiave)) return;
    var lista = raccolta(piuGiorni(oggiZero(), 1));
    if (!lista.length) return;
    localStorage.setItem(chiave, "1");
    new Notification("🗑️ Stasera porta fuori", {
      body: lista.map(function (t) { return ICONE[t] + " " + dati().tipi[t]; }).join(" + ")
    });
  }

  function aggiornaNotifiche() {
    var LN = pluginNotifiche();
    var stato = document.getElementById("stato-notifiche");
    if (LN) return programmaSulTelefono(LN);
    if (!("Notification" in window)) {
      stato.textContent = "Su questo computer le notifiche non sono disponibili: vale il riquadro in alto.";
    } else if (Notification.permission === "default" && imp.attivo) {
      Notification.requestPermission().then(aggiornaStatoPC);
    }
    aggiornaStatoPC();
  }
  function aggiornaStatoPC() {
    if (pluginNotifiche() || !("Notification" in window)) return;
    document.getElementById("stato-notifiche").textContent =
      Notification.permission === "granted"
        ? "Sul computer la notifica arriva se questa pagina e' aperta alle " + imp.ora + "."
        : "Il browser non ha il permesso di mostrare notifiche: resta il riquadro in alto.";
  }

  /* ---------- Impostazioni ---------- */
  function apriImpostazioni() {
    var sel = document.getElementById("sel-comune");
    sel.innerHTML = nomiComuni.map(function (n) {
      return "<option" + (n === imp.comune ? " selected" : "") + ">" + esc(n) + "</option>";
    }).join("");
    document.getElementById("sel-ora").value = imp.ora;
    document.getElementById("sel-attivo").checked = imp.attivo;
    document.getElementById("impostazioni").showModal();
  }
  document.getElementById("impostazioni").addEventListener("close", function () {
    if (this.returnValue !== "salva") return;
    imp.comune = document.getElementById("sel-comune").value;
    imp.ora = document.getElementById("sel-ora").value || "20:00";
    imp.attivo = document.getElementById("sel-attivo").checked;
    salvaImpostazioni();
    tutto();
    aggiornaNotifiche();
  });

  document.getElementById("btn-impostazioni").addEventListener("click", apriImpostazioni);
  document.getElementById("mese-prec").addEventListener("click", function () {
    meseVisto = new Date(meseVisto.getFullYear(), meseVisto.getMonth() - 1, 1); disegnaMese();
  });
  document.getElementById("mese-succ").addEventListener("click", function () {
    meseVisto = new Date(meseVisto.getFullYear(), meseVisto.getMonth() + 1, 1); disegnaMese();
  });

  function tutto() { disegnaStasera(); disegnaMese(); }

  var giornoMostrato = iso(new Date());
  setInterval(function () {
    if (iso(new Date()) !== giornoMostrato) { giornoMostrato = iso(new Date()); tutto(); }
    controlloSulPC();
  }, 60 * 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { tutto(); if (pluginNotifiche()) aggiornaNotifiche(); }
  });

  tutto();
  if (!localStorage.getItem("impostazioni")) apriImpostazioni();
  aggiornaNotifiche();
  controlloSulPC();
})();
