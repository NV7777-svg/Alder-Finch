(function () {
  "use strict";

  var CHAPTERS = [
    { id: 1, start: 0.0, end: 0.16, jump: 0.04, hint: "Scroll to enter the meeting" },
    { id: 2, start: 0.16, end: 0.32, jump: 0.24, hint: "Next: margin and stock" },
    { id: 3, start: 0.32, end: 0.48, jump: 0.4, hint: "Next: retention and capacity" },
    { id: 4, start: 0.48, end: 0.64, jump: 0.56, hint: "Next: walkthrough and gallery" },
    { id: 5, start: 0.64, end: 0.82, jump: 0.73, hint: "Next: open the report" },
    { id: 6, start: 0.82, end: 1.01, jump: 0.93, hint: "End of the buying meeting" }
  ];

  var RENDERS = [
    { src: "screenshots/01-cover.png", label: "01 Cover", alt: "Cover page for the winter buying meeting." },
    { src: "screenshots/02-overview.png", label: "02 Overview", alt: "Overview page with monthly net revenue and November change." },
    { src: "screenshots/03-growth.png", label: "03 Growth", alt: "Growth page explaining November versus October net revenue." },
    { src: "screenshots/04-margins.png", label: "04 Range", alt: "Range page comparing Kitchen and Home accents under assumed margins." },
    { src: "screenshots/05-products.png", label: "05 Products", alt: "Products catalogue with search, category filters and ranked cards." },
    { src: "screenshots/06-accounts.png", label: "06 Accounts", alt: "Accounts page showing top-ten account exposure." },
    { src: "screenshots/07-segments.png", label: "07 RFM", alt: "RFM segments as of 1 December." },
    { src: "screenshots/08-retention.png", label: "08 Cohorts", alt: "Cohort retention heatmap from January to November." },
    { src: "screenshots/09-markets.png", label: "09 Markets", alt: "Markets page with net sales, gross sales and credit value." },
    { src: "screenshots/10-planning.png", label: "10 Plan", alt: "Planning page showing 73 more orders needed to reach the target." },
    { src: "screenshots/11-actions.png", label: "11 Actions", alt: "Actions page with three proposed tests for the next 30 days." },
    { src: "screenshots/12-product-detail.png", label: "12 Product detail", alt: "Product detail for Regency Cakestand 3 Tier." },
    { src: "screenshots/13-market-detail.png", label: "13 Market detail", alt: "Market detail for the United Kingdom." }
  ];

  var CAMERA = [
    { t: 0.0, z: 0, x: 0, y: 0, ry: 0 },
    { t: 0.06, z: 30, x: 0, y: 0, ry: 0 },
    { t: 0.09, z: 70, x: 18, y: 0, ry: 0 },
    { t: 0.15, z: 640, x: 70, y: 0, ry: 0 },
    { t: 0.2, z: 780, x: 20, y: 8, ry: 2.4 },
    { t: 0.32, z: 1040, x: 16, y: 0, ry: -2.2 },
    { t: 0.48, z: 1320, x: 12, y: 6, ry: 2.0 },
    { t: 0.64, z: 1580, x: 0, y: 0, ry: 0 },
    { t: 0.78, z: 1760, x: 0, y: 0, ry: 0 },
    { t: 0.9, z: 1480, x: 0, y: 12, ry: 0 },
    { t: 1.0, z: 1320, x: 0, y: 18, ry: 0 }
  ];

  var runway = document.getElementById("runway");
  var world = document.getElementById("world");
  var chapterCount = document.getElementById("chapter-count");
  var nextHint = document.getElementById("next-hint");
  var video = document.getElementById("walkthrough");
  var lightbox = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightbox-image");
  var lightboxLabel = document.getElementById("lightbox-label");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".chapter"));
  var planes = {
    cover: document.querySelector('[data-plane="cover"]'),
    overview: document.querySelector('[data-plane="overview"]'),
    growth: document.querySelector('[data-plane="growth"]'),
    margins: document.querySelector('[data-plane="margins"]'),
    product: document.querySelector('[data-plane="product"]'),
    accounts: document.querySelector('[data-plane="accounts"]'),
    actions: document.querySelector('[data-plane="actions"]')
  };
  var dots = Array.prototype.slice.call(document.querySelectorAll(".rail-dot"));

  var target = 0;
  var smooth = 0;
  var rafId = 0;
  var lastTick = 0;
  var lightboxIndex = 0;
  var lastFocus = null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    var x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function scrollProgress() {
    var max = runway.offsetHeight - window.innerHeight;
    if (max <= 0) return 0;
    return clamp(window.scrollY / max, 0, 1);
  }

  function chapterAt(progress) {
    for (var i = 0; i < CHAPTERS.length; i += 1) {
      if (progress >= CHAPTERS[i].start && progress < CHAPTERS[i].end) {
        return CHAPTERS[i];
      }
    }
    return CHAPTERS[CHAPTERS.length - 1];
  }

  function chapterOpacity(progress, start, end) {
    var span = end - start;
    var u = (progress - start) / span;
    if (u <= 0 || u >= 1) return 0;
    if (u < 0.18) return u / 0.18;
    if (u > 0.82) return (1 - u) / 0.18;
    return 1;
  }

  function fadeWindow(progress, enter, holdStart, holdEnd, exit) {
    if (progress <= enter || progress >= exit) return 0;
    if (progress < holdStart) return (progress - enter) / (holdStart - enter || 1);
    if (progress > holdEnd) return (exit - progress) / (exit - holdEnd || 1);
    return 1;
  }

  function sampleCamera(progress) {
    var i = 0;
    while (i < CAMERA.length - 2 && progress > CAMERA[i + 1].t) i += 1;
    var a = CAMERA[i];
    var b = CAMERA[i + 1];
    var local = (progress - a.t) / (b.t - a.t || 1);
    var t = smoothstep(local);
    return {
      z: lerp(a.z, b.z, t),
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      ry: lerp(a.ry, b.ry, t)
    };
  }

  function setPlane(el, opts) {
    if (!el) return;
    el.style.opacity = String(opts.opacity);
    el.style.transform =
      "translate3d(-50%, -50%, " + opts.z + "px) rotateY(" + opts.ry + "deg) scale(" + opts.scale + ")";
    el.style.pointerEvents = "none";
  }

  function planeState(progress, start, end, farZ, nearZ, rot) {
    var local = (progress - start) / (end - start);
    var visible = fadeWindow(progress, start, start + 0.035, end - 0.035, end);
    var depth = smoothstep(clamp(local, 0, 1));
    var tilt = window.innerWidth <= 860 ? 0 : rot;
    return {
      opacity: visible,
      z: lerp(farZ, nearZ, depth),
      ry: lerp(tilt, tilt * -0.35, depth),
      scale: lerp(0.86, 1.0, depth)
    };
  }

  function applyScene(progress) {
    var cam = sampleCamera(progress);
    var mobileCam = window.innerWidth <= 860;
    if (mobileCam) {
      cam.x = 0;
      cam.y = 0;
      cam.ry = 0;
    }
    world.style.transform =
      "translate3d(" + cam.x + "px, " + cam.y + "px, " + cam.z + "px) rotateY(" + cam.ry + "deg)";

    var mobile = mobileCam;
    planes.cover.style.left = progress > 0.82 && !mobile ? "70%" : "";
    planes.cover.style.width = progress > 0.82 && !mobile ? "min(28vw, 420px)" : "";
    var coverZoom = smoothstep(clamp((progress - 0.09) / 0.055, 0, 1));
    var coverFade = progress <= 0.125 ? 1 : 1 - clamp((progress - 0.125) / 0.03, 0, 1);
    var coverScaleMax = mobile ? 1.06 : 1.1;
    if (progress < 0.16) {
      setPlane(planes.cover, {
        opacity: coverFade,
        z: lerp(-420, 80, coverZoom),
        ry: lerp(-3, 0, coverZoom),
        scale: lerp(0.92, coverScaleMax, coverZoom)
      });
    } else if (progress > 0.86) {
      if (mobile) {
        setPlane(planes.cover, { opacity: 0, z: -980, ry: 0, scale: 0.7 });
      } else {
        var pull = smoothstep(clamp((progress - 0.86) / 0.08, 0, 1));
        setPlane(planes.cover, {
          opacity: 0.42 + pull * 0.4,
          z: lerp(-1080, -1240, pull),
          ry: lerp(0, -4, pull),
          scale: lerp(0.92, 0.84, pull)
        });
      }
    } else {
      setPlane(planes.cover, { opacity: 0, z: -420, ry: 0, scale: 0.92 });
    }

    setPlane(planes.overview, planeState(progress, 0.16, 0.315, -980, -640, 6));
    setPlane(planes.growth, planeState(progress, 0.175, 0.315, -1180, -780, -8));
    setPlane(planes.margins, planeState(progress, 0.325, 0.475, -1280, -880, 6));
    setPlane(planes.product, planeState(progress, 0.34, 0.475, -1480, -1000, -8));
    setPlane(planes.accounts, planeState(progress, 0.485, 0.635, -1560, -1060, 5));
    setPlane(planes.actions, planeState(progress, 0.5, 0.635, -1760, -1200, -7));

    var active = chapterAt(progress);
    chapters.forEach(function (chapter) {
      var id = Number(chapter.getAttribute("data-chapter"));
      var spec = CHAPTERS[id - 1];
      var opacity = chapterOpacity(progress, spec.start, spec.end);
      if (id === 1) opacity = progress < 0.055 ? 1 : 1 - clamp((progress - 0.055) / 0.035, 0, 1);
      if (id === 2) opacity = fadeWindow(progress, 0.158, 0.19, 0.29, 0.32);
      if (id === 3) opacity = fadeWindow(progress, 0.33, 0.36, 0.45, 0.48);
      if (id === 4) opacity = fadeWindow(progress, 0.49, 0.52, 0.61, 0.64);
      if (id === 6 && progress > 0.96) opacity = 1;
      chapter.style.opacity = String(opacity);
      var interactive = opacity > 0.35 && (id === 5 || id === 6);
      chapter.style.pointerEvents = interactive ? "auto" : "none";
    });

    chapterCount.textContent = pad(active.id) + " / 06";
    nextHint.textContent = active.hint;
    dots.forEach(function (dot) {
      var on = Number(dot.getAttribute("data-jump")) === active.id;
      dot.classList.toggle("is-active", on);
      if (on) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function tick(now) {
    var dt = lastTick ? Math.min(64, now - lastTick) : 16.666;
    lastTick = now;
    target = scrollProgress();
    var alpha = 1 - Math.pow(1 - 0.08, dt / 16.666);
    smooth = lerp(smooth, target, alpha);
    if (Math.abs(target - smooth) < 0.0004) smooth = target;
    applyScene(smooth);
    rafId = window.requestAnimationFrame(tick);
  }

  function jumpTo(chapterId) {
    var spec = CHAPTERS[chapterId - 1];
    if (!spec) return;
    if (reduceMotion.matches) {
      var node = document.getElementById("chapter-" + chapterId);
      if (node) node.scrollIntoView({ behavior: "auto", block: "start" });
      return;
    }
    var max = runway.offsetHeight - window.innerHeight;
    var top = spec.jump * max;
    window.scrollTo({ top: top, behavior: "smooth" });
  }

  function openLightbox(index) {
    lightboxIndex = (index + RENDERS.length) % RENDERS.length;
    var item = RENDERS[lightboxIndex];
    lightboxImage.src = item.src;
    lightboxImage.alt = item.alt;
    lightboxLabel.textContent = item.label;
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    document.getElementById("lightbox-close").focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    lightboxImage.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }

  function bindUi() {
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        jumpTo(Number(dot.getAttribute("data-jump")));
      });
    });

    document.querySelectorAll("[data-seek]").forEach(function (button) {
      button.addEventListener("click", function () {
        var time = Number(button.getAttribute("data-seek"));
        if (!video) return;
        var seekAndPlay = function () {
          video.currentTime = time;
          var play = video.play();
          if (play && typeof play.catch === "function") play.catch(function () {});
        };
        if (video.readyState >= 1) seekAndPlay();
        else video.addEventListener("loadedmetadata", seekAndPlay, { once: true });
      });
    });

    document.querySelectorAll(".film-thumb").forEach(function (thumb) {
      thumb.addEventListener("click", function () {
        lastFocus = thumb;
        openLightbox(Number(thumb.getAttribute("data-index")));
      });
    });

    document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev").addEventListener("click", function () {
      openLightbox(lightboxIndex - 1);
    });
    document.getElementById("lightbox-next").addEventListener("click", function () {
      openLightbox(lightboxIndex + 1);
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", function (event) {
      if (lightbox.hidden) return;
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") openLightbox(lightboxIndex - 1);
      if (event.key === "ArrowRight") openLightbox(lightboxIndex + 1);
    });
  }

  function updateReducedHud() {
    var best = CHAPTERS[0];
    var bestDist = Infinity;
    chapters.forEach(function (chapter) {
      var id = Number(chapter.getAttribute("data-chapter"));
      var rect = chapter.getBoundingClientRect();
      var dist = Math.abs(rect.top - 96);
      if (dist < bestDist) {
        bestDist = dist;
        best = CHAPTERS[id - 1];
      }
    });
    chapterCount.textContent = pad(best.id) + " / 06";
    nextHint.textContent = best.hint;
    dots.forEach(function (dot) {
      var on = Number(dot.getAttribute("data-jump")) === best.id;
      dot.classList.toggle("is-active", on);
      if (on) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function startMotion() {
    if (rafId) window.cancelAnimationFrame(rafId);
    if (reduceMotion.matches) {
      chapters.forEach(function (chapter) {
        chapter.style.opacity = "1";
        chapter.style.pointerEvents = "auto";
      });
      updateReducedHud();
      return;
    }
    target = scrollProgress();
    smooth = target;
    lastTick = 0;
    applyScene(smooth);
    rafId = window.requestAnimationFrame(tick);
  }

  bindUi();
  startMotion();
  window.addEventListener("scroll", function () {
    if (reduceMotion.matches) updateReducedHud();
  }, { passive: true });
  window.addEventListener("resize", function () {
    if (reduceMotion.matches) updateReducedHud();
    else applyScene(smooth);
  });
  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", startMotion);
  }
})();
