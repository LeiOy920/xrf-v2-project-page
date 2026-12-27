// Fig. 1 placements on the illustrative walk. Only the popups use recorded data.
(() => {
  'use strict';

  // Bind-space metres in the same order as ink.js. +X is the wearer's left.
  // The watch faces move with forearms 14/22 just above wrist pivots 15/23.
  // The pockets sit on legs 1/5. Both ear inserts and the bridge follow head 17.
  const anchors = {
    left_wrist_watch: [14, .476, 1.038, .018],
    right_wrist_watch: [22, -.476, 1.038, .018],
    left_pocket_phone: [1, .1336875, .815, .0845625],
    right_pocket_phone: [5, -.1396875, .815, .0845625],
    earbuds: [17, -.08942, 1.603218, .012],
    glasses: [17, 0, 1.629732, .103]
  };

  function project(bones, [joint, x, y, z], {cx, cy, scale, c, s, v}) {
    const j = joint * 12;
    const [X, Y, Z] = [0, 4, 8].map(k =>
      bones[j+k]*x + bones[j+k+1]*y + bones[j+k+2]*z + bones[j+k+3]);
    return [cx + scale * (c*X + s*Z), cy + scale * (v*(c*Z - s*X) - Y)];
  }

  window.XRF_WEARABLES = { anchors, project };

  function mount() {
    const stage = document.getElementById('wearable-stage');
    if (!stage) return;

    const { frames } = window.XRF_MOTION;
    const previews = window.XRF_PREVIEWS_6;
    const placements = [
      { name: 'Left Watch', location: 'Left wrist', hz: 50, anchor: anchors.left_wrist_watch,
        detail: 'An IMU module on the left wrist simulates a smartwatch.' },
      { name: 'Right Watch', location: 'Right wrist', hz: 50, anchor: anchors.right_wrist_watch,
        detail: 'An IMU module on the right wrist simulates a smartwatch.' },
      { name: 'Left Phone', location: 'Left pocket', hz: 50, anchor: anchors.left_pocket_phone,
        detail: 'An IMU module in the left trouser pocket simulates a smartphone.' },
      { name: 'Right Phone', location: 'Right pocket', hz: 50, anchor: anchors.right_pocket_phone,
        detail: 'An IMU module in the right trouser pocket simulates a smartphone.' },
      { name: 'Earbuds', location: 'AirPods Pro', hz: 25, anchor: anchors.earbuds,
        detail: 'AirPods Pro record head movement at the ears.' },
      { name: 'Glasses', location: 'Smart glasses', hz: 50, anchor: anchors.glasses,
        detail: 'An IMU module mounted on glasses simulates smart glasses.' }
    ];
    const icons = {
      play: '<path d="M7 4 20 12 7 20Z" fill="currentColor"/>',
      pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
      rotate: '<path d="M7 8c-3 .8-5 2.2-5 4 0 2.6 4.5 4.5 10 4.5S22 14.6 22 12c0-1.8-2-3.2-5-4M8 13l4 3.5L8 20M12 4v7"/>',
      reset: '<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>'
    };
    const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
    stage.innerHTML = `
      <div class="wear-map">
        <div class="wear-body">
          <canvas tabindex="0" role="slider" aria-label="Walking figure rotation"
            aria-valuemin="0" aria-valuemax="359" aria-describedby="wear-help"></canvas>
          <svg class="wear-overlay" aria-hidden="true">
            ${placements.map(() => `<g><path/><circle r="5.5"/><circle r="2.8"/></g>`).join('')}
          </svg>
        </div>
        ${placements.map((p, i) => `
          <button type="button" class="wear-label" aria-haspopup="dialog" aria-controls="wear-preview"
            data-row="${[2, 2, 3, 3, 1, 1][i]}">
            <span class="wear-number">${i + 1}</span>
            <span><strong>${p.name}</strong><small>${p.location} · ${p.hz} Hz</small></span>
          </button>`).join('')}
      </div>
      <div class="wear-controls">
        <button type="button" class="wear-play"></button>
        <div class="wear-timeline">
          <input type="range" aria-label="Walk cycle frame" min="1" max="${frames.length}" step="1">
          <span aria-hidden="true"></span>
        </div>
        <span class="wear-hint">${icon('rotate')}Drag to rotate</span>
        <button type="button" class="wear-reset">${icon('reset')}Reset view</button>
      </div>
      <span id="wear-help">Drag or use the left and right arrow keys to rotate. Home and End go to the rotation limits. Select a device to inspect a recorded trace.</span>
      <dialog id="wear-preview" aria-labelledby="wear-title" aria-describedby="wear-description">
        <button class="wear-close" type="button" aria-label="Close preview" autofocus>${icon('close')}</button>
        <div class="wear-rate"></div>
        <h3 id="wear-title"></h3>
        <p id="wear-description"></p>
        <div class="wear-sample"><strong></strong><span></span></div>
        <svg class="wear-plot" viewBox="0 0 360 88" preserveAspectRatio="none" role="img">
          <path class="wear-area"/><path class="wear-line" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="wear-caption"><span></span><span>100 ms intervals</span></div>
        <p class="wear-note">Representative recorded IMU variation from the test split; the 3D walking figure is illustrative.</p>
      </dialog>`;

    const find = selector => stage.querySelector(selector);
    const body = find('.wear-body');
    const canvas = find('canvas');
    const ctx = canvas.getContext('2d');
    const labels = [...stage.querySelectorAll('.wear-label')];
    const pins = [...stage.querySelectorAll('.wear-overlay g')];
    const dialog = find('dialog');
    const play = find('.wear-play');
    const scrub = find('input');
    const counter = find('.wear-timeline span');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const bones = new Float32Array(frames[0].length);
    const initialAngle = 39;
    const initialFrame = 43;
    let angle = initialAngle, phase = initialFrame;
    let paused = reduced.matches, visible = false, timer = 0, lastTime = 0;
    let width, height, scale, cx, cy, dpr;
    let endpoints, contacts, drag, tappedPin = -1;

    function preview(i) {
      const p = placements[i], sample = previews[i];
      find('.wear-rate').textContent = `${p.location} · ${p.hz} Hz`;
      find('#wear-title').textContent = `${i + 1} · ${p.name}`;
      find('#wear-description').textContent = p.detail;
      find('.wear-sample strong').textContent = sample.label;
      find('.wear-sample span').textContent = `${sample.start}–${sample.end} s`;
      find('.wear-caption span').textContent = `Recording ${sample.id}`;
      const path = sample.data.map((value, k) => {
        const x = (k + .5) * 360 / sample.data.length;
        return `${k ? 'L' : 'M'}${x.toFixed(2)} ${(84 - value * 80 / 255).toFixed(2)}`;
      }).join('');
      find('.wear-line').setAttribute('d', path);
      find('.wear-area').setAttribute('d', path + 'L360 88H0Z');
      find('.wear-plot').setAttribute('aria-label',
        `Relative IMU variation for ${sample.device} during ${sample.label}, scaled within recording ${sample.id}`);
      highlight(i);
      dialog.showModal();
      updatePlayback();
    }

    function highlight(i) {
      pins.forEach((pin, k) => {
        pin.classList.toggle('is-active', i === k);
        labels[k].classList.toggle('is-active', i === k);
      });
    }
    labels.forEach((label, i) => {
      label.addEventListener('click', () => preview(i));
      label.addEventListener('pointerenter', () => highlight(i));
      label.addEventListener('focus', () => highlight(i));
      for (const event of ['pointerleave', 'blur']) {
        label.addEventListener(event, () => { if (!dialog.open) highlight(-1); });
      }
    });
    find('.wear-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      highlight(-1);
      updatePlayback();
    });

    // Match figure.js's 3 x 4 skin transforms and orthographic camera exactly.
    const tilt = .068;
    function measureLabels(c) {
      // Exchange sides on rear views, keeping the numbers in Fig. 1 order in the DOM.
      const earOnLeft = contacts[4][0] < contacts[5][0];
      const onLeft = [c < 0, c >= 0, c < 0, c >= 0, earOnLeft, !earOnLeft];
      labels.forEach((label, i) => { label.dataset.side = onLeft[i] ? 'left' : 'right'; });
      const origin = body.getBoundingClientRect();
      endpoints = labels.map((label, i) => {
        const r = label.getBoundingClientRect();
        return [(onLeft[i] ? r.right : r.left) - origin.left, r.top + r.height/2 - origin.top];
      });
    }

    function draw() {
      if (!width || !height) return;
      const f = Math.floor(phase), t = phase - f;
      const a = frames[f], b = frames[(f + 1) % frames.length];
      for (let j = 0; j < bones.length; j++) bones[j] = a[j] + t * (b[j] - a[j]);
      const radians = angle * Math.PI / 180;
      const c = Math.cos(radians), s = Math.sin(radians);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      window.XRF_FIGURE.paint(ctx, bones, {
        width: canvas.width, height: canvas.height, scale: scale*dpr,
        cx: cx*dpr, cy: cy*dpr, c, s, h: 1, v: tilt
      }, { aa: scale*dpr < 320 ? 2 : 1, grain: .65 });

      const camera = {cx, cy, scale, c, s, v: tilt};
      contacts = placements.map(p => project(bones, p.anchor, camera));
      // One earbud channel. Use the nearer insert unless the bridge obscures it.
      const [head, x, y, z] = placements[4].anchor;
      const leftEar = project(bones, [head, -x, y, z], camera);
      const rightEar = contacts[4];
      const near = s < 0 ? leftEar : rightEar;
      contacts[4] = Math.abs(near[0] - contacts[5][0]) < scale * .065
        ? (s < 0 ? rightEar : leftEar) : near;
      if (!endpoints || (contacts[4][0] < contacts[5][0]) !== (labels[4].dataset.side === 'left')) {
        measureLabels(c);
      }
      pins.forEach((pin, i) => {
        const [px, py] = contacts[i], [ex, ey] = endpoints[i];
        const elbow = ex + (px - ex) * .48;
        pin.firstElementChild.setAttribute('d', `M${ex} ${ey}H${elbow}L${px} ${py}`);
        for (const circle of pin.querySelectorAll('circle')) {
          circle.setAttribute('cx', px);
          circle.setAttribute('cy', py);
        }
      });
      if (scrub.dataset.frame !== String(f)) {
        scrub.dataset.frame = f;
        scrub.value = f + 1;
        counter.textContent = `${String(f + 1).padStart(2, '0')} / ${frames.length}`;
        scrub.setAttribute('aria-valuetext', `Frame ${f + 1} of ${frames.length}`);
      }
    }

    function resize() {
      width = body.clientWidth;
      height = body.clientHeight;
      dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      scale = Math.min(height * .505, width * .82);
      cx = width / 2;
      cy = height / 2 + .87 * scale;
      endpoints = null;
      draw();
    }

    function rotate(degrees) {
      angle = (Math.round(degrees) % 360 + 360) % 360;
      canvas.setAttribute('aria-valuenow', angle);
      canvas.setAttribute('aria-valuetext', `${angle} degrees`);
      endpoints = null;
      draw();
    }
    function nearest(event) {
      const rect = body.getBoundingClientRect();
      let best = event.pointerType === 'touch' ? 20 : 13, index = -1;
      contacts.forEach(([x, y], i) => {
        const distance = Math.hypot(event.clientX - rect.left - x, event.clientY - rect.top - y);
        if (distance < best) { index = i; best = distance; }
      });
      return index;
    }
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      tappedPin = -1;
      canvas.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, angle, pin: nearest(event), moved: false };
    });
    canvas.addEventListener('pointermove', event => {
      if (!event.isPrimary) return;
      if (!drag) {
        const index = nearest(event);
        canvas.style.cursor = index < 0 ? '' : 'pointer';
        highlight(index);
        return;
      }
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.hypot(dx, event.clientY - drag.y) < 5) return;
      drag.moved = true;
      canvas.style.cursor = 'grabbing';
      highlight(-1);
      rotate(drag.angle + dx * 270 / Math.min(width, 600));
    });
    canvas.addEventListener('pointerup', event => {
      if (event.isPrimary && drag && !drag.moved) tappedPin = drag.pin;
    });
    // Wait for the touch-generated click so it cannot land on the new backdrop.
    canvas.addEventListener('click', () => {
      if (tappedPin >= 0) preview(tappedPin);
      tappedPin = -1;
    });
    canvas.addEventListener('lostpointercapture', event => {
      if (event.isPrimary) { drag = null; canvas.style.cursor = ''; }
    });
    canvas.addEventListener('pointerleave', () => { if (!dialog.open) highlight(-1); });
    canvas.addEventListener('keydown', event => {
      const next = { ArrowLeft: angle - 10, ArrowRight: angle + 10, Home: 0, End: 359 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      rotate(next);
    });
    find('.wear-reset').addEventListener('click', () => {
      phase = initialFrame;
      rotate(initialAngle);
    });

    function tick(now) {
      const elapsed = now - lastTime;
      if (elapsed >= 32) {
        phase = (phase + Math.min(elapsed, 64) * .013) % frames.length;
        lastTime = now;
        draw();
      }
      timer = requestAnimationFrame(tick);
    }
    function updatePlayback() {
      cancelAnimationFrame(timer);
      if (!paused && visible && !document.hidden && !dialog.open) {
        lastTime = performance.now();
        timer = requestAnimationFrame(tick);
      }
    }
    function setPaused(value) {
      paused = value;
      play.innerHTML = paused ? icon('play') + 'Play' : icon('pause') + 'Pause';
      play.setAttribute('aria-label', paused ? 'Play walk cycle' : 'Pause walk cycle');
      updatePlayback();
    }
    play.addEventListener('click', () => setPaused(!paused));
    scrub.addEventListener('input', () => {
      setPaused(true);
      phase = scrub.valueAsNumber - 1;
      draw();
    });
    reduced.addEventListener('change', () => { if (reduced.matches) setPaused(true); });
    document.addEventListener('visibilitychange', updatePlayback);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(body);
    new ResizeObserver(resize).observe(body);
    document.fonts.ready.then(resize);
    rotate(initialAngle);
    resize();
    setPaused(paused);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
