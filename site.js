// Shared by every page. Hovering a footnote marker (data-note="<id>") highlights its note.
document.querySelectorAll('[data-note]').forEach(function (mark) {
  var note = document.getElementById(mark.dataset.note);
  if (!note) return;
  mark.addEventListener('mouseenter', function () { note.classList.add('footnote-accent'); });
  mark.addEventListener('mouseleave', function () { note.classList.remove('footnote-accent'); });
});

// Project pages: click (or Enter on) an image, recording or diagram to see it larger in an overlay.
// Click anywhere, press Escape or the × to close.
(function () {
  if (!document.querySelector('.project-page')) return;
  var targets = document.querySelectorAll('.project-page .gallery img, .project-page .gallery svg.flow, .project-page .decision img, .project-page .decision video, .project-page .decision svg.flow');
  var overlay = null, lastFocus = null, byKeyboard = false;
  function close() {
    if (!overlay) return;
    overlay.remove(); overlay = null;
    document.body.style.overflow = '';
    if (lastFocus && byKeyboard) lastFocus.focus(); // mouse users get no outline left behind
  }
  function open(el, keyboard) {
    lastFocus = el; byKeyboard = !!keyboard;
    overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    var copy = el.cloneNode(true);
    copy.classList.remove('zoomable');
    copy.removeAttribute('tabindex'); copy.removeAttribute('role');
    // a cropped thumbnail can name its full image with data-full; the overlay shows that instead
    if (el.dataset.full) { copy.src = el.dataset.full; copy.removeAttribute('width'); copy.removeAttribute('height'); copy.removeAttribute('data-full'); }
    if (copy.tagName === 'VIDEO') { copy.muted = true; copy.loop = true; copy.playsInline = true; copy.autoplay = true; }
    var btn = document.createElement('button');
    btn.className = 'lightbox-close'; btn.setAttribute('aria-label', 'Close'); btn.textContent = '×';
    overlay.appendChild(copy); overlay.appendChild(btn);
    overlay.addEventListener('click', close);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    if (copy.tagName === 'VIDEO') copy.play();
    if (byKeyboard) btn.focus();
  }
  function bind(el) {
    el.classList.add('zoomable');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Enlarge' + (el.getAttribute('alt') ? ': ' + el.getAttribute('alt') : ''));
    el.addEventListener('click', function () { open(el, false); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el, true); } });
  }
  targets.forEach(bind);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // Recordings: some browsers won't autoplay (in-app browsers like LinkedIn's, iPhone Low Power Mode) and show a play button
  // instead. Then the recording is swapped for its animated image (data-anim), which plays anywhere. Recordings also pause
  // while off screen, so phones aren't decoding video while scrolling.
  var vids = document.querySelectorAll('.project-page video[autoplay]');
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      var v = en.target;
      if (!v.isConnected) return io.unobserve(v);
      if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') toImage(v); }); }
      else v.pause();
    });
  }, { rootMargin: '200px 0px' }) : null;
  function toImage(v) {
    if (!v.dataset.anim || !v.isConnected) return;
    if (io) io.unobserve(v);
    var img = document.createElement('img');
    img.src = v.dataset.anim;
    img.alt = v.dataset.alt || '';
    ['width', 'height', 'class'].forEach(function (a) { if (v.hasAttribute(a)) img.setAttribute(a, v.getAttribute(a)); });
    img.classList.remove('zoomable');
    v.replaceWith(img);
    if (v.classList.contains('zoomable')) bind(img);
  }
  vids.forEach(function (v) {
    var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') toImage(v); });
    if (io) io.observe(v);
  });
})();
