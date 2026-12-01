(function () {
  "use strict";

  const data = window.COURSE_DATA;
  if (!data) return;

  /* ========================================================================
     1. SYNC COHORT, SLOTS & PAYMENT LINKS FROM COURSE_DATA
     ======================================================================== */
  (function syncConfig() {
    const remaining = Math.max(0, Number(data.slotsRemaining) || 0);
    const total = Math.max(1, Number(data.slotsTotal) || 1);
    const pct = Math.min(100, Math.round((remaining / total) * 100));

    const slotsNum = document.getElementById("slotsNum");
    const slotsTotal = document.getElementById("slotsTotal");
    const stickySlots = document.getElementById("stickySlots");
    const paySlotsRemaining = document.getElementById("paySlotsRemaining");
    const slotsBar = document.getElementById("slotsBar");
    const slotsProgress = document.getElementById("slotsProgress");

    if (slotsNum) slotsNum.textContent = remaining;
    if (slotsTotal) slotsTotal.textContent = total;
    if (stickySlots) stickySlots.textContent = remaining;
    if (paySlotsRemaining) paySlotsRemaining.textContent = remaining;
    if (slotsBar) slotsBar.style.width = pct + "%";
    if (slotsProgress) {
      slotsProgress.setAttribute("aria-valuemax", String(total));
      slotsProgress.setAttribute("aria-valuenow", String(remaining));
    }

    const acctNumEl = document.getElementById("acctNum");
    if (acctNumEl) acctNumEl.textContent = data.accountNumber;

    const waBtn = document.getElementById("waConfirmBtn");
    if (waBtn && data.whatsappNumber) {
      const encoded = encodeURIComponent(data.whatsappMessage || "");
      waBtn.href = `https://wa.me/${data.whatsappNumber}?text=${encoded}`;
    }
  })();

  /* ========================================================================
     2. COUNTDOWN DIALS
     ======================================================================== */
  const deadlineMs = new Date(data.deadlineISO).getTime();
  const CIRC = 188.5;
  const maxDays = Math.max(1, Number(data.countdownDaysMax) || 3);

  function buildDots(id, count) {
    const container = document.getElementById(id);
    if (!container) return;
    container.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("div");
      dot.className = "tick-dot";
      dot.id = `${id}_${i}`;
      const rad = ((i / count) * 360 - 90) * (Math.PI / 180);
      dot.style.left = (50 + 45.83 * Math.cos(rad)).toFixed(2) + "%";
      dot.style.top = (50 + 45.83 * Math.sin(rad)).toFixed(2) + "%";
      container.appendChild(dot);
    }
  }

  buildDots("dotsDays", maxDays);
  buildDots("dotsHours", 24);
  buildDots("dotsMins", 60);
  buildDots("dotsSecs", 60);

  function updateDots(id, val, max) {
    const clamped = Math.max(0, Math.min(val, max));
    for (let i = 0; i < max; i++) {
      const dot = document.getElementById(`${id}_${i}`);
      if (dot) dot.className = "tick-dot" + (i < clamped ? " active" : "");
    }
  }

  function setDial(id, val, max) {
    const el = document.getElementById(id);
    if (!el) return;
    const ratio = max > 0 ? Math.max(0, Math.min(1, val / max)) : 0;
    el.style.strokeDashoffset = CIRC - CIRC * ratio;
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  let timerId = null;

  function tick() {
    const diff = deadlineMs - Date.now();
    if (diff <= 0) {
      ["numDays", "numHours", "numMins", "numSecs"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = "00";
      });
      setDial("progDays", 0, maxDays);
      setDial("progHours", 0, 24);
      setDial("progMins", 0, 60);
      setDial("progSecs", 0, 60);
      updateDots("dotsDays", 0, maxDays);
      updateDots("dotsHours", 0, 24);
      updateDots("dotsMins", 0, 60);
      updateDots("dotsSecs", 0, 60);

      const urgency = document.getElementById("clockUrgency");
      const urgencyText = document.getElementById("clockUrgencyText");
      const stickyTimer = document.getElementById("stickyTimerText");
      if (urgency) urgency.classList.add("closed");
      if (urgencyText) urgencyText.textContent = "Closed";
      if (stickyTimer) stickyTimer.textContent = "Enrollment closed";

      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      return;
    }

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    document.getElementById("numDays").textContent = pad(days);
    document.getElementById("numHours").textContent = pad(hours);
    document.getElementById("numMins").textContent = pad(mins);
    document.getElementById("numSecs").textContent = pad(secs);

    const stickyTimerText =
      days > 0
        ? `Closes in ${days} ${days === 1 ? "day" : "days"}`
        : hours > 0
          ? `Closes in ${hours} ${hours === 1 ? "hour" : "hours"}`
          : "Closing soon";
    const stickyTimer = document.getElementById("stickyTimerText");
    if (stickyTimer) stickyTimer.textContent = stickyTimerText;

    setDial("progDays", days, maxDays);
    setDial("progHours", hours, 24);
    setDial("progMins", mins, 60);
    setDial("progSecs", secs, 60);

    updateDots("dotsDays", days, maxDays);
    updateDots("dotsHours", hours, 24);
    updateDots("dotsMins", mins, 60);
    updateDots("dotsSecs", secs, 60);
  }

  tick();
  if (deadlineMs > Date.now()) {
    timerId = setInterval(tick, 1000);
  }

  /* ========================================================================
     3. MOBILE STICKY CTA VISIBILITY
     ======================================================================== */
  const stickyCta = document.getElementById("stickyCta");
  const heroEl = document.getElementById("heroSection");
  const payEl = document.getElementById("paySection");

  function updateSticky() {
    if (!stickyCta || !heroEl || !payEl) return;
    const heroPassed = heroEl.getBoundingClientRect().bottom < 0;
    const payVisible = payEl.getBoundingClientRect().top < window.innerHeight * 0.78;
    stickyCta.classList.toggle("visible", heroPassed && !payVisible);
  }

  window.addEventListener("scroll", updateSticky, { passive: true });
  window.addEventListener("resize", updateSticky, { passive: true });
  updateSticky();

  /* ========================================================================
     4. COPY ACCOUNT NUMBER WITH FALLBACK & TOAST
     ======================================================================== */
  let copyTimeout = null;

  function showToast(message) {
    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toastText");
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add("show");
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  async function copyAcct() {
    const acct = data.accountNumber;
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(acct);
        copied = true;
      } catch (_) {
        copied = fallbackCopy(acct);
      }
    } else {
      copied = fallbackCopy(acct);
    }

    const btn = document.getElementById("copyBtn");
    const label = document.getElementById("copyLabel");
    const acctBox = document.getElementById("acctBox");
    const toast = document.getElementById("toast");

    clearTimeout(copyTimeout);

    if (copied) {
      btn.classList.add("copied");
      label.textContent = "Copied!";
      acctBox.classList.add("flash");
      showToast("Account number copied");
    } else {
      showToast("Hold the account number to copy");
    }

    copyTimeout = setTimeout(() => {
      btn.classList.remove("copied");
      label.textContent = "Copy";
      acctBox.classList.remove("flash");
      if (toast) toast.classList.remove("show");
    }, 2800);
  }

  const copyBtn = document.getElementById("copyBtn");
  if (copyBtn) copyBtn.addEventListener("click", copyAcct);

  /* ========================================================================
     5. SCROLL REVEAL (RESPECTS REDUCED MOTION)
     ======================================================================== */
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".sr");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("vis"));
  } else {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("vis");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealEls.forEach((el) => obs.observe(el));
  }
})();
