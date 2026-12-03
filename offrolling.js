/*
 * Helectric Hender — bidirectional Offrolling
 * Keeps the existing UI and original image elements. The top and right rails
 * are two consecutive, circular windows into one shared ordered collection.
 */
(() => {
  'use strict';

  const topRail = document.getElementById('topRail');
  const rightRail = document.getElementById('rightRail');
  if (!topRail || !rightRail) return;

  const logo = topRail.querySelector('.helectric');
  const topNodes = Array.from(topRail.querySelectorAll(':scope > .img-container'));
  const rightNodes = Array.from(rightRail.querySelectorAll(':scope > .img-container'));
  const nodes = [...topNodes, ...rightNodes];
  if (!logo || nodes.length < 2) return;

  // Keep the prototype's existing items, assets, classes and styling intact.
  nodes.forEach((n, i) => { n.dataset.id = String(i); });
  const total = nodes.length;
  const topCount = topNodes.length;
  const rightCount = rightNodes.length;
  let start = 0;
  let suppressClickUntil = 0;

  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = 260;

  function render() {
    // FLIP: measure first, re-order the DOM, then animate each tile from its old spot.
    const first = new Map();
    if (!reduceMotion) {
      nodes.forEach((n) => {
        n.getAnimations().forEach((a) => a.cancel());
        first.set(n, n.getBoundingClientRect());
      });
    }
    layout();
    if (reduceMotion) return;
    nodes.forEach((n) => {
      const a = first.get(n);
      const b = n.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (!dx && !dy) return;
      const far = Math.hypot(dx, dy) > Math.max(innerWidth, innerHeight) * 0.6;
      n.animate(
        far
          ? [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }]
          : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: DURATION, easing: 'cubic-bezier(.22,.8,.3,1)' }
      );
    });
  }

  function layout() {
    const topFragment = document.createDocumentFragment();
    const rightFragment = document.createDocumentFragment();

    for (let i = 0; i < topCount; i++) {
      topFragment.appendChild(nodes[(start + i) % total]);
    }
    for (let i = 0; i < rightCount; i++) {
      rightFragment.appendChild(nodes[(start + topCount + i) % total]);
    }

    // The logo remains fixed; only the original image tiles move between rails.
    topRail.replaceChildren(logo, topFragment);
    rightRail.replaceChildren(rightFragment);
    rightRail.scrollTop = 0;
  }

  function move(delta) {
    if (!delta) return;
    start = (start + delta + total) % total;
    render();
  }

  // Clicking any tile brings it to the beginning of the top rail.
  function handleTileClick(event) {
    if (Date.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // Pointer capture (used for dragging) retargets clicks to the rail itself,
    // so find the tile under the pointer instead of trusting event.target.
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const tile = hit && hit.closest('.img-container');
    if (!tile) return;
    const index = nodes.indexOf(tile);
    if (index !== -1) {
      nodes.forEach((n) => n.classList.toggle('active', n === tile));
      start = index;
      render();
      document.dispatchEvent(new CustomEvent('tile:select', { detail: { index, tile } }));
    }
  }
  topRail.addEventListener('click', handleTileClick);
  rightRail.addEventListener('click', handleTileClick);

  // Wheel and trackpad: horizontal movement on top, vertical on right.
  topRail.addEventListener('wheel', (event) => {
    const amount = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      ? event.deltaX : event.deltaY;
    if (Math.abs(amount) < 1) return;
    event.preventDefault();
    move(Math.sign(amount));
  }, { passive: false });

  rightRail.addEventListener('wheel', (event) => {
    const amount = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
      ? event.deltaY : event.deltaX;
    if (Math.abs(amount) < 1) return;
    event.preventDefault();
    move(Math.sign(amount));
  }, { passive: false });

  // Touch and mouse drag. Swipe left/up advances; right/down reverses.
  function enableDrag(element, axis) {
    let pointerId = null;
    let previous = 0;
    let distance = 0;
    let moved = false;
    const threshold = 30;

    element.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointerId = event.pointerId;
      previous = axis === 'x' ? event.clientX : event.clientY;
      distance = 0;
      moved = false;
      try { element.setPointerCapture(pointerId); } catch (_) { /* capture may be unavailable */ }
    });

    element.addEventListener('pointermove', (event) => {
      if (pointerId !== event.pointerId) return;
      const current = axis === 'x' ? event.clientX : event.clientY;
      const delta = previous - current;
      previous = current;
      distance += delta;
      if (Math.abs(distance) >= threshold) {
        const steps = Math.trunc(distance / threshold);
        move(steps);
        distance -= steps * threshold;
        moved = true;
      }
      if (moved && event.cancelable) event.preventDefault();
    });

    const finish = (event) => {
      if (pointerId !== event.pointerId) return;
      if (moved) suppressClickUntil = Date.now() + 350;
      pointerId = null;
      distance = 0;
    };
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
    element.addEventListener('lostpointercapture', finish);
  }

  // Stop the browser's native image drag-and-drop from cancelling pointer drags.
  nodes.forEach((n) => n.querySelectorAll('img').forEach((i) => { i.draggable = false; }));
  [topRail, rightRail].forEach((r) => {
    r.addEventListener('dragstart', (e) => e.preventDefault());
    r.style.userSelect = 'none';
    r.style.webkitUserSelect = 'none';
  });

  enableDrag(topRail, 'x');
  enableDrag(rightRail, 'y');

  topRail.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
  });
  rightRail.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
  });

  topRail.tabIndex = 0;
  rightRail.tabIndex = 0;
  topRail.setAttribute('aria-label', 'Offrolling top rail. Swipe horizontally to navigate.');
  rightRail.setAttribute('aria-label', 'Offrolling right rail. Swipe vertically to navigate.');
  topRail.style.touchAction = 'pan-y';
  rightRail.style.touchAction = 'pan-x';

  render();

  // Small public API so other features can drive the rails.
  window.Offrolling = {
    total,
    get start() { return start; },
    tile: (index) => nodes[index],
    indexOf: (tile) => nodes.indexOf(tile),
    move: (delta) => move(delta),
    rollTo(index, silent) {
      if (index < 0 || index >= total) return;
      nodes.forEach((n, i) => n.classList.toggle('active', i === index));
      start = index;
      render();
      if (!silent) document.dispatchEvent(new CustomEvent('tile:select', { detail: { index, tile: nodes[index] } }));
    },
    suppressClick(ms) { suppressClickUntil = Date.now() + (ms || 400); }
  };
})();
