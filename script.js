(function () {
  const CONFIG_PIN = "1234"; 
  const BLINK_MS = 400;

  const pinDisplay = document.getElementById("pinDisplay");
  const unlockBtn = document.getElementById("unlockBtn");
  const msg = document.getElementById("msg");
  const bgm = document.getElementById("bgm");

  let input = "";

  // Blokir sentuhan
  ["touchstart", "touchmove", "touchend"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      const target = e.target;
      if (ev === "touchstart" && target.closest(".key, #unlockBtn")) return;
      e.preventDefault();
    }, { passive: false });
  });

  function render() { 
    if (pinDisplay) pinDisplay.value = "•".repeat(input.length); 
  }
  
  function showMsg(t) { 
    if (!msg) return;
    msg.textContent = t; 
    msg.classList.add("show"); 
    setTimeout(function() { msg.classList.remove("show"); }, 2000); 
  }

  // Logika Keypad
  document.querySelectorAll(".key[data-k]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const k = btn.getAttribute("data-k");
      if (k === "c") { input = ""; render(); return; }
      if (k === "del") { input = input.slice(0, -1); render(); return; }
      if (input.length >= 6) return;
      input += k; render();
    });
  });

  function unlock() {
    document.body.innerHTML = "<h1 style='color:white; text-align:center; font-size:2rem;'>UNLOCKED</h1>";
    stopTorch();
    if (bgm && typeof bgm.pause === "function") bgm.pause();
  }

  if (unlockBtn) {
    unlockBtn.addEventListener("click", function () {
      if (input === CONFIG_PIN) { 
        unlock(); 
      } else {
        input = ""; render();
        showMsg("PIN SALAH");
        if (navigator.vibrate) navigator.vibrate(200);
      }
    });
  }

  // ================= SENTER & IZIN KAMERA =================
  let stream = null;
  let track = null;
  let torchOn = false;
  let blinkTimer = null;

  async function initStream() {
    if (stream) return true;
    try {
      // Memicu popup izin Chrome
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      track = stream.getVideoTracks()[0];
      
      // Cek apakah HP mendukung senter
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if (!caps.torch) {
        stream.getTracks().forEach(function (/** @type {MediaStreamTrack} */ t) { 
          t.stop(); 
        });
        stream = null; track = null;
        return false;
      }
      return true;
    } catch (err) { 
      return false; 
    }
  }

  async function setTorch(/** @type {boolean} */ state) {
    if (!track) return;
    try { 
      // Memaksa state menjadi boolean agar aman
      const isOn = Boolean(state);
      await track.applyConstraints({ advanced: [{ torch: isOn }] }); 
      torchOn = isOn; 
    } catch (err) {}
  }

  function startBlink() {
    if (blinkTimer) return;
    blinkTimer = window.setInterval(function () { 
      setTorch(!torchOn); 
    }, BLINK_MS);
  }
  
  function stopTorch() {
    if (blinkTimer) { 
      clearInterval(blinkTimer); 
      blinkTimer = null; 
    }
    if (track) setTorch(false);
  }

  // SAAT HALAMAN DIBUKA, LANGSUNG MINTA IZIN KAMERA
  window.addEventListener('load', async function () {
    const ok = await initStream();
    if (ok) {
      startBlink(); 
      // Putar suara (mungkin diblokir jika belum ada interaksi user)
      if (bgm && typeof bgm.play === "function") {
        bgm.play().catch(function () {});
      }
    }
  });

  // Fallback: Putar suara saat layar pertama kali disentuh
  document.body.addEventListener('touchstart', function () {
    if (bgm && typeof bgm.play === "function" && bgm.paused) {
      bgm.play().catch(function () {});
    }
  }, { once: true });

  // Matikan senter jika pindah tab, nyalakan lagi jika kembali
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && blinkTimer) {
      clearInterval(blinkTimer); 
      blinkTimer = null; 
      torchOn = false;
      if (bgm && typeof bgm.pause === "function") bgm.pause();
    } else if (!document.hidden && track) {
      startBlink(); 
      if (bgm && typeof bgm.play === "function") bgm.play().catch(function () {});
    }
  });

  render();
})();