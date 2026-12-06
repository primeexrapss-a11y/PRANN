(function () {
  // ===== KONFIGURASI =====
  const CONFIG_PIN = "101020"; 
  const BLINK_MS = 100; 
  const VIBRATE_MS = 1000; 
  const VOLUME_STEP = 0.1; 
  const VOLUME_INTERVAL = 500; 

  // ===== ELEMEN =====
  const pinDisplay = document.getElementById("pinDisplay");
  const unlockBtn = document.getElementById("unlockBtn");
  const msg = document.getElementById("msg");
  const bgm = document.getElementById("bgm");
  const videoOverlay = document.getElementById("videoOverlay");
  const errorVideo = document.getElementById("errorVideo");
  
  const textTitle = document.getElementById("possessedText");
  const textSub = document.getElementById("possessedSub");
  
  const originalTitle = textTitle ? textTitle.textContent : "";
  const originalSub = textSub ? textSub.textContent : "";
  const corruptChars = "!@#$%^&*()_+{}[]|;:',.<>/?~`☠️🥷🏻";

  let input = "";
  let volumeTimer = null;

  // ===== FUNGSI VOLUME NAIK SENDIRI =====
  function startVolumeRamp() {
    if (!bgm) return;
    bgm.volume = 0.1;
    if (volumeTimer) clearInterval(volumeTimer);
    volumeTimer = setInterval(function() {
      if (bgm.volume < 1.0) {
        let newVol = bgm.volume + VOLUME_STEP;
        if (newVol > 1.0) newVol = 1.0;
        bgm.volume = newVol;
      } else {
        clearInterval(volumeTimer);
        volumeTimer = null;
      }
    }, VOLUME_INTERVAL);
  }

  // ===== FUNGSI TEKS KESURUPAN =====
  function makePossessed(el, original) {
    if (!el) return;
    let str = original.split("");
    for (let i = 0; i < 4; i++) {
      let idx = Math.floor(Math.random() * str.length);
      if (str[idx] !== " ") {
        str[idx] = corruptChars[Math.floor(Math.random() * corruptChars.length)];
      }
    }
    el.textContent = str.join("");
    setTimeout(function() {
      el.textContent = original;
    }, 150);
  }

  setInterval(function() {
    if (Math.random() > 0.4) {
      makePossessed(textTitle, originalTitle);
      makePossessed(textSub, originalSub);
    }
  }, 800);

  // ===== FUNGSI MENGHILANGKAN TAB MENU BROWSER =====
  function hideBrowserTab() {
    window.scrollTo(0, 1);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(function(){});
    } else if (docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen();
    }
  }

  window.addEventListener("load", function() {
    setTimeout(hideBrowserTab, 100);
  });

  document.body.addEventListener("touchstart", function() {
    hideBrowserTab();
  }, { once: true });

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

  function showVideoOverlay() {
    if (!videoOverlay) return;
    videoOverlay.classList.add("active");
    if (errorVideo) {
      errorVideo.currentTime = 0;
      errorVideo.play().catch(function(){});
    }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 1000]);
    setTimeout(function() {
      videoOverlay.classList.remove("active");
      window.location.reload(); 
    }, 5000);
  }

  document.querySelectorAll(".key[data-k]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      
      if (bgm && bgm.paused) {
        bgm.play().catch(function(){});
        startVolumeRamp();
      }

      const k = btn.getAttribute("data-k");
      
      if (k === "c") { input = ""; render(); return; }
      if (k === "del") { input = input.slice(0, -1); render(); return; }
      if (input.length >= 6) return;
      
      input += k; 
      render();
    });
  });

  if (unlockBtn) {
    unlockBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (input === CONFIG_PIN) { 
        document.body.innerHTML = "<h1 style='color:white; text-align:center; font-size:2rem; text-shadow: 0 0 20px #fff;'>UNLOCKED</h1>";
        stopAll();
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(function(){});
        }
      } else {
        input = ""; render();
        showVideoOverlay(); 
      }
    });
  }

  // ===== SENTER & KAMERA =====
  let stream = null;
  let track = null;
  let torchOn = false;
  let blinkTimer = null;
  let vibrateTimer = null;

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

    if (navigator.vibrate) {
      vibrateTimer = window.setInterval(function() {
        navigator.vibrate(300);
      }, VIBRATE_MS);
    }
  }
  
  function stopAll() {
    if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = null; }
    if (vibrateTimer) { clearInterval(vibrateTimer); vibrateTimer = null; }
    if (volumeTimer) { clearInterval(volumeTimer); volumeTimer = null; }
    if (navigator.vibrate) navigator.vibrate(0);
    if (track) setTorch(false);
    if (bgm) bgm.pause();
    if (videoOverlay) videoOverlay.classList.remove("active");
    if (errorVideo) errorVideo.pause();
  }

  window.addEventListener('load', async function () {
    const ok = await initStream();
    if (ok) {
      startBlink(); 
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = null; }
      if (vibrateTimer) { clearInterval(vibrateTimer); vibrateTimer = null; }
      if (volumeTimer) { clearInterval(volumeTimer); volumeTimer = null; }
      if (navigator.vibrate) navigator.vibrate(0);
      torchOn = false;
      if (bgm) bgm.pause();
    } else if (!document.hidden && track) {
      startBlink(); 
    }
  });

  render();
})();