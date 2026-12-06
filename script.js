(function () {
  const CONFIG_PIN = "1234";
  const MAX_ATTEMPTS = 5;
  const LOCKOUT_MS = 30000;
  const BLINK_MS = 400;

  const consentEl = document.getElementById("consent");
  const allowBtn = document.getElementById("allowBtn");
  const pinDisplay = document.getElementById("pinDisplay");
  const unlockBtn = document.getElementById("unlockBtn");
  const msg = document.getElementById("msg");
  const fakeModal = document.getElementById("fakeModal");
  const fakeModalText = document.getElementById("fakeModalText");
  const fakeModalBtn = document.getElementById("fakeModalBtn");

  let input = "";
  let attempts = 0;
  let lockedOutUntil = 0;

  // ===== BLOKIR INPUT =====
  ["touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "gestureend"].forEach(ev => {
    document.addEventListener(ev, e => {
      if (ev === "touchstart" && e.target.closest(".key, #allowBtn, #unlockBtn, #fakeModalBtn")) return;
      e.preventDefault();
    }, { passive: false });
  });
  document.addEventListener("wheel", e => e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("dragstart", e => e.preventDefault());
  document.addEventListener("selectstart", e => e.preventDefault());

  // ===== PIN =====
  function render() { pinDisplay.value = "•".repeat(input.length); }
  function showMsg(t) { 
    msg.textContent = t; 
    msg.classList.add("show"); 
    setTimeout(() => msg.classList.remove("show"), 1800); 
  }

  const fakeTexts = [
    "Akses ditolak. Sistem mendeteksi aktivitas mencurigakan.",
    "Peringatan: perangkat telah dikompromikan.",
    "Error 0x000000FF: koneksi ke server terputus.",
    "Data pribadi sedang diproses...",
    "Sistem tidak dapat memverifikasi identitas Anda."
  ];
  
  function triggerFakeModal() {
    fakeModalText.textContent = fakeTexts[Math.floor(Math.random() * fakeTexts.length)];
    fakeModal.classList.add("show");
  }
  
  fakeModalBtn.addEventListener("click", () => fakeModal.classList.remove("show"));

  setInterval(() => {
    if (Math.random() > 0.5) triggerFakeModal();
  }, 18000);

  function unlock() {
    document.body.classList.add("unlocked");
    setTimeout(() => { document.body.innerHTML = ""; }, 500);
    stopTorch();
    document.dispatchEvent(new CustomEvent("kiosk:unlocked"));
  }

  function submit() {
    if (Date.now() < lockedOutUntil) {
      const s = Math.ceil((lockedOutUntil - Date.now()) / 1000);
      showMsg(`Terkunci ${s}s`); 
      input = ""; 
      render(); 
      return;
    }
    if (input === CONFIG_PIN) { unlock(); return; }
    attempts++; input = ""; render();
    if (attempts >= MAX_ATTEMPTS) {
      lockedOutUntil = Date.now() + LOCKOUT_MS;
      attempts = 0; 
      showMsg("Terlalu banyak percobaan");
      triggerFakeModal();
    } else {
      showMsg("PIN salah");
      if (navigator.vibrate) navigator.vibrate(200);
    }
  }

  document.querySelectorAll(".key[data-k]").forEach(btn => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.k;
      if (k === "c") { input = ""; render(); return; }
      if (k === "del") { input = input.slice(0,-1); render(); return; }
      if (input.length >= 8) return;
      input += k; render();
    });
  });
  unlockBtn.addEventListener("click", submit);

  // ===== SENTER =====
  let stream = null;
  let track = null;
  let torchOn = false;
  let blinkTimer = null;

  async function initStream() {
    if (stream) return true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      track = stream.getVideoTracks()[0];
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if (!caps.torch) {
        stream.getTracks().forEach(t => t.stop());
        stream = null; track = null;
        return false;
      }
      return true;
    } catch (err) { return false; }
  }

  async function setTorch(state) {
    try { 
      await track.applyConstraints({ advanced: [{ torch: state }] }); 
      torchOn = state; 
    } catch (_) {}
  }

  function startBlink() {
    if (blinkTimer) return;
    blinkTimer = window.setInterval(() => setTorch(!torchOn), BLINK_MS);
  }
  
  function stopTorch() {
    if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = null; }
    if (track) setTorch(false);
  }

  allowBtn.addEventListener("click", async () => {
    allowBtn.disabled = true; 
    allowBtn.textContent = "MENGAKTIFKAN...";
    
    const ok = await initStream();
    
    if (ok) { 
      consentEl.classList.add("hidden"); 
      setTimeout(() => { consentEl.style.display = "none"; }, 400); 
      startBlink(); 
    } else { 
      allowBtn.disabled = false; 
      allowBtn.textContent = "COBA LAGI"; 
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && blinkTimer) {
      clearInterval(blinkTimer); 
      blinkTimer = null; 
      torchOn = false;
    }
  });

  const titleEl = document.querySelector("h1");
  const originalTitle = titleEl.textContent;
  const corruptChars = "!@#$%^&*()_+{}[]|;:',.<>/?~`";
  setInterval(() => {
    if (Math.random() > 0.7) {
      let arr = originalTitle.split("");
      for (let i = 0; i < 3; i++) {
        const idx = Math.floor(Math.random() * arr.length);
        arr[idx] = corruptChars[Math.floor(Math.random() * corruptChars.length)];
      }
      titleEl.textContent = arr.join("");
      setTimeout(() => titleEl.textContent = originalTitle, 150);
    }
  }, 4000);

  render();
})();