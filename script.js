(function () {
  // ===== KONFIGURASI =====
  const CONFIG_PIN = "101020"; // GANTI PIN KAMU DI SINI
  const BLINK_MS = 400;

  // ===== ELEMEN =====
  const pinDisplay = document.getElementById("pinDisplay");
  const unlockBtn = document.getElementById("unlockBtn");
  const msg = document.getElementById("msg");
  const bgm = document.getElementById("bgm");

  let input = "";

  // ===== LOGIKA PIN =====
  function render() { 
    if (pinDisplay) pinDisplay.value = "•".repeat(input.length); 
  }
  
  function showMsg(t) { 
    if (!msg) return;
    msg.textContent = t; 
    msg.classList.add("show"); 
    setTimeout(function() { msg.classList.remove("show"); }, 2000); 
  }

  // Deteksi klik tombol keypad
  document.querySelectorAll(".key[data-k]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      const k = btn.getAttribute("data-k");
      
      if (k === "c") { input = ""; render(); return; }
      if (k === "del") { input = input.slice(0, -1); render(); return; }
      if (input.length >= 6) return;
      
      input += k; 
      render();
    });
  });

  // Deteksi klik tombol UNLOCK
  if (unlockBtn) {
    unlockBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (input === CONFIG_PIN) { 
        document.body.innerHTML = "<h1 style='color:white; text-align:center; font-size:2rem;'>UNLOCKED</h1>";
        stopTorch();
        if (bgm) bgm.pause();
      } else {
        input = ""; render();
        showMsg("PIN SALAH");
        if (navigator.vibrate) navigator.vibrate(200);
      }
    });
  }

  // ===== SENTER & KAMERA =====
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
        stream.getTracks().forEach(function (t) { t.stop(); });
        stream = null; track = null;
        return false;
      }
      return true;
    } catch (err) { 
      console.log("Kamera gagal diakses:", err);
      return false; 
    }
  }

  async function setTorch(state) {
    if (!track) return;
    try { 
      const isOn = Boolean(state);
      await track.applyConstraints({ advanced: [{ torch: isOn }] }); 
      torchOn = isOn; 
    } catch (err) { }
  }

  function startBlink() {
    if (blinkTimer) return;
    blinkTimer = window.setInterval(function () { 
      setTorch(!torchOn); 
    }, BLINK_MS);
  }
  
  function stopTorch() {
    if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = null; }
    if (track) setTorch(false);
  }

  // ===== AUTO-START KAMERA =====
  window.addEventListener('load', async function () {
    const ok = await initStream();
    if (ok) {
      startBlink(); 
    }
  });

  // ===== AUTO-PLAY SUARA =====
  document.body.addEventListener('touchstart', function () {
    if (bgm && bgm.paused) {
      bgm.play().catch(function () {});
    }
  }, { once: true });
  
  document.body.addEventListener('click', function () {
    if (bgm && bgm.paused) {
      bgm.play().catch(function () {});
    }
  }, { once: true });

  // ===== MATIKAN JIKA PINDAH TAB =====
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && blinkTimer) {
      clearInterval(blinkTimer); 
      blinkTimer = null; 
      torchOn = false;
      if (bgm) bgm.pause();
    } else if (!document.hidden && track) {
      startBlink(); 
      if (bgm) bgm.play().catch(function () {});
    }
  });

  render();
})();