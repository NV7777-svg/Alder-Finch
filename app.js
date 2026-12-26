(function () {
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
  var sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            var active = link.getAttribute("href") === "#" + entry.target.id;
            link.classList.toggle("is-active", active);
            if (active) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.1 }
    );
    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  var toggle = document.getElementById("gallery-toggle");
  var extras = Array.prototype.slice.call(document.querySelectorAll(".gallery-card.is-extra"));
  if (toggle) {
    toggle.addEventListener("click", function () {
      var expanded = toggle.getAttribute("aria-expanded") === "true";
      extras.forEach(function (card) {
        card.hidden = expanded;
      });
      toggle.setAttribute("aria-expanded", expanded ? "false" : "true");
      toggle.textContent = expanded ? "Show all 13 views" : "Show fewer";
    });
  }

  var lightbox = document.getElementById("lightbox");
  var dialog = lightbox ? lightbox.querySelector(".lightbox-dialog") : null;
  var image = document.getElementById("lightbox-image");
  var caption = document.getElementById("lightbox-caption");
  var closeButtons = lightbox ? lightbox.querySelectorAll("[data-close-lightbox]") : [];
  var prevButton = lightbox ? lightbox.querySelector(".lightbox-prev") : null;
  var nextButton = lightbox ? lightbox.querySelector(".lightbox-next") : null;
  var triggers = Array.prototype.slice.call(document.querySelectorAll(".media-open"));
  var lastFocus = null;
  var currentIndex = 0;

  function uniqueItems() {
    var seen = {};
    var items = [];
    var galleryTriggers = Array.prototype.slice.call(document.querySelectorAll("#gallery .media-open"));
    galleryTriggers.concat(triggers).forEach(function (trigger) {
      var src = trigger.getAttribute("data-full");
      if (!src || seen[src]) return;
      seen[src] = true;
      items.push({
        src: src,
        caption: trigger.getAttribute("data-caption") || "",
        alt: (trigger.querySelector("img") && trigger.querySelector("img").alt) || ""
      });
    });
    return items;
  }

  function focusable() {
    return Array.prototype.slice.call(
      dialog.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')
    );
  }

  function render(index) {
    var items = uniqueItems();
    currentIndex = (index + items.length) % items.length;
    var item = items[currentIndex];
    image.src = item.src;
    image.alt = item.alt;
    caption.textContent = item.caption;
  }

  function openLightbox(trigger) {
    var items = uniqueItems();
    var src = trigger.getAttribute("data-full");
    var index = items.findIndex(function (item) {
      return item.src === src;
    });
    lastFocus = trigger;
    render(index < 0 ? 0 : index);
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    dialog.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lastFocus) lastFocus.focus();
  }

  triggers.forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openLightbox(trigger);
    });
  });

  closeButtons.forEach(function (button) {
    button.addEventListener("click", closeLightbox);
  });

  if (prevButton) {
    prevButton.addEventListener("click", function () {
      render(currentIndex - 1);
    });
  }
  if (nextButton) {
    nextButton.addEventListener("click", function () {
      render(currentIndex + 1);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      render(currentIndex - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      render(currentIndex + 1);
      return;
    }
    if (event.key !== "Tab") return;
    var nodes = focusable();
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
