/* ==========================================================================
   BESHOY ELNAGGAR — motion, WebGL and media wiring
   ========================================================================== */
(function () {
  'use strict';

  var d = document;
  var q = function (s, c) { return (c || d).querySelector(s); };
  var qa = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var MEDIA = window.SITE_MEDIA || { reel: {}, work: [] };

  /* ---------------------------------------------------------------- loader */
  var body = d.body;
  var loader = q('#loader');
  var loaderNum = q('#loaderNum');
  var loaderBar = q('#loaderBar');

  function finishLoad() {
    if (!loader || loader.classList.contains('is-done')) return;
    loader.classList.add('is-done');
    body.classList.remove('is-locked');
    body.classList.add('is-ready');
    var heroTitle = q('.hero__title');
    if (heroTitle) heroTitle.classList.add('is-in');
    setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 900);
  }

  if (loader) {
    body.classList.add('is-locked');
    var p = 0;
    var tick = function () {
      p += Math.max(1, (100 - p) * 0.09);
      if (p > 99) p = 100;
      if (loaderNum) loaderNum.textContent = (p < 10 ? '0' : '') + Math.round(p);
      if (loaderBar) loaderBar.style.width = p + '%';
      if (p < 100) requestAnimationFrame(tick);
      else setTimeout(finishLoad, 220);
    };
    setTimeout(tick, 120);
    setTimeout(finishLoad, 2600); /* hard stop, never trap the page */
  }

  /* ------------------------------------------------------- word staggering */
  qa('.line').forEach(function (line) {
    var words = qa('.word', line);
    words.forEach(function (w, i) { w.style.setProperty('--d', i); });
  });

  /* ------------------------------------------------------------- reveal IO */
  var revealTargets = qa('.reveal, .line, .reel__frame, [data-reveal-frame]');
  var seen = new WeakSet();

  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || seen.has(e.target)) return;
        seen.add(e.target);
        var el = e.target;
        if (el.hasAttribute('data-reveal-frame')) {
          var frame = q('.reel__frame', el);
          if (frame) frame.classList.add('is-in');
        } else {
          el.classList.add('is-in');
        }
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) {
      var frame = el.hasAttribute('data-reveal-frame') ? q('.reel__frame', el) : el;
      if (frame) frame.classList.add('is-in');
    });
  }

  /* ------------------------------------------------------------------ nav */
  var nav = q('#nav');
  var progressBar = q('#progressBar');
  function onScrollChrome() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('is-stuck', y > 40);
    var max = d.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScrollChrome, { passive: true });
  onScrollChrome();

  /* -------------------------------------------------------------- timecode */
  var tc = q('#timecode');
  if (tc && !reduced) {
    var start = performance.now();
    var pad = function (n, l) { return String(n).padStart(l, '0'); };
    setInterval(function () {
      var t = (performance.now() - start) / 1000;
      tc.textContent = pad(Math.floor(t / 3600), 2) + ':' + pad(Math.floor(t / 60) % 60, 2) + ':' + pad(Math.floor(t) % 60, 2) + ':' + pad(Math.floor((t % 1) * 24), 2);
    }, 1000 / 12);
  }

  /* ---------------------------------------------------------------- cursor */
  var cursor = q('#cursor');
  var cursorLabel = q('#cursorLabel');
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      cursor.classList.add('is-on');
    }, { passive: true });
    (function follow() {
      cx = lerp(cx, tx, 0.18); cy = lerp(cy, ty, 0.18);
      cursor.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      requestAnimationFrame(follow);
    })();
    qa('[data-cursor], a, button, .card').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        cursor.classList.add('is-big');
        if (cursorLabel) cursorLabel.textContent = el.getAttribute('data-cursor') || '';
      });
      el.addEventListener('mouseleave', function () {
        cursor.classList.remove('is-big');
        if (cursorLabel) cursorLabel.textContent = '';
      });
    });
  }

  /* ------------------------------------------------------------ WebGL hero */
  (function heroGL() {
    var canvas = q('#gl');
    if (!canvas) return;
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { canvas.style.display = 'none'; return; }

    var vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';
    var fs = [
      'precision mediump float;',
      'uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScroll;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);',
      ' return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y);}',
      'float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.02;a*=0.5;}return v;}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/uRes;',
      ' vec2 p=(gl_FragCoord.xy-0.5*uRes)/uRes.y;',
      ' float t=uTime*0.08;',
      ' vec3 col=mix(vec3(0.030,0.028,0.034),vec3(0.010,0.010,0.014),uv.y);',
      ' float haze=fbm(p*1.6+vec2(t*0.7,-t*0.45)+uMouse*0.3);',
      ' col+=vec3(0.24,0.145,0.060)*pow(haze,2.2)*0.95;',
      ' float haze2=fbm(p*1.15-vec2(t*0.45,t*0.55)+7.3);',
      ' col+=vec3(0.020,0.055,0.065)*pow(haze2,2.2);',
      ' for(int i=0;i<26;i++){',
      '  float fi=float(i);',
      '  float r1=hash(vec2(fi,1.3));float r2=hash(vec2(fi,7.7));float r3=hash(vec2(fi,13.1));',
      '  float sp=0.35+r3*0.9;',
      '  vec2 c=vec2((r1*2.0-1.0)*1.15+sin(uTime*0.13*sp+fi)*0.06,',
      '              (r2*2.0-1.0)*0.78+cos(uTime*0.11*sp+fi*1.7)*0.05);',
      '  c+=uMouse*0.045*(0.4+r3)+vec2(0.0,uScroll*0.16*(0.3+r3));',
      '  float rad=0.040+r3*0.115;',
      '  float dd=length(p-c);',
      '  float disc=smoothstep(rad,rad*0.45,dd);',
      '  float ring=smoothstep(rad*1.10,rad*0.96,dd)-smoothstep(rad*0.96,rad*0.80,dd);',
      '  vec3 tint=mix(vec3(0.96,0.74,0.45),vec3(0.55,0.74,0.78),step(0.60,r1));',
      '  float flick=0.72+0.28*sin(uTime*0.85+fi*2.3);',
      '  col+=tint*disc*0.105*flick;',
      '  col+=tint*ring*0.045*flick;',
      ' }',
      ' float g=hash(gl_FragCoord.xy+fract(uTime)*137.0);',
      ' col+=(g-0.5)*0.055;',
      ' float v=smoothstep(1.30,0.22,length(p*vec2(0.82,1.0)));',
      ' col*=mix(0.40,1.0,v);',
      ' gl_FragColor=vec4(col,1.0);',
      '}'
    ].join('\n');

    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { return null; }
      return s;
    }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { canvas.style.display = 'none'; return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'uRes');
    var uTime = gl.getUniformLocation(prog, 'uTime');
    var uMouse = gl.getUniformLocation(prog, 'uMouse');
    var uScroll = gl.getUniformLocation(prog, 'uScroll');

    var dpr = 1, w = 0, h = 0;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize);

    var mx = 0, my = 0, tmx = 0, tmy = 0, sy = 0, tsy = 0, visible = true, raf = 0, t0 = performance.now();
    window.addEventListener('mousemove', function (e) {
      tmx = (e.clientX / window.innerWidth - 0.5) * 2;
      tmy = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    window.addEventListener('scroll', function () {
      tsy = clamp((window.scrollY || 0) / window.innerHeight, 0, 1.6);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    }

    function draw(time) {
      gl.uniform1f(uTime, time);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uScroll, sy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    if (reduced) { draw(0); return; }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!visible || d.hidden) return;
      mx = lerp(mx, tmx, 0.05); my = lerp(my, tmy, 0.05); sy = lerp(sy, tsy, 0.08);
      draw((now - t0) / 1000);
    }
    raf = requestAnimationFrame(frame);
  })();

  /* ------------------------------------------------------------------ reel */
  (function reel() {
    var frame = q('#reelFrame');
    if (!frame) return;
    var poster = q('#reelPoster');
    var play = q('#reelPlay');
    var empty = q('#reelEmpty');
    var dur = q('#reelDur');
    var media = MEDIA.reel || {};

    if (media.poster && poster) {
      var im = d.createElement('img');
      im.src = media.poster; im.alt = ''; im.loading = 'lazy';
      poster.appendChild(im);
    }
    if (media.duration && dur) dur.textContent = media.duration;

    if (!media.src) {
      if (play) play.style.display = 'none';
      if (empty) empty.classList.add('is-on');
      return;
    }

    var started = false;
    if (play) play.addEventListener('click', function () {
      if (started) return;
      started = true;
      var src = media.src;
      if (/youtube\.com|youtu\.be|vimeo\.com/.test(src)) {
        var id = (src.match(/[?&]v=([^&]+)/) || src.match(/youtu\.be\/([^?]+)/) || src.match(/vimeo\.com\/(\d+)/) || [])[1] || '';
        var iframe = d.createElement('iframe');
        iframe.src = /vimeo/.test(src) ? 'https://player.vimeo.com/video/' + id + '?autoplay=1&title=0&byline=0' : 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1';
        iframe.allow = 'autoplay; fullscreen; picture-in-picture';
        iframe.setAttribute('allowfullscreen', '');
        iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;z-index:4';
        frame.appendChild(iframe);
        play.style.display = 'none';
        return;
      }
      var vid = d.createElement('video');
      vid.src = src; vid.controls = true; vid.playsInline = true; vid.autoplay = true;
      if (media.poster) vid.poster = media.poster;
      vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:4';
      frame.appendChild(vid);
      play.style.display = 'none';
      vid.play().catch(function () {});
      vid.addEventListener('loadedmetadata', function () {
        if (dur && vid.duration) {
          var m = Math.floor(vid.duration / 60), s = Math.round(vid.duration % 60);
          dur.textContent = m + ':' + String(s).padStart(2, '0');
        }
      });
    });
  })();

  /* ------------------------------------------------------------------ work */
  (function work() {
    var track = q('#workTrack');
    var rail = q('#workRail');
    var section = q('#work');
    var idxEl = q('#workIndex');
    var totalEl = q('#workTotal');
    if (!track || !rail || !section) return;

    var items = (MEDIA.work || []).slice(0, 8);
    if (!items.length) items = [{ category: 'Wedding film' }, { category: 'Event film' }, { category: 'Live direction' }];

    items.forEach(function (it, i) {
      var card = d.createElement('article');
      card.className = 'card';
      var num = String(i + 1).padStart(2, '0');
      var media = it.poster || it.src || '';
      var isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(media);
      card.innerHTML =
        '<div class="card__media">' +
          '<div class="card__art"></div>' +
          (media ? '' : '<span class="card__mark" aria-hidden="true"></span>') +
          (media && !isVideo ? '<img src="' + media + '" alt="" loading="lazy">' : '') +
          (media && isVideo ? '<video src="' + media + '" muted loop playsinline preload="metadata"></video>' : '') +
          '<span class="card__tick card__tick--tl"></span>' +
          '<span class="card__tick card__tick--br"></span>' +
          '<div class="card__label"><h3 class="card__cat">' + (it.category || 'Film') + '</h3><span class="card__idx">' + num + '</span></div>' +
        '</div>' +
        ((it.title || it.year) ? '<div class="card__meta"><span>' + (it.title || '') + '</span><span>' + (it.year || '') + '</span></div>' : '');
      track.appendChild(card);

      var v = q('video', card);
      if (v) {
        card.addEventListener('mouseenter', function () { v.play().catch(function () {}); });
        card.addEventListener('mouseleave', function () { v.pause(); });
      }
    });

    if (totalEl) totalEl.textContent = String(items.length).padStart(2, '0');

    var desktop = window.matchMedia('(min-width: 900px)');
    var extra = 0;

    function layout() {
      if (desktop.matches) {
        extra = Math.max(0, track.scrollWidth - rail.clientWidth);
        section.style.height = (window.innerHeight + extra) + 'px';
        track.style.transform = 'translate3d(0,0,0)';
        update();
      } else {
        section.style.height = '';
        track.style.transform = '';
        updateMobile();
      }
    }

    function update() {
      if (!desktop.matches || extra <= 0) return;
      var rect = section.getBoundingClientRect();
      var total = section.offsetHeight - window.innerHeight;
      var prog = clamp(-rect.top / (total || 1), 0, 1);
      track.style.transform = 'translate3d(' + (-prog * extra).toFixed(2) + 'px,0,0)';
      if (idxEl) {
        var i = Math.min(items.length - 1, Math.round(prog * (items.length - 1)));
        idxEl.textContent = String(i + 1).padStart(2, '0');
      }
    }

    function updateMobile() {
      if (!idxEl) return;
      var cards = qa('.card', track);
      if (!cards.length) return;
      var center = rail.scrollLeft + rail.clientWidth / 2;
      var best = 0, bestD = Infinity;
      cards.forEach(function (c, i) {
        var d0 = Math.abs(c.offsetLeft + c.offsetWidth / 2 - center);
        if (d0 < bestD) { bestD = d0; best = i; }
      });
      idxEl.textContent = String(best + 1).padStart(2, '0');
    }

    window.addEventListener('scroll', function () {
      if (desktop.matches) update();
    }, { passive: true });
    rail.addEventListener('scroll', function () {
      if (!desktop.matches) updateMobile();
    }, { passive: true });
    window.addEventListener('resize', layout);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    window.addEventListener('load', layout);
    layout();
  })();

  /* ------------------------------------------------------------------- cue */
  (function cue() {
    var line = q('#cueLine');
    if (!line) return;
    if (!('IntersectionObserver' in window) || reduced) { line.style.width = '100%'; return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { line.style.width = '100%'; io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(line.parentNode);
  })();

  /* ------------------------------------------------------------------ year */
  var yr = q('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------- nav anchor ease */
  qa('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var t = d.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var y = t.getBoundingClientRect().top + window.scrollY - (id === '#top' ? 0 : 8);
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
})();
