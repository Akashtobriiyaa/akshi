/* ============================================================
   A Romantic Three-Page Interactive Video Experience
   Persistent Audio + Seamless Multi-Page Swap + Star/Dot Matrix Video
   ============================================================ */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SONG_TIME_KEY = "sipoo_song_time";

  /* ----------------------------------------------------------
     On Browser Refresh: Restart Song & Return to Starting Page
     ---------------------------------------------------------- */
  const navEntry =
    typeof performance !== "undefined" && performance.getEntriesByType
      ? performance.getEntriesByType("navigation")[0]
      : null;
  const isReload =
    (navEntry && navEntry.type === "reload") ||
    (typeof performance !== "undefined" && performance.navigation && performance.navigation.type === 1);

  if (isReload) {
    try {
      sessionStorage.removeItem(SONG_TIME_KEY);
    } catch (e) { }
    const path = window.location.pathname || "";
    const onSubPage = /page2\.html|page3\.html/i.test(path);
    if (onSubPage) {
      window.location.replace("index.html");
      return;
    }
  }

  /* ----------------------------------------------------------
     Global Persistent Audio Controller (lives across all 3 pages)
     ---------------------------------------------------------- */
  let audioUnlocked = false;
  let songUserMuted = false;
  let bgAudio = document.getElementById("ambient-audio");
  if (!bgAudio) {
    bgAudio = document.createElement("audio");
    bgAudio.id = "ambient-audio";
    bgAudio.src = "assets/audio/birthday.mp3";
    bgAudio.loop = true;
    bgAudio.preload = "auto";
    document.body.appendChild(bgAudio);
  }
  bgAudio.volume = 0.42;
  bgAudio.currentTime = 0;

  function saveSongState() {
    try {
      sessionStorage.setItem(SONG_TIME_KEY, String(bgAudio.currentTime || 0));
    } catch (e) { }
  }

  bgAudio.addEventListener("timeupdate", () => {
    if (!bgAudio.paused) saveSongState();
  });
  window.addEventListener("pagehide", saveSongState);
  window.addEventListener("beforeunload", saveSongState);

  function getActiveVideo() {
    return document.getElementById("feature-video");
  }

  function updateAmbientButtons() {
    const playing = !bgAudio.paused;
    document.querySelectorAll("#ambient-toggle").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(playing));
      const label = btn.querySelector("[data-label]");
      if (label) label.textContent = playing ? "Music On" : "Music Off";
    });
  }

  bgAudio.addEventListener("play", updateAmbientButtons);
  bgAudio.addEventListener("pause", updateAmbientButtons);

  let isTabHidden = false;
  let resumeSongOnReturn = false;
  let resumeVideoOnReturn = false;
  let activeVideoHasAudio = false;

  function playSong() {
    if (songUserMuted || isTabHidden || document.hidden) return Promise.resolve(false);
    const vid = getActiveVideo();
    if (vid && !vid.paused && !vid.muted && activeVideoHasAudio) return Promise.resolve(false);
    bgAudio.muted = false;
    return bgAudio
      .play()
      .then(() => {
        audioUnlocked = true;
        updateAmbientButtons();
        return true;
      })
      .catch(() => {
        updateAmbientButtons();
        return false;
      });
  }

  function pauseSong() {
    if (!bgAudio.paused) {
      saveSongState();
      bgAudio.pause();
    }
    updateAmbientButtons();
  }

  /* ----------------------------------------------------------
     Pause Both Song & Video When Leaving Tab/Site, Resume on Return
     ---------------------------------------------------------- */
  function handleLeaveSite() {
    if (isTabHidden) return;
    isTabHidden = true;
    resumeVideoOnReturn = false;
    resumeSongOnReturn = false;
    const vid = getActiveVideo();
    if (vid && !vid.paused) {
      resumeVideoOnReturn = true;
      vid.pause();
    }
    if (!bgAudio.paused) {
      resumeSongOnReturn = true;
      pauseSong();
    }
  }

  function handleReturnToSite() {
    if (!isTabHidden && !document.hidden) return;
    isTabHidden = false;
    if (resumeVideoOnReturn) {
      resumeVideoOnReturn = false;
      const vid = getActiveVideo();
      if (vid && vid.paused) {
        vid.play().catch(() => { });
      }
    }
    if (resumeSongOnReturn) {
      resumeSongOnReturn = false;
      playSong();
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      handleLeaveSite();
    } else {
      handleReturnToSite();
    }
  });
  window.addEventListener("pagehide", handleLeaveSite);
  window.addEventListener("pageshow", handleReturnToSite);

  /* ----------------------------------------------------------
     Security Lock Screen (password: 19102026)
     Unlocks the whole site & starts music/sound on the same tap
     ---------------------------------------------------------- */
  const SITE_PASSCODE = "19102026";
  let isSiteUnlocked = false;
  let gateEl = null;

  function showLockGate(onUnlock) {
    if (gateEl) {
      gateEl.classList.add("is-open");
      return;
    }
    gateEl = document.createElement("div");
    gateEl.className = "entry-gate is-open";
    gateEl.setAttribute("role", "dialog");
    gateEl.setAttribute("aria-modal", "true");
    gateEl.setAttribute("aria-label", "Private access passcode");
    gateEl.innerHTML = `
      <div class="entry-gate-inner lock-box">
        <div class="lock-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2"></rect>
            <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
          </svg>
        </div>
        <p class="eyebrow">Private Access🧿</p>
        <p class="entry-gate-title">Only for my love <em>Sippo❤️🧿</em></p>
        <form class="lock-form" id="lock-form" novalidate autocomplete="off">
          <div class="lock-input-wrap">
            <input
              type="password"
              id="lock-input"
              class="lock-input"
              inputmode="numeric"
              maxlength="16"
              placeholder="Enter passcode"
              aria-label="Enter passcode"
              autocomplete="off"
            />
            <button type="button" class="lock-eye" id="lock-eye" aria-label="Show passcode">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
          </div>
          <p class="lock-error" id="lock-error" aria-live="polite"></p>
          <button type="submit" class="btn-cinema lock-submit">Unlock baby😁😚❤️🫂🧿</button>
        </form>
      </div>
    `;
    document.body.appendChild(gateEl);

    const form = gateEl.querySelector("#lock-form");
    const input = gateEl.querySelector("#lock-input");
    const errorEl = gateEl.querySelector("#lock-error");
    const eyeBtn = gateEl.querySelector("#lock-eye");
    const box = gateEl.querySelector(".lock-box");

    window.setTimeout(() => {
      if (input) input.focus({ preventScroll: true });
    }, 120);

    if (eyeBtn && input) {
      eyeBtn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        eyeBtn.setAttribute("aria-label", show ? "Hide passcode" : "Show passcode");
        input.focus({ preventScroll: true });
      });
    }

    if (input && errorEl) {
      input.addEventListener("input", () => {
        if (errorEl.textContent) errorEl.textContent = "";
      });
    }

    if (form && input) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const entered = input.value.trim();
        if (entered === SITE_PASSCODE) {
          isSiteUnlocked = true;
          audioUnlocked = true;
          if (errorEl) errorEl.textContent = "";
          input.blur();
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
          gateEl.classList.remove("is-open");
          if (typeof onUnlock === "function") onUnlock();
        } else {
          if (errorEl) errorEl.textContent = "Tumhe hamri relationship me aane ki date yaad nahi😭, I hate you sippo🥺😭.";
          if (box) {
            box.classList.remove("is-shaking");
            void box.offsetWidth;
            box.classList.add("is-shaking");
          }
          input.select();
        }
      });
    }
  }

  function showEntryGate(onEnter) {
    showLockGate(onEnter);
  }

  function hideEntryGate() {
    if (gateEl && isSiteUnlocked) gateEl.classList.remove("is-open");
  }

  /* ----------------------------------------------------------
     Subtle Starfield & Champagne Dust Canvas (persistent)
     ---------------------------------------------------------- */
  const skyCanvas = document.getElementById("sky-canvas");
  let triggerBloom = null;

  if (skyCanvas && skyCanvas.getContext) {
    const ctx = skyCanvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    const particles = [];
    const embers = [];
    const PARTICLE_COUNT = window.innerWidth < 640 ? 38 : 68;

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      skyCanvas.width = Math.floor(width * dpr);
      skyCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createParticle() {
      const warm = Math.random() > 0.35;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.45 + 0.35,
        vy: -(Math.random() * 0.14 + 0.04),
        vx: (Math.random() - 0.5) * 0.08,
        alpha: Math.random() * 0.45 + 0.12,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.012 + 0.005,
        color: warm ? "230, 200, 160" : "212, 163, 168",
      };
    }

    resizeCanvas();
    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(createParticle());
    window.addEventListener("resize", resizeCanvas);

    triggerBloom = function (originX, originY) {
      const count = prefersReducedMotion ? 16 : 46;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1.6 + 0.35;
        embers.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          r: Math.random() * 2 + 0.8,
          life: 1,
          decay: Math.random() * 0.009 + 0.006,
          color: Math.random() > 0.4 ? "230, 200, 160" : "212, 163, 168",
        });
      }
    };

    function renderSky() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.y += p.vy;
          p.x += p.vx;
          p.phase += p.speed;
        }
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx;
        e.y += e.vy;
        e.vy -= 0.004;
        e.life -= e.decay;
        if (e.life <= 0) {
          embers.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${e.color}, ${(e.life * 0.78).toFixed(3)})`;
        ctx.fill();
      }
      requestAnimationFrame(renderSky);
    }
    renderSky();
  }

  /* ----------------------------------------------------------
     Page Lifecycle Initializer (runs on first load AND every swap)
     ---------------------------------------------------------- */
  let cleanupCurrentPage = null;

  function revealPage() {
    const curtain = document.querySelector(".page-curtain");
    if (curtain) {
      curtain.classList.remove("is-leaving");
      requestAnimationFrame(() => curtain.classList.add("is-revealed"));
    }
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
  }

  function bindAmbientToggle() {
    const btn = document.getElementById("ambient-toggle");
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      audioUnlocked = true;
      hideEntryGate();
      if (bgAudio.paused) {
        songUserMuted = false;
        saveSongState();
        const vid = getActiveVideo();
        if (vid && !vid.paused) vid.pause();
        playSong();
      } else {
        songUserMuted = true;
        saveSongState();
        pauseSong();
      }
    });
    updateAmbientButtons();
  }

  function initVideoPage(video) {
    const frame = document.getElementById("video-frame");
    const matrixCanvas = document.getElementById("matrix-canvas");
    const loadingOverlay = document.getElementById("video-loading");
    const fallbackOverlay = document.getElementById("video-fallback");
    const fallbackText = document.getElementById("fallback-message");
    const fallbackBtn = document.getElementById("fallback-action");
    const playBtn = document.getElementById("btn-play");
    const muteBtn = document.getElementById("btn-mute");
    const assembleBtn = document.getElementById("btn-assemble");
    const fullBtn = document.getElementById("btn-fullscreen");
    const progressTrack = document.getElementById("progress-track");
    const progressFill = document.getElementById("progress-fill");
    const timeReadout = document.getElementById("time-readout");
    const captionEl = document.getElementById("cinema-caption");
    const chapterTabs = Array.from(document.querySelectorAll(".reel-tab"));
    const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));

    const reels = [
      {
        src: "assets/videos/video09.mp4?v=2",
        caption: "Just look at my world😭🫂❤️🧿 meri nanhi si jaan😭❤️🧿",
        hasAudio: false,
      },
      {
        src: "assets/videos/video07.mp4?v=2",
        caption: "My whole world🥺😚🫂❤️🧿",
        hasAudio: false,
      },
    ];

    let activeIndex = 0;
    let activeReelHasAudio = Boolean(reels[0].hasAudio);
    activeVideoHasAudio = activeReelHasAudio;
    let renderMode = "ascii";
    let canvasTainted = false;
    let userMutedVideo = false;
    let rafId = 0;
    let disposed = false;
    let isSwitchingReel = false;
    let errorRetries = 0;
    let retryTimer = 0;
    const MAX_ERROR_RETRIES = 3;

    function clearRetryTimer() {
      if (retryTimer) {
        window.clearTimeout(retryTimer);
        retryTimer = 0;
      }
    }

    const mCtx = matrixCanvas ? matrixCanvas.getContext("2d", { alpha: false }) : null;
    const sampleCanvas = document.createElement("canvas");
    const sCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });

    let cols = 116;
    let rows = 206;
    let canvasW = 0;
    let canvasH = 0;
    let cellW = 0;
    let cellH = 0;
    let scatterOffsets = [];
    let assemblyStart = performance.now();
    let pendingAssembly = false;
    const ASSEMBLY_DURATION = 2100;

    function buildScatterOffsets() {
      const total = cols * rows;
      scatterOffsets = new Array(total);
      for (let i = 0; i < total; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.25 + Math.random() * 0.95;
        scatterOffsets[i] = {
          dx: Math.cos(angle) * radius * (canvasW || 380),
          dy: Math.sin(angle) * radius * (canvasH || 675),
          delay: Math.random() * 0.38,
        };
      }
    }

    function triggerAssembly() {
      buildScatterOffsets();
      pendingAssembly = true;
      assemblyStart = performance.now();
    }

    const playerControls = document.querySelector(".player-controls");

    function fitFrameToVideo() {
      if (!frame) return;
      if (document.fullscreenElement === frame) {
        frame.style.width = "";
        frame.style.height = "";
        if (playerControls) playerControls.style.width = "";
        return;
      }
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;

      const shellMaxW = Math.min(window.innerWidth - 32, 398);
      const isShortLandscape = window.innerHeight <= 600 && window.innerWidth > window.innerHeight;
      const maxH = Math.max(180, Math.floor(window.innerHeight * (isShortLandscape ? 0.56 : 0.62)));

      let fitW = shellMaxW;
      let fitH = fitW * (vh / vw);
      if (fitH > maxH) {
        fitH = maxH;
        fitW = fitH * (vw / vh);
      }

      fitW = Math.round(fitW);
      fitH = Math.round(fitH);
      frame.style.aspectRatio = `${vw} / ${vh}`;
      frame.style.width = `${fitW}px`;
      frame.style.height = `${fitH}px`;

      if (playerControls) {
        const ctrlW = Math.max(Math.min(shellMaxW, 280), fitW);
        playerControls.style.width = `${ctrlW}px`;
      }
    }

    function sizeMatrixCanvas() {
      if (!matrixCanvas || !frame) return;
      const rect = frame.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasW = Math.max(1, Math.floor(rect.width));
      canvasH = Math.max(1, Math.floor(rect.height));
      matrixCanvas.width = Math.floor(canvasW * dpr);
      matrixCanvas.height = Math.floor(canvasH * dpr);
      if (mCtx) mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // High-density matrix grid scaled to match the video's true aspect ratio
      cols = canvasW < 300 ? 84 : canvasW < 360 ? 104 : 118;
      rows = Math.max(48, Math.round((cols * canvasH) / canvasW));
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
      cellW = canvasW / cols;
      cellH = canvasH / rows;
      if (scatterOffsets.length !== cols * rows) buildScatterOffsets();
    }

    function syncFrameAndCanvas() {
      fitFrameToVideo();
      sizeMatrixCanvas();
    }

    syncFrameAndCanvas();
    window.addEventListener("resize", syncFrameAndCanvas);
    const onFsChange = () => window.setTimeout(syncFrameAndCanvas, 80);
    document.addEventListener("fullscreenchange", onFsChange);

    function easeOutExpo(t) {
      return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    }

    function setMode(mode) {
      renderMode = mode;
      modeTabs.forEach((tab) => {
        const active = tab.dataset.mode === mode;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      if (frame) frame.classList.toggle("is-original", mode === "original" || canvasTainted);
      if (mode !== "original" && !canvasTainted) triggerAssembly();
    }

    function renderMatrixFrame(now) {
      if (disposed) return;
      if (mCtx && !canvasTainted && renderMode !== "original" && !isSwitchingReel) {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          try {
            sCtx.fillStyle = "#000000";
            sCtx.fillRect(0, 0, cols, rows);

            const vRatio = video.videoWidth / video.videoHeight;
            const cRatio = cols / rows;
            let dw = cols, dh = rows, dx = 0, dy = 0;
            if (vRatio > cRatio) {
              dh = cols / vRatio;
              dy = (rows - dh) * 0.5;
            } else {
              dw = rows * vRatio;
              dx = (cols - dw) * 0.5;
            }

            sCtx.drawImage(video, dx, dy, dw, dh);
            const pixels = sCtx.getImageData(0, 0, cols, rows).data;

            if (pendingAssembly) {
              assemblyStart = now;
              pendingAssembly = false;
            }

            mCtx.fillStyle = "#040406";
            mCtx.fillRect(0, 0, canvasW, canvasH);

            const elapsed = Math.max(0, now - assemblyStart);
            const rawProgress = Math.min(1, elapsed / ASSEMBLY_DURATION);
            const assembling = rawProgress < 1;

            const isAscii = renderMode === "ascii";
            const ASCII_CHARS = " .'`^\",:;Il!i~+_-?][}{1)(|\\/*tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
            const maxDotRadius = Math.min(cellW, cellH) * 0.52;

            if (isAscii) {
              const fontSize = Math.max(4, Math.round(Math.min(cellW * 1.45, cellH * 1.15)));
              mCtx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
              mCtx.textAlign = "center";
              mCtx.textBaseline = "middle";
            }

            for (let r = 0; r < rows; r++) {
              const baseY = (r + 0.5) * cellH;
              for (let c = 0; c < cols; c++) {
                const idx = r * cols + c;
                const p = idx * 4;
                const lumRaw = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
                let lum = (lumRaw - 0.05) / 0.85;
                if (lum <= 0.03) continue;
                if (lum > 1) lum = 1;
                lum = Math.pow(lum, 0.88);

                let drawX = (c + 0.5) * cellW;
                let drawY = baseY;
                let alpha = Math.min(1, lum * 1.08);

                if (assembling) {
                  const s = scatterOffsets[idx];
                  const localT = Math.max(0, Math.min(1, (rawProgress - s.delay) / (1 - s.delay)));
                  const eased = easeOutExpo(localT);
                  const remain = 1 - eased;
                  drawX += s.dx * remain;
                  drawY += s.dy * remain;
                  alpha = Math.min(1, alpha * (0.45 + 0.55 * eased));
                }

                const shade = Math.round(195 + 60 * lum);
                const warmBlue = Math.round(188 + 56 * lum);
                mCtx.fillStyle = `rgba(${shade}, ${shade - 2}, ${warmBlue}, ${alpha.toFixed(3)})`;

                if (isAscii) {
                  const charIdx = Math.min(ASCII_CHARS.length - 1, Math.floor(lum * ASCII_CHARS.length));
                  mCtx.fillText(ASCII_CHARS[charIdx], drawX, drawY);
                } else {
                  const radius = Math.max(0.6, maxDotRadius * Math.sqrt(lum));
                  mCtx.beginPath();
                  mCtx.arc(drawX, drawY, radius, 0, Math.PI * 2);
                  mCtx.fill();
                }
              }
            }
          } catch (err) {
            canvasTainted = true;
            if (frame) frame.classList.add("is-original");
          }
        }
      }
      if (!isSwitchingReel) updateProgress();
      rafId = requestAnimationFrame(renderMatrixFrame);
    }
    rafId = requestAnimationFrame(renderMatrixFrame);

    function formatTime(s) {
      if (!Number.isFinite(s) || s < 0) return "0:00";
      return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
    }

    function setLoading(on) {
      if (loadingOverlay) loadingOverlay.classList.toggle("is-active", on);
    }

    function setFallback(show, msg, btnLabel) {
      if (!fallbackOverlay) return;
      if (msg && fallbackText) fallbackText.textContent = msg;
      if (btnLabel && fallbackBtn) fallbackBtn.textContent = btnLabel;
      fallbackOverlay.classList.toggle("is-active", show);
    }

    const iconPlay = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72L19 12 8 5.14z"/></svg>`;
    const iconPause = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7V5zm6 0h4v14h-4V5z"/></svg>`;
    const iconMuted = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
    const iconUnmuted = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

    function syncPlayUI() {
      if (!playBtn) return;
      playBtn.innerHTML = video.paused ? iconPlay : iconPause;
      playBtn.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
    }

    function syncSongWithVideo() {
      if (disposed || isTabHidden || document.hidden) return;
      if (!video.paused && !video.muted && activeReelHasAudio) {
        pauseSong();
      } else {
        playSong();
      }
    }

    function detectAudioTrack() {
      if (!reels[activeIndex] || !reels[activeIndex].hasAudio) return;
      let detected = null;
      if (video.audioTracks && typeof video.audioTracks.length === "number") {
        detected = video.audioTracks.length > 0;
      } else if (typeof video.mozHasAudio === "boolean") {
        detected = video.mozHasAudio;
      } else if (typeof video.webkitAudioDecodedByteCount === "number") {
        if (video.webkitAudioDecodedByteCount > 0) {
          detected = true;
        } else if (!video.paused && !video.muted && video.currentTime > 0.6) {
          detected = false;
        }
      }
      if (detected !== null && detected !== activeReelHasAudio) {
        activeReelHasAudio = detected;
        activeVideoHasAudio = detected;
        syncAudioUI();
        syncSongWithVideo();
      }
    }

    function syncAudioUI() {
      const noSound = !activeReelHasAudio;
      const muted = noSound || video.muted;
      if (muteBtn) {
        muteBtn.disabled = noSound;
        muteBtn.innerHTML = muted ? iconMuted : iconUnmuted;
        muteBtn.setAttribute(
          "aria-label",
          noSound ? "No audio in this video" : muted ? "Unmute video" : "Mute video"
        );
        muteBtn.title = noSound ? "No audio in this video — music continues" : "";
      }
    }

    function updateProgress() {
      if (!progressFill || !timeReadout) return;
      const dur = video.duration || 0;
      const cur = video.currentTime || 0;
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      progressFill.style.width = `${pct.toFixed(3)}%`;
      const nextText = `${formatTime(cur)} / ${formatTime(dur)}`;
      if (timeReadout.textContent !== nextText) {
        timeReadout.textContent = nextText;
      }
    }

    function startVideoWithSound() {
      if (video.error) video.load();
      video.muted = !activeReelHasAudio || userMutedVideo;
      video
        .play()
        .then(() => {
          audioUnlocked = true;
          hideEntryGate();
          setFallback(false);
          syncPlayUI();
          syncAudioUI();
          syncSongWithVideo();
        })
        .catch(() => {
          // If still blocked (direct cold open of page2.html), show the one-tap entry gate
          if (!audioUnlocked) {
            showEntryGate(() => {
              userMutedVideo = false;
              video.muted = !activeReelHasAudio;
              syncAudioUI();
              video.play().catch(() => { });
              syncSongWithVideo();
            });
          } else {
            video.muted = true;
            syncAudioUI();
            video.play().catch(() => { });
            syncSongWithVideo();
          }
        });
    }

    function loadReel(index) {
      clearRetryTimer();
      errorRetries = 0;
      isSwitchingReel = true;
      activeIndex = index;
      const reel = reels[index];
      activeReelHasAudio = Boolean(reel.hasAudio);
      activeVideoHasAudio = activeReelHasAudio;
      chapterTabs.forEach((tab, idx) => {
        tab.classList.toggle("is-active", idx === index);
        tab.setAttribute("aria-selected", String(idx === index));
      });
      if (captionEl) captionEl.textContent = reel.caption;
      if (frame) frame.classList.add("is-switching");
      setLoading(true);
      setFallback(false);
      syncAudioUI();
      if (mCtx) {
        mCtx.fillStyle = "#040406";
        mCtx.fillRect(0, 0, canvasW, canvasH);
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.src = reel.src;
      video.load();
      if (frame) frame.classList.remove("is-switching");
      triggerAssembly();
      startVideoWithSound();
    }

    video.addEventListener("waiting", () => setLoading(true));
    video.addEventListener("loadeddata", () => {
      isSwitchingReel = false;
      setLoading(false);
      syncFrameAndCanvas();
    });
    video.addEventListener("canplay", () => {
      isSwitchingReel = false;
      setLoading(false);
    });
    video.addEventListener("play", () => {
      syncPlayUI();
      syncSongWithVideo();
    });
    video.addEventListener("playing", () => {
      isSwitchingReel = false;
      clearRetryTimer();
      errorRetries = 0;
      setLoading(false);
      setFallback(false);
      syncPlayUI();
      detectAudioTrack();
      syncSongWithVideo();
    });
    video.addEventListener("pause", () => {
      if (disposed || isTabHidden || document.hidden) return;
      syncPlayUI();
      playSong();
    });
    video.addEventListener("ended", () => {
      if (disposed || isTabHidden || document.hidden) return;
      syncPlayUI();
      playSong();
    });
    video.addEventListener("timeupdate", () => {
      updateProgress();
      detectAudioTrack();
    });
    video.addEventListener("loadedmetadata", () => {
      clearRetryTimer();
      errorRetries = 0;
      updateProgress();
      syncFrameAndCanvas();
      detectAudioTrack();
    });
    video.addEventListener("error", () => {
      if (disposed) return;
      if (errorRetries < MAX_ERROR_RETRIES) {
        errorRetries += 1;
        setFallback(false);
        setLoading(true);
        clearRetryTimer();
        retryTimer = window.setTimeout(() => {
          if (disposed) return;
          retryTimer = 0;
          video.load();
          startVideoWithSound();
        }, errorRetries * 700);
        return;
      }
      setLoading(false);
      setFallback(true, "Unable to load this chapter right now", "Retry");
      playSong();
    });

    function togglePlay() {
      audioUnlocked = true;
      if (video.paused) {
        if (activeReelHasAudio && !userMutedVideo) video.muted = false;
        syncAudioUI();
        video.play().catch(() => { });
      } else {
        video.pause();
      }
    }

    if (playBtn) playBtn.addEventListener("click", togglePlay);
    if (matrixCanvas) matrixCanvas.addEventListener("click", togglePlay);
    video.addEventListener("click", togglePlay);

    if (assembleBtn) {
      assembleBtn.addEventListener("click", () => {
        if (renderMode === "original") setMode("ascii");
        triggerAssembly();
        if (video.paused) video.play().catch(() => { });
      });
    }

    function toggleMute() {
      if (!activeReelHasAudio) return;
      video.muted = !video.muted;
      userMutedVideo = video.muted;
      syncAudioUI();
      if (!video.muted && video.paused) video.play().catch(() => { });
      syncSongWithVideo();
    }

    if (muteBtn) muteBtn.addEventListener("click", toggleMute);

    if (fallbackBtn) {
      fallbackBtn.addEventListener("click", () => {
        clearRetryTimer();
        errorRetries = 0;
        if (video.error) video.load();
        triggerAssembly();
        userMutedVideo = false;
        video.muted = !activeReelHasAudio;
        syncAudioUI();
        video.play().catch(() => { });
        syncSongWithVideo();
      });
    }

    if (fullBtn) {
      fullBtn.addEventListener("click", () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => { });
        } else if (frame && frame.requestFullscreen) {
          frame.requestFullscreen().catch(() => { });
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    }

    if (progressTrack) {
      let dragging = false;
      function seekAt(clientX) {
        const rect = progressTrack.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = ratio * video.duration;
          updateProgress();
        }
      }
      progressTrack.addEventListener("pointerdown", (e) => {
        dragging = true;
        progressTrack.setPointerCapture(e.pointerId);
        seekAt(e.clientX);
      });
      progressTrack.addEventListener("pointermove", (e) => {
        if (dragging) seekAt(e.clientX);
      });
      progressTrack.addEventListener("pointerup", () => (dragging = false));
      progressTrack.addEventListener("pointercancel", () => (dragging = false));
    }

    chapterTabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => {
        if (idx === activeIndex) return;
        loadReel(idx);
      });
    });

    modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => setMode(tab.dataset.mode));
    });

    const onKeyDown = (e) => {
      if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      } else if (e.key === "r" || e.key === "R") {
        triggerAssembly();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    syncPlayUI();
    syncAudioUI();
    setLoading(true);
    setMode("ascii");
    startVideoWithSound();

    return () => {
      disposed = true;
      clearRetryTimer();
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncFrameAndCanvas);
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKeyDown);
      video.pause();
    };
  }

  function initFinalePage() {
    const revealPromiseBtn = document.getElementById("reveal-promise-btn");
    const finalPromise = document.getElementById("final-promise");
    if (revealPromiseBtn && finalPromise) {
      revealPromiseBtn.addEventListener("click", () => {
        const opening = !finalPromise.classList.contains("is-open");
        finalPromise.classList.toggle("is-open", opening);
        revealPromiseBtn.textContent = opening ? "Always Yours🥺❤️" : "Pakka Promise🥺❤️";
        if (opening && typeof triggerBloom === "function") {
          const rect = revealPromiseBtn.getBoundingClientRect();
          triggerBloom(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      });
    }
    return null;
  }

  function initCurrentPage(isSwap) {
    if (typeof cleanupCurrentPage === "function") {
      cleanupCurrentPage();
      cleanupCurrentPage = null;
    }

    revealPage();
    bindAmbientToggle();

    const vid = getActiveVideo();

    function startPageMedia() {
      if (vid) {
        cleanupCurrentPage = initVideoPage(vid);
      } else {
        cleanupCurrentPage = initFinalePage();
        bgAudio.currentTime = 0;
        playSong();
      }
    }

    if (!isSiteUnlocked) {
      if (vid) vid.pause();
      pauseSong();
      showLockGate(startPageMedia);
      return;
    }

    if (vid) {
      cleanupCurrentPage = initVideoPage(vid);
    } else {
      cleanupCurrentPage = initFinalePage();
      playSong();
    }
  }

  /* ----------------------------------------------------------
     Seamless Multi-Page Navigation (keeps audio unlocked across all 3 pages)
     ---------------------------------------------------------- */
  async function navigateTo(url, pushHistory) {
    const curtain = document.querySelector(".page-curtain");
    if (curtain && !prefersReducedMotion) {
      curtain.classList.remove("is-revealed");
      curtain.classList.add("is-leaving");
    }

    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) throw new Error("fetch failed");
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const nextHeader = doc.querySelector("header.site-nav");
      const nextMain = doc.querySelector("main.page-shell");
      if (!nextHeader || !nextMain) throw new Error("missing shell");

      await new Promise((r) => setTimeout(r, prefersReducedMotion ? 0 : 280));

      const curHeader = document.querySelector("header.site-nav");
      const curMain = document.querySelector("main.page-shell");
      if (curHeader) curHeader.replaceWith(nextHeader);
      if (curMain) curMain.replaceWith(nextMain);
      document.title = doc.title;

      if (pushHistory) {
        history.pushState({ url }, "", url);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
      initCurrentPage(true);
    } catch (e) {
      // Fallback for file:// or offline failure
      saveSongState();
      window.location.href = url;
    }
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-transition]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http")) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    audioUnlocked = true;
    hideEntryGate();
    navigateTo(href, true);
  });

  window.addEventListener("popstate", () => {
    navigateTo(window.location.href, false);
  });

  // Boot
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initCurrentPage(false));
  } else {
    initCurrentPage(false);
  }
})();
