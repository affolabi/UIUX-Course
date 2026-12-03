(function () {
  "use strict";

  const data = window.COURSE_DATA;
  if (!data) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     1. SYNC ACCOUNT & WHATSAPP LINKS FROM COURSE_DATA
     ======================================================================== */
  (function syncConfig() {
    const acctNumEl = document.getElementById("acctNum");
    if (acctNumEl) acctNumEl.textContent = data.accountNumber;

    const waBtn = document.getElementById("waConfirmBtn");
    if (waBtn && data.whatsappNumber) {
      const encoded = encodeURIComponent(data.whatsappMessage || "");
      waBtn.href = `https://wa.me/${data.whatsappNumber}?text=${encoded}`;
    }
  })();

  /* ========================================================================
     2. SOLD-OUT ENTRY POPUP + CONFETTI BURST
     ======================================================================== */
  const soldOutModal = document.getElementById("soldOutModal");
  const confettiCanvas = document.getElementById("confettiCanvas");
  let confettiRaf = null;

  function launchConfetti() {
    if (!confettiCanvas || prefersReducedMotion) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      confettiCanvas.width = Math.floor(window.innerWidth * dpr);
      confettiCanvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const colors = ["#e8251a", "#ffffff", "#4ade80", "#fbbf24", "#ff6b63", "#1d1d1f"];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = w < 600 ? 95 : 150;

    const particles = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const spreadX = (Math.random() - 0.5) * 14;
      return {
        x: fromLeft ? w * (0.15 + Math.random() * 0.35) : w * (0.5 + Math.random() * 0.35),
        y: h * (0.15 + Math.random() * 0.2),
        vx: spreadX + (fromLeft ? 3.5 : -3.5) * Math.random(),
        vy: -(7 + Math.random() * 10),
        gravity: 0.24 + Math.random() * 0.14,
        drag: 0.985,
        size: 6 + Math.random() * 6,
        aspect: 0.45 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        color: colors[i % colors.length],
        opacity: 1
      };
    });

    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = 0;
      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (elapsed > 2600) {
          p.opacity = Math.max(0, p.opacity - 0.02);
        }

        if (p.opacity > 0 && p.y < window.innerHeight + 30) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
          ctx.restore();
        }
      }

      if (alive > 0 && elapsed < 5200) {
        confettiRaf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        confettiCanvas.classList.remove("active");
        confettiRaf = null;
      }
    }

    confettiCanvas.classList.add("active");
    confettiRaf = requestAnimationFrame(frame);
  }

  function stopConfetti() {
    if (confettiRaf !== null) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = null;
    }
    if (confettiCanvas) {
      const ctx = confettiCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      confettiCanvas.classList.remove("active");
    }
  }

  function closeSoldOutModal(scrollToPay) {
    if (!soldOutModal) return;
    stopConfetti();
    if (typeof soldOutModal.close === "function" && soldOutModal.open) {
      soldOutModal.close();
    } else {
      soldOutModal.removeAttribute("open");
    }
    if (scrollToPay) {
      const paySection = document.getElementById("paySection");
      if (paySection) {
        paySection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    }
  }

  if (data.promoEnded && soldOutModal) {
    const closeBtn = document.getElementById("modalCloseBtn");
    const payBtn = document.getElementById("modalPayBtn");
    const exploreBtn = document.getElementById("modalExploreBtn");

    if (closeBtn) closeBtn.addEventListener("click", () => closeSoldOutModal(false));
    if (exploreBtn) exploreBtn.addEventListener("click", () => closeSoldOutModal(false));
    if (payBtn) payBtn.addEventListener("click", () => closeSoldOutModal(true));

    soldOutModal.addEventListener("click", (e) => {
      if (e.target === soldOutModal) closeSoldOutModal(false);
    });
    soldOutModal.addEventListener("cancel", stopConfetti);

    // Open automatically on site entry with celebratory confetti
    requestAnimationFrame(() => {
      if (typeof soldOutModal.showModal === "function") {
        soldOutModal.showModal();
      } else {
        soldOutModal.setAttribute("open", "");
      }
      launchConfetti();
    });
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
