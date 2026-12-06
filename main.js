(function () {
  "use strict";

  var WHATSAPP = "923066021544";

  // Opening hours in Pakistan time. 0 = Sunday ... 6 = Saturday. Minutes from midnight.
  // 540 = 9:00 am, 1260 = 9:00 pm, 1440 = 12:00 am (midnight)
  var HOURS = {
    0: [540, 1260],
    1: [540, 1260],
    2: [540, 1260],
    3: [540, 1260],
    4: [540, 1260],
    5: [540, 1440],
    6: [540, 1260]
  };
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function pakistanNow() {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(map.weekday);
    return { day: day, minutes: parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10) };
  }

  function fmt(mins) {
    if (mins === 1440 || mins === 0) return "12 am";
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h === 12 && m === 0) return "12 noon";
    var suffix = h >= 12 ? "pm" : "am";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + suffix;
  }

  function nextOpening(day, minutes) {
    for (var i = 0; i < 8; i++) {
      var d = (day + i) % 7, h = HOURS[d];
      if (!h) continue;
      if (i === 0 && minutes >= h[0]) continue;
      var when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[d];
      return "Opens " + when + " at " + fmt(h[0]);
    }
    return "";
  }

  function updateStatus() {
    var now = pakistanNow();
    var el = document.querySelector("[data-status]");
    var text = document.querySelector("[data-status-text]");
    if (!el || !text || now.day < 0) return;
    var h = HOURS[now.day];
    var open = h && now.minutes >= h[0] && now.minutes < h[1];
    el.classList.toggle("is-open", !!open);
    el.classList.toggle("is-closed", !open);
    text.textContent = open ? "Open now · closes " + fmt(h[1]) : "Closed · " + nextOpening(now.day, now.minutes);

    var rows = document.querySelectorAll(".hours tr[data-day]");
    rows.forEach(function (r) { r.classList.toggle("is-today", Number(r.getAttribute("data-day")) === now.day); });
  }

  updateStatus();
  setInterval(updateStatus, 60000);

  // Sticky nav shadow
  var nav = document.querySelector("[data-nav]");
  function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var toggle = document.querySelector("[data-toggle]");
  var menu = document.querySelector("[data-menu]");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      menu.classList.toggle("is-open", !open);
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
      }
    });
  }

  // Scroll reveal
  var items = document.querySelectorAll(".reveal-on-scroll");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + "ms";
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }

  // Booking form -> WhatsApp
  var form = document.querySelector("[data-book]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var day = String(data.get("day") || "");
      var ok = true;

      [["name", name], ["day", day]].forEach(function (pair) {
        var field = form.querySelector("[name='" + pair[0] + "']").closest(".field");
        var bad = !pair[1];
        field.classList.toggle("has-error", bad);
        if (bad && ok) { form.querySelector("[name='" + pair[0] + "']").focus(); ok = false; }
      });
      if (!ok) return;

      var age = String(data.get("age") || "").trim();
      var time = String(data.get("time") || "");
      var msg = String(data.get("message") || "").trim();

      var lines = [
        "Assalam o Alaikum, I would like to book an appointment with Dr. Sajid Rafiq.",
        "",
        "Patient: " + name + (age ? " (age " + age + ")" : ""),
        "Preferred day: " + day,
        "Preferred time: " + time
      ];
      if (msg) lines.push("Problem: " + msg);

      window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
    });

    form.addEventListener("input", function (e) {
      var field = e.target.closest(".field");
      if (field && e.target.value) field.classList.remove("has-error");
    });
  }

  var y = document.querySelector("[data-year]");
  if (y) y.textContent = String(new Date().getFullYear());
})();