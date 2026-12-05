// No jQuery needed. This file does these things (plus a few small bits of fun, marked below):
//   1. copies each project description into its block (for phones, where there is no hover)
//   2. repeats the blocks so the page loops
//   3. slides the description panel in/out on desktop hover
//   4. runs the "scroll" link at the bottom
(function () {
  'use strict';

  var LOOP_COPIES = 1; // extra copies after the original set (2 passes total; it was 4, which was a lot of scrolling)
  var loop = document.getElementById('loop');
  if (!loop) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mookie can only be in one place at a time. Each trick that shows him claims him first and
  // lets go once he's off screen; while one has him, the others can't start. (Two hand-offs are
  // allowed: the laser and the box can take over the running cat, and the box the napping one.)
  var mookieAct = null;
  function mookieFree() { return !mookieAct; }
  function claimMookie(name) {
    if (mookieAct) return false;
    mookieAct = name;
    tuckEggPad();                       // a new show: the notepad gets out of the way
    return true;
  }
  function releaseMookie(name) { if (mookieAct === name) mookieAct = null; }
  var runnerGoToBox = null;   // set by the running cat's code below

  // The easter-egg notepad. Each hidden thing has a name on the list; the first time you find one,
  // a sheet of notepad slides in from the top with all the names (just the names, no hints) and the
  // one you found gets crossed off in red ink. What you've found is kept in this browser
  // (localStorage, see "Saved progress" below), so a visitor can come back and carry on.
  var EGGS = {
    konami: 'Konami Code',
    flyby: 'Fly By',
    chirp: 'You chirping at me??',
    marathon: 'Marathon Man',
    blessing: 'The Blessing',
    purr: 'Purr Factory',
    laser: 'Fricken Laser Beams',
    rainbow: 'Taste the Rainbow',
    kraven: 'Kraven the Hunter',
    hissy: 'Hissy Fit',
    bop: 'Bop',
    scrollmaster: 'Scroll Master',
    gravity: 'Gravity Check',
    nap: 'Cat Nap',
    box: 'If I Fits, I Sits',
    keyboard: 'Keyboard Cat',
    surf: "Surf's Up",
    roomba: 'Roomba Rider',
    hide: 'Hide and Seek',
    treats: 'Treat Yo Self',
    face: 'Nose Print',
    thief: 'Stop, Thief!',
    moto: 'Mookie Knievel',
    plane: 'Loop-de-Loop',
    ski: 'Black Diamond',
    scuba: 'Deep Dive',
    yarn: 'Yarn of Doom',
    heist: 'Cat Burglar'
  };
  // Hints, shown in the notepad when you hover a name (tap it on a phone). d = the hint, m = a phone
  // version where the trick is done differently there, desk = needs a keyboard or mouse.
  var EGG_HINTS = {
    konami: { d: 'up, up, down, down... you know the rest', desk: true },
    flyby: { d: 'press and hold anywhere for a bit (or wait, someone might fly by)', m: 'hold a finger down for a bit (or wait, someone might fly by)' },
    chirp: { d: 'get the running cat out while a bird is around', desk: true },
    marathon: { d: 'tap the right arrow 3 times, then keep him running', desk: true },
    blessing: { d: 'click on nothing. lots of nothing.', m: 'tap on nothing. lots of nothing.' },
    purr: { d: 'the cat at the very bottom loves pets' },
    laser: { d: 'hold shift, then hold the mouse down. pew pew.', m: 'hold one finger very, very still' },
    rainbow: { d: 'swap the colours. then again. and again...' },
    kraven: { d: 'Konami Mookie vs. a bird', desk: true },
    hissy: { d: 'introduce the running cat to the cat at the bottom', desk: true },
    bop: { d: 'running cat + bottom cat + up arrow', desk: true },
    scrollmaster: { d: 'the very bottom has a link you can\u2019t resist' },
    gravity: { d: 'rest your mouse on some words', m: 'keep tapping some words' },
    nap: { d: 'do absolutely nothing for a whole minute' },
    box: { d: 'keep an eye on the bottom left corner' },
    keyboard: { d: 'mash the keyboard like a cat walking on it', desk: true },
    surf: { d: 'wave the mouse back and forth. fast!', m: 'swipe back and forth. fast!' },
    roomba: { d: 'double-click the floor (the bottom of the screen)', m: 'double-tap the floor (the bottom of the screen)' },
    hide: { d: 'someone\u2019s peeking between the bands further down' },
    treats: { d: 'type what he always wants', m: 'shake your phone' },
    face: { d: 'leave your mouse in the middle of the screen', m: 'tap with two fingers' },
    thief: { d: 'keep your mouse still. he\u2019s watching it.', desk: true },
    moto: { d: 'vroom vroooom', m: 'vroom vroooom (hold a finger still, then drag it sideways)' },
    plane: { d: 'type what planes do', m: 'draw a quick circle with your finger' },
    ski: { d: 'click my name at the top a few times', m: 'tap my name at the top a few times' },
    scuba: { d: 'type the sport with a tank and fins', m: 'press and hold the Swap colors button' },
    yarn: { d: 'type the hat an adventurer wears (then mash!)', m: 'tap the words in the footer 3 times (then tap like crazy!)' },
    heist: { d: 'type what a cat burglar pulls off', m: 'tap the four corners: top left, top right, bottom right, bottom left' }
  };
  var EGG_TOUCH = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  var EGG_ORDER = ['konami', 'flyby', 'chirp', 'marathon', 'blessing', 'purr', 'laser', 'rainbow', 'kraven', 'hissy', 'bop', 'scrollmaster', 'gravity', 'nap', 'box', 'keyboard', 'surf', 'roomba', 'hide', 'treats', 'face', 'thief', 'moto', 'plane', 'ski', 'scuba', 'yarn', 'heist'];
  var eggsFound = {};
  var eggQueue = [];
  var eggBusy = false;
  var eggPad = null;
  var eggItems = {};
  var eggHideTimer = null;
  var finaleDone = false;
  // Saved progress: the ids found so far, and whether the space finale has played, live in this
  // browser's localStorage (never sent anywhere, unlike a cookie). Private windows and blocked
  // storage just fall back to the old behaviour: a fresh list each visit.
  var EGG_SAVE = 'mookie-eggs-v1';
  function saveEggs() {
    try {
      localStorage.setItem(EGG_SAVE, JSON.stringify({ found: Object.keys(eggsFound), finale: !!finaleSeen }));
    } catch (err) {}
  }
  function loadEggs() {
    try {
      var data = JSON.parse(localStorage.getItem(EGG_SAVE) || 'null');
      if (!data || !data.found || !data.found.forEach) return null;
      data.found = data.found.filter(function (id) { return !!EGGS[id]; });
      return data;
    } catch (err) { return null; }
  }
  // Once the notepad has shown up, a little tab stays in the top right corner: click it to open the
  // list whenever you like (it stays open until you close it). Hover a name for a hint (tap on phones).
  var eggTab = null, eggManual = false;
  function openEggPad(manual) {
    if (!eggPad) buildEggPad();
    eggManual = !!manual;
    clearTimeout(eggHideTimer);
    eggPad.classList.add('is-open');
    eggPad.classList.toggle('is-manual', eggManual);
    eggPad.removeAttribute('aria-hidden');
    if (eggTab) eggTab.setAttribute('aria-expanded', 'true');
  }
  function closeEggPad() {
    if (!eggPad) return;
    eggManual = false;
    eggPad.classList.remove('is-open', 'is-manual');
    eggPad.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(eggPad.querySelectorAll('.is-hint'), function (r) { r.classList.remove('is-hint'); });
    if (eggTab) eggTab.setAttribute('aria-expanded', 'false');
  }
  function autoCloseEggPad() { if (!eggManual) closeEggPad(); }
  function updateEggTab() {
    if (eggTab) eggTab.querySelector('.egg-tab-count').textContent = Object.keys(eggsFound).length + '/' + EGG_ORDER.length;
  }
  function buildEggPad() {
    eggPad = document.createElement('div');
    eggPad.className = 'egg-pad';
    eggPad.setAttribute('aria-hidden', 'true');
    var close = document.createElement('button');
    close.className = 'egg-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Close the easter egg list');
    close.textContent = '\u00d7';
    close.addEventListener('click', function (e) { e.stopPropagation(); closeEggPad(); });
    eggPad.appendChild(close);
    var title = document.createElement('div');
    title.className = 'egg-title';
    title.textContent = 'Easter eggs';
    eggPad.appendChild(title);
    var sub = document.createElement('div');
    sub.className = 'egg-sub';
    sub.textContent = EGG_TOUCH ? '(tap for a hint)' : '(hover for a hint)';
    eggPad.appendChild(sub);
    eggPad.appendChild(buildEggReset());
    EGG_ORDER.forEach(function (id) {
      var row = document.createElement('div');
      row.className = 'egg-row';
      var name = document.createElement('span');
      name.className = 'egg-name';
      name.textContent = EGGS[id];
      row.appendChild(name);
      var hint = EGG_HINTS[id] || {};
      var ht = document.createElement('div');
      ht.className = 'egg-hint';
      ht.textContent = (EGG_TOUCH && hint.desk ? '(desktop only) ' : '') + (EGG_TOUCH && hint.m ? hint.m : (hint.d || ''));
      row.appendChild(ht);
      row.addEventListener('click', function (e) {      // phones: tap a name to show (or hide) its hint
        e.stopPropagation();
        var on = !row.classList.contains('is-hint');
        Array.prototype.forEach.call(eggPad.querySelectorAll('.is-hint'), function (r) { r.classList.remove('is-hint'); });
        row.classList.toggle('is-hint', on);
      });
      eggPad.insertBefore(row, eggPad.querySelector('.egg-reset'));
      eggItems[id] = row;
      if (eggsFound[id]) row.classList.add('is-crossed', 'is-restored');   // found on an earlier visit: already crossed, no animation
    });
    // hovering the list keeps it from sliding away
    eggPad.addEventListener('mouseenter', function () { clearTimeout(eggHideTimer); });
    eggPad.addEventListener('mouseleave', function () {
      if (!eggManual && !eggBusy) { clearTimeout(eggHideTimer); eggHideTimer = setTimeout(autoCloseEggPad, 1500); }
    });
    eggPad.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    eggPad.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(eggPad);
    // the tab in the corner
    eggTab = document.createElement('button');
    eggTab.type = 'button';
    eggTab.className = 'egg-tab';
    eggTab.setAttribute('aria-label', 'Open the easter egg list');
    eggTab.setAttribute('aria-expanded', 'false');
    eggTab.innerHTML = '<span class="egg-tab-label">eggs</span> <span class="egg-tab-count"></span>';
    eggTab.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    eggTab.addEventListener('click', function (e) {
      e.stopPropagation();
      if (eggPad.classList.contains('is-open')) closeEggPad(); else openEggPad(true);
    });
    document.body.appendChild(eggTab);
    updateEggTab();
    setTimeout(function () { eggTab.classList.add('is-in'); }, 1200);
    // clicking anywhere else closes a list you opened yourself
    document.addEventListener('pointerdown', function () { if (eggManual) closeEggPad(); });
  }
  // The notepad never covers a show: it waits until Mookie's off screen (and the bird, the cat
  // rain and the swatted words are gone) before sliding in, and tucks itself away if a new show
  // starts while it's out.
  var eggWaitTimer = null;
  function screenBusy() {
    return !mookieFree() || birdActive || rainRunning || knocking;
  }
  var eggCrossing = null, eggCrossTimer = null;
  function tuckEggPad() {
    if (!eggPad || !eggPad.classList.contains('is-open')) return;
    clearTimeout(eggHideTimer);
    if (eggBusy) {                      // interrupted mid-crossing: if the red line wasn't drawn yet, do it again later
      clearTimeout(eggCrossTimer);
      if (eggCrossing && !eggCrossing.crossed) eggQueue.unshift(eggCrossing.id);
      eggCrossing = null;
      eggBusy = false;
      clearTimeout(eggWaitTimer);
      eggWaitTimer = setTimeout(runEggQueue, 400);
    }
    closeEggPad();
  }
  function runEggQueue() {
    if (eggBusy) return;
    if (eggQueue.length && screenBusy()) {
      tuckEggPad();
      clearTimeout(eggWaitTimer);
      eggWaitTimer = setTimeout(runEggQueue, 400);
      return;
    }
    if (!eggQueue.length) {
      if (Object.keys(eggsFound).length === EGG_ORDER.length && !finaleDone) {
        // the whole list is crossed off: give it a moment to sink in, then the space finale
        finaleDone = true;
        eggHideTimer = setTimeout(function () {
          closeEggPad();
          setTimeout(spaceFinale, 600);
        }, 1800);
        return;
      }
      if (!eggManual) eggHideTimer = setTimeout(autoCloseEggPad, screenBusy() ? 600 : 4500);
      return;
    }
    eggBusy = true;
    clearTimeout(eggHideTimer);
    var id = eggQueue.shift();
    var wasOpen = eggPad.classList.contains('is-open');
    if (!wasOpen) openEggPad(false);
    eggCrossing = { id: id, crossed: false };
    eggCrossTimer = setTimeout(function () {
      eggItems[id].classList.add('is-crossed');
      eggCrossing.crossed = true;
      eggCrossTimer = setTimeout(function () { eggBusy = false; eggCrossing = null; runEggQueue(); }, 1300);
    }, wasOpen ? 250 : 1000);
  }
  // "start over" at the foot of the list (only when you've opened it yourself): tap once, it asks
  // "sure? tap again", tap again within 4s and the list (and the saved copy) is wiped.
  function buildEggReset() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'egg-reset';
    b.textContent = 'start over';
    var armed = null;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!armed) {
        b.textContent = 'sure? tap again';
        b.classList.add('is-armed');
        armed = setTimeout(function () { armed = null; b.textContent = 'start over'; b.classList.remove('is-armed'); }, 4000);
        return;
      }
      clearTimeout(armed); armed = null;
      b.textContent = 'start over';
      b.classList.remove('is-armed');
      resetEggs();
    });
    return b;
  }
  function resetEggs() {
    eggsFound = {};
    eggQueue = [];
    finaleDone = false;
    finaleSeen = false;
    Object.keys(eggItems).forEach(function (id) { eggItems[id].classList.remove('is-crossed', 'is-restored'); });
    updateEggTab();
    try { localStorage.removeItem(EGG_SAVE); } catch (err) {}
  }
  function foundEgg(id) {
    if (!EGGS[id] || eggsFound[id]) return;
    eggsFound[id] = true;
    saveEggs();
    // Google Analytics: one event each time a visitor finds an easter egg. "eggs_found" is how many
    // they have crossed off so far, earlier visits included (progress is saved in the browser).
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'easter_egg_found', {
          egg_id: id,
          egg_name: EGGS[id],
          eggs_found: Object.keys(eggsFound).length,
          eggs_total: EGG_ORDER.length
        });
      }
    } catch (err) {}
    if (!eggPad) buildEggPad();
    updateEggTab();
    eggQueue.push(id);
    runEggQueue();
  }

  // 1. Phone/touch: put each description inside its block
  Array.prototype.forEach.call(loop.querySelectorAll('[data-desc]'), function (link) {
    var desc = document.getElementById('desc-' + link.getAttribute('data-desc'));
    if (!desc) return;
    var inline = document.createElement('div');
    inline.className = 'block-desc';
    inline.innerHTML = desc.innerHTML;
    link.closest('.blocks').appendChild(inline);
  });

  // Fun: on the repeated passes down the page, a couple of the plain-text bands sometimes say
  // something sillier. The first pass is always the real text, and it's random on every load.
  var SILLY_TEXT = {
    'block-2': ['Web Developer (retired)', 'Cat Enthusiast', 'Professional Scroller', 'Not Looking For Work'],
    'block-3': ['Probably Getting Pizza', 'Somewhere Near a Cat', 'Not Looking For Work']
  };
  function sillyText(block) {
    Object.keys(SILLY_TEXT).forEach(function (cls) {
      if (!block.classList.contains(cls) || Math.random() > 0.75) return;
      var p = block.querySelector('p');
      var options = SILLY_TEXT[cls];
      if (p) p.textContent = options[Math.floor(Math.random() * options.length)];
    });
  }

  // 2. Repeat the blocks
  var originals = Array.prototype.slice.call(loop.children);
  for (var i = 0; i < LOOP_COPIES; i++) {
    originals.forEach(function (block) {
      var copy = block.cloneNode(true);
      copy.classList.remove('first-block');
      sillyText(copy);
      loop.appendChild(copy);
    });
  }

  // Phones: mark the blocks that are on (or just off) the screen. The CSS only
  // draws the fixed picture layer for these, so at most a few exist at once.
  // Without this every block had one and iPhone Safari ran out of memory.
  var allBlocks = loop.querySelectorAll('.blocks');
  if ('IntersectionObserver' in window) {
    var nearObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('is-near', entry.isIntersecting);
      });
    }, { rootMargin: '100px 0px' });
    Array.prototype.forEach.call(allBlocks, function (block) {
      nearObserver.observe(block);
    });
  }

  // 3. Desktop: hover (or keyboard focus) a link to slide its description in
  // Only one panel is ever open. Keyboard focus opens it, but a link you merely clicked with the
  // mouse (which opens a new tab and keeps focus here) must not, or the panel would come back and
  // get stuck when you return to the page.
  var allPanels = document.querySelectorAll('.description');
  function closeAllPanels() {
    Array.prototype.forEach.call(allPanels, function (p) { p.classList.remove('is-open'); });
  }
  Array.prototype.forEach.call(loop.querySelectorAll('[data-desc]'), function (link) {
    var panel = document.getElementById('desc-' + link.getAttribute('data-desc'));
    if (!panel) return;
    function open()  { closeAllPanels(); panel.classList.add('is-open'); }
    function close() { panel.classList.remove('is-open'); }
    function keyboardFocused() {
      try { return link.matches(':focus-visible'); } catch (err) { return true; }
    }
    link.addEventListener('mouseenter', open);
    link.addEventListener('mouseleave', close);
    link.addEventListener('focus', function () { if (keyboardFocused()) open(); });
    link.addEventListener('blur', close);
  });
  document.addEventListener('visibilitychange', closeAllPanels);

  // Colour swap: every click makes a new random 5-colour palette (a bit like pressing
  // the spacebar on coolors.co, but generated right here, no outside service).
  // Each palette is built from a colour-wheel "harmony" (analogous, complementary,
  // triad...) with a spread of light and dark, so the colours go together.
  // Nothing is saved: every page load starts from the same six-colour default (set at the
  // bottom of this block), in the same order.
  var swapButton = document.getElementById('color-swap');
  if (swapButton) {
    var DARK_INK = '#1B2A2D';      // text colour used on light bands
    var WHITE_INK = '#ffffff';     // text colour used on dark bands (same look as the stylesheet default)
    var WHITE_SHADOW = '0 3px 0 rgba(0, 0, 0, 0.5)';

    function rand(min, max) { return min + Math.random() * (max - min); }

    function shuffle(list) {
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }

    function hslToHex(h, s, l) {
      s /= 100; l /= 100;
      var a = s * Math.min(l, 1 - l);
      function channel(n) {
        var k = (n + h / 30) % 12;
        var v = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
        return ('0' + Math.round(v * 255).toString(16)).slice(-2);
      }
      return '#' + channel(0) + channel(8) + channel(4);
    }

    // hue offsets (degrees around the colour wheel) for five colours
    var HARMONIES = [
      [0, 28, 56, -28, -56],      // analogous: neighbours
      [0, 180, 24, 204, -24],     // complementary: opposites
      [0, 120, 240, 40, 160],     // triad: three evenly spaced
      [0, 150, 210, 30, -30],     // split-complementary
      [0, 90, 180, 270, 45]       // tetradic: four evenly spaced
    ];

    // one colour from each lightness band, so a palette always has dark and light ones
    var LIGHTNESS = [[22, 34], [36, 48], [50, 62], [64, 76], [80, 92]];

    function makePalette() {
      var base = rand(0, 360);
      var harmony = HARMONIES[Math.floor(Math.random() * HARMONIES.length)];
      var lights = shuffle(LIGHTNESS.slice());
      return harmony.map(function (offset, i) {
        var hue = (base + offset + rand(-8, 8) + 360) % 360;
        var l = rand(lights[i][0], lights[i][1]);
        var s = l > 78 ? rand(35, 70) : rand(45, 88); // very light colours look better a bit softer
        return hslToHex(hue, s, l);
      });
    }

    // The order the palette's colours run down the page, in a random order each time.
    // The five colours cycle (A B C D E, A B C D E ...) without a break, so a colour never
    // repeats within any five bands in a row, and never shows up on both sides of another.
    // (With exactly five colours that rule can only be met by cycling in a fixed order.)
    function makeOrder(colorCount) {
      var order = [];
      for (var i = 0; i < colorCount; i++) order.push(i);
      return shuffle(order);
    }

    function luminance(hex) {
      var v = [1, 3, 5].map(function (n) {
        var c = parseInt(hex.substr(n, 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    }

    // the text is large and bold, so white needs 3:1 contrast; below that use dark text
    function usesDarkText(hex) {
      return 1.05 / (luminance(hex) + 0.05) < 3;
    }

    function applyPalette(colors, order) {
      Array.prototype.forEach.call(loop.children, function (band, index) {
        // index counts straight down the whole page (all repeats of the blocks), so the
        // cycle doesn't restart or break where the page loops
        var color = colors[order[index % order.length]];
        band.style.backgroundColor = color;
        // always set both explicitly: the default light bands get dark text from the
        // stylesheet, so a dark generated colour has to say "white" itself
        if (usesDarkText(color)) {
          band.style.setProperty('--ink', DARK_INK);
          // a soft halo in the band's own colour lifts dark letters off the dark cat picture
          band.style.setProperty('--shadow', '0 0 3px ' + color + ', 0 0 6px ' + color + ', 0 0 10px ' + color);
        } else {
          band.style.setProperty('--ink', WHITE_INK);
          band.style.setProperty('--shadow', WHITE_SHADOW);
        }
      });
    }

    // Change the colours 10 times (the button or the spacebar, by a person, not by the Konami
    // party) and a pixel rainbow arcs over the cat, then pixel candies rain down.
    var swapCount = 0;
    var countSwap = function () {
      if (++swapCount >= 10) { swapCount = 0; rainbowAndCandy(); }
    };
    swapButton.addEventListener('click', function (e) {
      var colors = makePalette();
      applyPalette(colors, makeOrder(colors.length));
      if (e.isTrusted) countSwap();
    });

    // Fun: the spacebar does the same thing as the button (like coolors.co). It stays out of
    // the way when you're on a link or button, where space already means "press this".
    window.addEventListener('keydown', function (e) {
      if (e.key !== ' ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && e.target.closest && e.target.closest('a, button, input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      swapButton.click();
      countSwap();
    });

    // The default look: these six colours, always in this order (pink, yellow, teal, coral,
    // deep blue, light gray), repeating down the page. Refreshing always brings this back;
    // "Swap colors" is what changes it. Applied instantly (transitions off) so there's no fade
    // from the stylesheet's fallback colours.
    var DEFAULT_PALETTE = ['#E33090', '#FBD40A', '#06B8C1', '#F88480', '#215575', '#EBEDEC'];
    var DEFAULT_ORDER = [0, 1, 2, 3, 4, 5];
    loop.classList.add('no-transition');
    applyPalette(DEFAULT_PALETTE, DEFAULT_ORDER);
    void loop.offsetHeight; // flush styles while transitions are off
    loop.classList.remove('no-transition');
  }

  // Fun: click (or tap) a coloured band and the cats get dealt again. The 16 pictures are
  // frames of one walking cat, so they're shifted along as a set (keeping the walk in order)
  // instead of shuffled, which would stitch different cats together across neighbouring bands.
  var CAT_FRAMES = [1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 11, 12, 13, 14, 15, 16]; // one per band type
  var catShift = 0;
  var catsPreloaded = null;

  function catUrl(n) {
    return 'url("' + new URL('css/images/' + n + '.webp', document.baseURI).href + '")';
  }
  function preloadCats() {
    if (!catsPreloaded) {
      catsPreloaded = Promise.all(Array.prototype.map.call(new Set(CAT_FRAMES), function (n) {
        return new Promise(function (resolve) {
          var img = new Image();
          img.onload = img.onerror = resolve;
          img.src = new URL('css/images/' + n + '.webp', document.baseURI).href;
        });
      }));
    }
    // never wait more than a moment, even on a slow connection
    return Promise.race([catsPreloaded, new Promise(function (r) { setTimeout(r, 1200); })]);
  }
  function dealCats() {
    var all = loop.querySelectorAll('.blocks');
    Array.prototype.forEach.call(all, function (band, i) {
      var frame = CAT_FRAMES[(i % CAT_FRAMES.length + catShift) % CAT_FRAMES.length];
      band.style.setProperty('--bg', catUrl(frame));
    });
  }
  loop.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    var band = e.target.closest('.blocks');
    if (!band) return;
    var text = band.querySelector('p');
    if (text && !reduceMotion) {
      text.classList.remove('is-bounced');
      void text.offsetWidth; // restart the animation if clicked again quickly
      text.classList.add('is-bounced');
    }
    catShift = (catShift + 1 + Math.floor(Math.random() * (CAT_FRAMES.length - 1))) % CAT_FRAMES.length;
    preloadCats().then(dealCats);
  });
  loop.addEventListener('animationend', function (e) {
    if (e.animationName === 'band-bounce') e.target.classList.remove('is-bounced');
  });

  // Fun: type "cat" anywhere (or click the cat in the footer) and it rains cats.
  var rainRunning = false;
  function catRain() {
    // (not skipped for "reduce motion": you asked for it by typing the word or tapping the cat)
    if (rainRunning) return;
    rainRunning = true;
    var rain = document.createElement('div');
    rain.className = 'cat-rain';
    rain.setAttribute('aria-hidden', 'true');
    for (var d = 0; d < 36; d++) {
      var drop = document.createElement('div');
      drop.className = 'cat-drop';
      var turn = 20 + Math.random() * 50;
      drop.style.setProperty('--x', (Math.random() * 96 - 4) + '%');
      drop.style.setProperty('--s', (0.35 + Math.random() * 0.5).toFixed(2));
      drop.style.setProperty('--r0', (Math.random() * 40 - 20).toFixed(0) + 'deg');
      drop.style.setProperty('--r1', (Math.random() < 0.5 ? -turn : turn).toFixed(0) + 'deg');
      drop.style.setProperty('--dur', (2.2 + Math.random() * 2).toFixed(2) + 's');
      drop.style.setProperty('--delay', (Math.random() * 1.2).toFixed(2) + 's');
      rain.appendChild(drop);
    }
    var meow = document.createElement('div');
    meow.className = 'cat-meow';
    meow.setAttribute('aria-hidden', 'true');
    meow.textContent = 'purrrrr!';
    document.body.appendChild(rain);
    document.body.appendChild(meow);
    setTimeout(function () {
      rain.remove();
      meow.remove();
      rainRunning = false;
    }, 5800);
  }

  var typed = '';
  var typedTimer = null;
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    clearTimeout(typedTimer);
    typedTimer = setTimeout(function () { typed = ''; }, 1500);
    if (typed.slice(-3) === 'cat') { typed = ''; catRain(); }
  });
  // Fun: pet the cat in the footer (click or tap): hearts float up and he purrs. Pet him 10 times
  // (each within a few seconds of the last) and he goes full happy-wiggle, with a big purr, a burst
  // of hearts, and it rains cats (so phones, which can't type "cat", can get the rain too).
  var footerCatEl = document.querySelector('.footer-cat');
  function floatHeart(x, y) {
    var h = document.createElement('div');
    h.className = 'cat-heart';
    h.setAttribute('aria-hidden', 'true');
    h.textContent = '\u2665';
    h.style.left = x + 'px';
    h.style.top = y + 'px';
    h.style.setProperty('--hs', (22 + Math.random() * 18).toFixed(0) + 'px');
    h.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
    document.body.appendChild(h);
    setTimeout(function () { h.remove(); }, 1700);
  }
  if (footerCatEl) {
    var petCount = 0;
    var petTimer = null;
    var lastPurr = 0;
    var purrEl = null;
    // the happy purr: Mookie's real purr on a loop for about 3 seconds, then fading out
    var bigPurr = function () {
      if (purrEl) purrEl.pause();
      var loud = playSample('purr', 1, function () {
        playCatSound(function (ctx, out, t0) { return buildPurr(ctx, out, t0, 2.6); }, 1.0);
      });
      if (!loud) return;
      loud.loop = true;
      purrEl = loud;
      setTimeout(function () {
        var fade = setInterval(function () {
          if (loud.volume > 0.12) { loud.volume = Math.max(0, loud.volume - 0.12); }
          else { clearInterval(fade); loud.pause(); }
        }, 60);
      }, 2600);
    };
    footerCatEl.addEventListener('click', function () {
      unlockAudio();
      var box = footerCatEl.getBoundingClientRect();
      var hearts = 1 + Math.floor(Math.random() * 2);
      for (var i = 0; i < hearts; i++) floatHeart(box.left + box.width * (0.25 + Math.random() * 0.5), box.top + 14);
      footerCatEl.classList.add('is-petted');
      setTimeout(function () { footerCatEl.classList.remove('is-petted'); }, 140);
      var now = Date.now();
      if (now - lastPurr > 650) {
        lastPurr = now;
        if (!purrEl || purrEl.paused || purrEl.ended) {
          purrEl = playSample('purr', 0.85, function () {
            playCatSound(function (ctx, out, t0) { return buildPurr(ctx, out, t0, 1.1); }, 0.9);
          });
        }
      }
      petCount++;
      clearTimeout(petTimer);
      petTimer = setTimeout(function () { petCount = 0; }, 4000);
      if (petCount >= 10) {
        petCount = 0;
        foundEgg('purr');
        footerCatEl.classList.remove('is-happy');
        void footerCatEl.offsetWidth;
        footerCatEl.classList.add('is-happy');
        setTimeout(function () { footerCatEl.classList.remove('is-happy'); }, 1400);
        bigPurr();
        for (var k = 0; k < 14; k++) {
          (function (delay) {
            setTimeout(function () {
              var b = footerCatEl.getBoundingClientRect();
              floatHeart(b.left + b.width * (0.1 + Math.random() * 0.8), b.top + 10);
            }, delay);
          }(k * 90));
        }
        setTimeout(catRain, 700);
      }
    });
  }

  // Fun: after 10 clicks (anywhere that isn't a link or a button) Mookie drops in from the top of
  // the screen under a spotlight and blesses you. Click again, press Escape, or wait to close it.
  // The holy sound is made right in the browser (Web Audio), so there's no sound file to host:
  // a slow choir-like chord swell (three chords, D -> G -> D) with a deep organ-ish note under it,
  // a bell strike when Mookie lands, and a few sparkling high bells. ~14 seconds, in step with the
  // drop-in. It can only start from a click, which is exactly how Mookie is triggered.
  // HOLY-SOUND-BEGIN
  function buildHolySound(ctx, out, t0) {
    var sources = [];
    function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

    // a big, soft room
    var reverb = ctx.createConvolver();
    var len = Math.floor(ctx.sampleRate * 3.6);
    var ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    reverb.buffer = ir;
    var wet = ctx.createGain(); wet.gain.value = 0.9;
    reverb.connect(wet); wet.connect(out);
    var dry = ctx.createGain(); dry.gain.value = 0.5;
    dry.connect(out);
    function toRoom(node) { node.connect(dry); node.connect(reverb); }

    function envelope(g, start, dur, peak, attack, release) {
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(peak, t0 + start + attack);
      g.gain.setValueAtTime(peak, t0 + start + dur - release);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    }

    // one "ahh" voice: two slightly detuned saw waves through vowel filters, with a gentle vibrato
    function choirVoice(midi, start, dur, peak, pan) {
      var f = hz(midi);
      var g = ctx.createGain();
      envelope(g, start, dur, peak, 1.8, 2.2);
      var f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 800;  f1.Q.value = 3;
      var f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1250; f2.Q.value = 4;
      var g2 = ctx.createGain(); g2.gain.value = 0.7;
      f1.connect(g); f2.connect(g2); g2.connect(g);
      var lfo = ctx.createOscillator(); lfo.frequency.value = 4.8 + Math.random();
      var lfoGain = ctx.createGain(); lfoGain.gain.value = f * 0.004;
      lfo.connect(lfoGain);
      [-7, 7].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents;
        lfoGain.connect(o.frequency);
        o.connect(f1); o.connect(f2);
        o.start(t0 + start); o.stop(t0 + start + dur + 0.1);
        sources.push(o);
      });
      lfo.start(t0 + start); lfo.stop(t0 + start + dur + 0.1);
      sources.push(lfo);
      if (ctx.createStereoPanner) {
        var pn = ctx.createStereoPanner(); pn.pan.value = pan;
        g.connect(pn); toRoom(pn);
      } else {
        toRoom(g);
      }
    }

    // a bell: a few sine partials that each die away at their own speed
    function bell(freq, start, peak) {
      [[1, 1, 3.6], [2, 0.5, 2.8], [2.76, 0.35, 2.0], [5.4, 0.15, 1.1], [8.93, 0.08, 0.7]].forEach(function (pt) {
        var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * pt[0];
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0 + start);
        g.gain.exponentialRampToValueAtTime(peak * pt[1], t0 + start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + pt[2]);
        o.connect(g); toRoom(g);
        o.start(t0 + start); o.stop(t0 + start + pt[2] + 0.1);
        sources.push(o);
      });
    }

    // deep note underneath
    var sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = hz(38);
    var subGain = ctx.createGain();
    envelope(subGain, 0, 14, 0.07, 2.5, 3);
    sub.connect(subGain); subGain.connect(out);
    sub.start(t0); sub.stop(t0 + 14.2);
    sources.push(sub);

    // D major -> G major 7 -> D major (add 9)
    var chords = [
      { start: 0,   dur: 5.6, notes: [50, 57, 62, 66, 69] },
      { start: 4.4, dur: 5.6, notes: [43, 50, 59, 66, 74] },
      { start: 8.6, dur: 5.8, notes: [50, 57, 64, 66, 69, 74] }
    ];
    chords.forEach(function (c) {
      c.notes.forEach(function (n, k) {
        choirVoice(n, c.start, c.dur, 0.95 / c.notes.length, (k % 2 ? 1 : -1) * (0.15 + 0.12 * k));
      });
    });

    // Mookie lands (the drop takes about 2.4 s): a bell strike, then sparkles
    bell(hz(74), 2.45, 0.5);
    bell(hz(62), 2.45, 0.4);
    [81, 86, 90, 93].forEach(function (n, k) { bell(hz(n), 2.95 + k * 0.32, 0.16); });
    [86, 90, 93].forEach(function (n, k) { bell(hz(n), 9.2 + k * 0.32, 0.1); });

    return sources;
  }
  // HOLY-SOUND-END

  var audioCtx = null;
  var holy = null;
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (err) { audioCtx = null; }
    return audioCtx;
  }
  function startHolySound() {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      stopHolySound(true);
      var out = ctx.createGain();
      out.gain.value = 0.55; // a gentle volume: this plays on its own, so it shouldn't startle anyone
      var limiter = ctx.createDynamicsCompressor(); // keeps the loudest moments from distorting
      out.connect(limiter); limiter.connect(ctx.destination);
      holy = { out: out, limiter: limiter, sources: buildHolySound(ctx, out, ctx.currentTime + 0.05) };
    } catch (err) { holy = null; }
  }
  function stopHolySound(now) {
    if (!holy) return;
    var h = holy;
    holy = null;
    try {
      var t = audioCtx.currentTime;
      h.out.gain.cancelScheduledValues(t);
      h.out.gain.setValueAtTime(h.out.gain.value, t);
      h.out.gain.linearRampToValueAtTime(0, t + (now ? 0.05 : 1.2));
    } catch (err) {}
    setTimeout(function () {
      h.sources.forEach(function (o) { try { o.stop(); } catch (err) {} });
      try { h.out.disconnect(); h.limiter.disconnect(); } catch (err) {}
    }, now ? 100 : 1400);
  }

  var mookie = document.getElementById('mookie');
  if (mookie) {
    var clickCount = 0;
    var mookieOpen = false;
    var mookieTimer = null;
    var mookieHideTimer = null;

    var closeMookie = function () {
      if (!mookieOpen) return;
      mookieOpen = false;
      clearTimeout(mookieTimer);
      mookie.classList.remove('is-on');
      stopHolySound();
      if (blessingPending) { blessingPending = false; setTimeout(function () { foundEgg('blessing'); }, 900); }
      mookieHideTimer = setTimeout(function () { mookie.hidden = true; releaseMookie('blessing'); }, 750);
    };
    var blessingPending = false;
    var mookieOpenedAt = 0;
    var openMookie = function () {
      if (!claimMookie('blessing')) return;
      mookieOpen = true;
      mookieOpenedAt = performance.now();
      blessingPending = true;
      clearTimeout(mookieHideTimer);
      mookie.hidden = false;
      void mookie.offsetWidth; // so the drop-in animation starts from the top
      mookie.classList.add('is-on');
      startHolySound();
      mookieTimer = setTimeout(closeMookie, 14000);
    };

    document.addEventListener('click', function (e) {
      if (mookieOpen) return;
      if (e.target.closest('a, button, #mookie, .footer-cat, .mookie-box, .peek-spot, .is-thief, .plane')) return;
      clickCount++;
      if (clickCount === 1) unlockAudio(); // sound can only start from a click, so get ready early
      if (clickCount === 6) new Image().src = 'css/images/mookie.webp'; // get him ready
      if (clickCount >= 10 && mookieFree()) { clickCount = 0; openMookie(); }   // (if he's busy elsewhere, the next click does it)
    });
    mookie.addEventListener('click', function () {
      if (performance.now() - mookieOpenedAt < 1500) return;   // fast clickers can't close him before he has really shown up
      closeMookie();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMookie();
    });
  }

  // The cat sounds are made in the browser too: a hiss (breathy, spitty noise) and a meow (a
  // gliding "m-ee-ow" voice run through moving vowel filters).
  // CAT-SOUNDS-BEGIN
  function noiseBuffer(ctx, seconds) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  function buildHiss(ctx, out, t0) {
    var dur = 1.05;
    var sources = [];
    function noise(seconds) {
      var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, seconds);
      sources.push(n);
      return n;
    }
    // the hiss itself: bright noise, boosted around 5-6 kHz, with the boost wandering a little
    var hiss = noise(dur + 0.1);
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; hp.Q.value = 0.8;
    var air = ctx.createBiquadFilter(); air.type = 'peaking'; air.gain.value = 10; air.Q.value = 0.9;
    air.frequency.setValueAtTime(4800, t0);
    air.frequency.linearRampToValueAtTime(6600, t0 + 0.3);
    air.frequency.linearRampToValueAtTime(5200, t0 + 0.9);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 11000;
    // a rough, breathy "hhh" underneath
    var breath = noise(dur + 0.1);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
    var breathGain = ctx.createGain(); breathGain.gain.value = 0.3;
    // the hiss isn't steady: slow random flutter in the loudness (noise squashed to ~20 Hz)
    var wobbleSrc = noise(dur + 0.1);
    var wobbleLp = ctx.createBiquadFilter(); wobbleLp.type = 'lowpass'; wobbleLp.frequency.value = 22;
    var wobbleAmt = ctx.createGain(); wobbleAmt.gain.value = 1.6;
    var turbulence = ctx.createGain(); turbulence.gain.value = 0.7;
    wobbleSrc.connect(wobbleLp); wobbleLp.connect(wobbleAmt); wobbleAmt.connect(turbulence.gain);
    // loudness: a quick "spit" at the start, then a long breath out
    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(1.5, t0 + 0.025);
    env.gain.exponentialRampToValueAtTime(0.85, t0 + 0.12);
    env.gain.linearRampToValueAtTime(1.0, t0 + 0.45);
    env.gain.linearRampToValueAtTime(0.55, t0 + 0.75);
    env.gain.linearRampToValueAtTime(0.0001, t0 + 0.98); // fades away like a leaking tyre
    hiss.connect(hp); hp.connect(air); air.connect(lp); lp.connect(turbulence);
    breath.connect(bp); bp.connect(breathGain); breathGain.connect(turbulence);
    turbulence.connect(env); env.connect(out);
    // the "spit": a very short click of noise just before the hiss takes over
    var spit = noise(0.05);
    var spitBp = ctx.createBiquadFilter(); spitBp.type = 'bandpass'; spitBp.frequency.value = 3800; spitBp.Q.value = 0.6;
    var spitGain = ctx.createGain();
    spitGain.gain.setValueAtTime(1.4, t0);
    spitGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
    spit.connect(spitBp); spitBp.connect(spitGain); spitGain.connect(out);
    sources.forEach(function (n) { n.start(t0); n.stop(t0 + dur + 0.1); });
    return sources;
  }
  function buildMeow(ctx, out, t0) {
    var dur = 0.85;
    // the voice: a buzzy wave that rises, hangs, then falls away (like a real "mee-yow")
    var o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(430, t0);
    o.frequency.linearRampToValueAtTime(700, t0 + 0.12);
    o.frequency.linearRampToValueAtTime(790, t0 + 0.3);
    o.frequency.linearRampToValueAtTime(650, t0 + 0.55);
    o.frequency.exponentialRampToValueAtTime(400, t0 + dur);
    // a little wobble so it sounds like a throat and not a synth
    var vib = ctx.createOscillator(); vib.frequency.value = 6;
    var vibAmt = ctx.createGain(); vibAmt.gain.value = 14;
    var creak = ctx.createOscillator(); creak.frequency.value = 41;
    var creakAmt = ctx.createGain(); creakAmt.gain.value = 7;
    vib.connect(vibAmt); vibAmt.connect(o.frequency);
    creak.connect(creakAmt); creakAmt.connect(o.frequency);
    var soften = ctx.createBiquadFilter(); soften.type = 'lowpass'; soften.frequency.value = 5200;
    o.connect(soften);
    // breath mixed into the voice
    var air = ctx.createBufferSource(); air.buffer = noiseBuffer(ctx, dur + 0.1);
    var airGain = ctx.createGain(); airGain.gain.value = 0.12;
    air.connect(airGain);
    // vowel filters that move through  m -> ee -> ow -> oo  as the meow goes
    function formant(f, q, level, points) {
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.setValueAtTime(points[0], t0);
      points.forEach(function (hz, i) {
        if (i) bp.frequency.linearRampToValueAtTime(hz, t0 + dur * [0, 0.14, 0.45, 0.72, 1][i]);
      });
      var g = ctx.createGain(); g.gain.value = level;
      soften.connect(bp); airGain.connect(bp);
      bp.connect(g);
      return g;
    }
    var voice = ctx.createGain();
    [
      formant(1, 6,  1.0, [300, 420, 800, 700, 430]),    // first formant: closed, open, closing
      formant(2, 9,  0.7, [1500, 2700, 1250, 1000, 850]), // second: the "ee" sits high, "ow" low
      formant(3, 10, 0.35, [3000, 3300, 2900, 2600, 2400])
    ].forEach(function (g) { g.connect(voice); });
    // loudness: starts quiet and "closed" (the m), opens up, then tails off
    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(0.5, t0 + 0.04);
    env.gain.linearRampToValueAtTime(1.0, t0 + 0.16);
    env.gain.linearRampToValueAtTime(0.85, t0 + 0.5);
    env.gain.linearRampToValueAtTime(0.4, t0 + 0.7);   // a long "yow" tail, not a sudden stop
    env.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    voice.connect(env); env.connect(out);
    var all = [o, vib, creak, air];
    all.forEach(function (n) { n.start(t0); n.stop(t0 + dur + 0.05); });
    return all;
  }
  function buildPurr(ctx, out, t0, dur) {
    // a purr is a low rumble that pulses about 25 times a second
    var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, dur + 0.2);
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.8;
    var body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 190; body.gain.value = 8; body.Q.value = 1;
    var pulse = ctx.createGain(); pulse.gain.value = 0.5;
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 24 + Math.random() * 3;
    var lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.5;
    lfo.connect(lfoAmt); lfoAmt.connect(pulse.gain);
    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(1.0, t0 + Math.min(0.25, dur * 0.25));
    env.gain.setValueAtTime(1.0, t0 + dur - Math.min(0.5, dur * 0.4));
    env.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    n.connect(hp); hp.connect(lp); lp.connect(body); body.connect(pulse); pulse.connect(env); env.connect(out);
    n.start(t0); n.stop(t0 + dur + 0.1); lfo.start(t0); lfo.stop(t0 + dur + 0.1);
    return [n, lfo];
  }
  // CAT-SOUNDS-END
  // Mookie's real voice: three short recordings in /sounds. If one can't play (or can't load) the
  // synthesized version is used instead, so there's always a sound.
  var SAMPLE_FILES = {
    meow:  'sounds/mookie-meow.mp3',
    purr:  'sounds/mookie-purr.mp3',
    chirp: 'sounds/mookie-chirp.mp3'
  };
  var sampleEls = {};
  function sampleEl(name) {
    if (!sampleEls[name]) {
      var a = new Audio(SAMPLE_FILES[name]);
      a.preload = 'auto';
      sampleEls[name] = a;
    }
    return sampleEls[name];
  }
  Object.keys(SAMPLE_FILES).forEach(sampleEl); // start loading them now (they're tiny)
  // plays a copy of the recording (so quick repeats can overlap); returns it, or null
  function playSample(name, volume, fallback) {
    try {
      var el = sampleEl(name);
      if (el.error) { if (fallback) fallback(); return null; }
      var c = el.cloneNode();
      c.volume = volume;
      var started = c.play();
      if (started && started.catch) started.catch(function () { if (fallback) fallback(); });
      return c;
    } catch (err) {
      if (fallback) fallback();
      return null;
    }
  }

  function playCatSound(build, volume) {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var out = ctx.createGain();
      out.gain.value = volume;
      out.connect(ctx.destination);
      var srcs = build(ctx, out, ctx.currentTime + 0.02);
      setTimeout(function () { try { out.disconnect(); } catch (err) {} }, 1500);
      return srcs;
    } catch (err) {}
  }

  // Fun: tap the right arrow key 3 times and a pixel cat runs in along the bottom of the screen.
  // Holding an arrow key keeps him running (he loops round the screen); the left arrow turns him
  // round to run the other way. Let go and he finishes crossing and leaves.
  var runner = document.getElementById('runner');
  if (runner) {
    var rightTaps = 0;
    var tapTimer = null;
    var running = false;
    var runDir = 1;      // 1 = running right, -1 = running left
    var heldDir = 0;     // which arrow key is held down right now (0 = none)
    var runX = 0;
    var runWidth = 0;
    var lastFrame = 0;

    // The footer cat (only there once you've scrolled to the end of the page) and the runner can meet.
    // When the runner gets close he does a startled hop, the footer cat hisses, and then he meows.
    // But if he's already in the air (you pressed the up arrow), he leaps right over the footer cat.
    var footerForRunner = document.querySelector('.last-block');
    var peekBox = document.querySelector('.footer-peek');
    var metFooterCat = false;
    var jumpY = 0;          // how high above the ground he is, in px
    var jumpV = 0;          // how fast he's going up (px per second)
    var leaping = false;    // flying over the footer cat
    var leapHissed = false;
    var crossings = 0;      // times he has run clear across the screen since he was called
    var chirpHold = 0;      // seconds left standing still, chirping at a bird
    var GRAVITY = 2400;
    var JUMP_SPEED = 820;   // a hop about 140px high that takes ~0.7 seconds

    var sayWord = function (text, kind, x, y) {
      var w = document.createElement('div');
      w.className = 'cat-sfx is-' + kind;
      w.setAttribute('aria-hidden', 'true');
      w.textContent = text;
      w.style.left = x + 'px';
      w.style.top = y + 'px';
      document.body.appendChild(w);
      setTimeout(function () { w.remove(); }, 1300);
    };
    var hissFooterCat = function (catBox) {
      footerForRunner.classList.add('is-hissing');
      setTimeout(function () { footerForRunner.classList.remove('is-hissing'); }, 800);
      foundEgg('hissy');
      playCatSound(buildHiss, 0.17);
      sayWord('HSSSS!', 'hiss', catBox.left + catBox.width / 2, catBox.top - 34);
    };
    var meetFooterCat = function (catBox) {
      metFooterCat = true;
      if (jumpY > 12) {                              // in the air: leap over!
        leaping = true;
        leapHissed = false;
        foundEgg('bop');
        sayWord('hup!', 'mew', runX + runWidth / 2, window.innerHeight - runner.offsetHeight - jumpY - 34);
        return;
      }
      runner.classList.add('is-hop');
      setTimeout(function () { runner.classList.remove('is-hop'); }, 500);
      setTimeout(function () { hissFooterCat(peekBox.getBoundingClientRect()); }, 260);
      setTimeout(function () {                       // the meow
        if (!running) return;
        playSample('meow', 1, function () { playCatSound(buildMeow, 0.8); });
        sayWord('mew!', 'mew', runX + runWidth / 2, window.innerHeight - runner.offsetHeight - 34);
      }, 950);
    };
    var checkFooterCat = function () {
      if (!footerForRunner || !peekBox || !footerForRunner.classList.contains('is-peeking')) return;
      var cat = peekBox.getBoundingClientRect();
      if (!cat.width || cat.right < 0 || cat.left > window.innerWidth) return;
      var front = runDir > 0 ? runX + runWidth : runX;
      var gap = runDir > 0 ? cat.left - front : front - cat.right;
      if (!metFooterCat && gap > 0) {
        // jumping anywhere on the approach (about 1.3 cat-lengths out) = he sails over him (Bop);
        // still on the ground when he gets right up close = a startled hop and a hiss
        if (jumpY > 12 && gap <= runWidth * 1.3) meetFooterCat(cat);
        else if (gap <= runWidth * 0.3) meetFooterCat(cat);
      }
      else if (metFooterCat && gap > runWidth * 2) metFooterCat = false; // looped round: ready to meet again
    };
    // If the bird flies close while he's running on the ground, he stops, stares and chirps at it,
    // then carries on.
    var checkBird = function () {
      if (!birdActive || birdChirped || chirpHold > 0 || jumpY > 3 || leaping || runner.classList.contains('is-hop')) return;
      var runMid = runX + runWidth / 2;
      var birdMid = birdX + birdW / 2;
      if (runMid < 0 || runMid > window.innerWidth || birdMid < 0 || birdMid > window.innerWidth) return; // both must be on screen
      if (Math.abs(runMid - birdMid) > Math.max(260, runWidth * 0.9)) return;
      birdChirped = true;
      chirpHold = 1.5;
      runner.classList.add('is-watching');
      playSample('chirp', 1);
      foundEgg('chirp');
      sayWord('chrrp!', 'mew', runX + runWidth / 2, window.innerHeight - runner.offsetHeight - 34);
    };
    // up/down movement: a jump, or a glide over the footer cat's head
    var stepJump = function (dt) {
      if (leaping && peekBox) {
        var cat = peekBox.getBoundingClientRect();
        var clearY = window.innerHeight - cat.top + 10;          // just above the footer cat's ears
        jumpV = 0;
        jumpY += (clearY - jumpY) * Math.min(1, 9 * dt);
        var centre = runX + runWidth / 2;
        var catCentre = cat.left + cat.width / 2;
        if (!leapHissed && (runDir > 0 ? centre >= catCentre : centre <= catCentre)) {
          leapHissed = true;                                     // the footer cat hisses as he flies over
          hissFooterCat(cat);
        }
        var back = runDir > 0 ? runX : runX + runWidth;
        if (runDir > 0 ? back > cat.right + 12 : back < cat.left - 12) leaping = false;
      } else if (jumpY > 0 || jumpV > 0) {
        jumpV -= GRAVITY * dt;
        jumpY += jumpV * dt;
        if (jumpY <= 0) { jumpY = 0; jumpV = 0; }
      }
      runner.classList.toggle('is-airborne', jumpY > 3);
      runner.style.translate = jumpY > 0.5 ? '0 ' + (-jumpY).toFixed(1) + 'px' : '';
    };

    var runnerTick = function (now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      if (toBox && jumpY === 0 && !leaping && !runner.classList.contains('is-hop')) {
        // the box was clicked: hand him over (he stops listening to the arrow keys and heads for it)
        var go = toBox;
        toBox = null;
        running = false;
        chirpHold = 0;
        runner.classList.remove('is-watching');
        runner.hidden = true;
        mookieAct = toBoxAct;
        go(runX, runWidth, runDir);
        return;
      }
      var still = chirpHold > 0;           // stopped to chirp at a passing bird
      if (still) {
        chirpHold -= dt;
        if (chirpHold <= 0) runner.classList.remove('is-watching');
      }
      runX += still ? 0 : runDir * runWidth * 1.5 * dt; // about one and a half cat-lengths per second
      var screenW = window.innerWidth;
      if ((runDir > 0 && runX > screenW) || (runDir < 0 && runX < -runWidth)) {
        if (++crossings >= 3) foundEgg('marathon');
      }
      if (runDir > 0 && runX > screenW) {
        if (heldDir === 1 || toBox) { runX = -runWidth; } else { stopRunner(); return; }
      } else if (runDir < 0 && runX < -runWidth) {
        if (heldDir === -1 || toBox) { runX = screenW; } else { stopRunner(); return; }
      }
      runner.style.transform = 'translateX(' + runX.toFixed(1) + 'px)';
      checkFooterCat();
      checkBird();
      stepJump(dt);
      requestAnimationFrame(runnerTick);
    };
    var toBox = null;
    var toBoxAct = 'box';
    runnerGoToBox = function (go, act) { toBox = go; toBoxAct = act || 'box'; };   // (the box, or the motorbike)
    var turnRunner = function (dir) {
      runDir = dir;
      runner.classList.toggle('is-left', dir < 0);
    };
    var startRunner = function () {
      if (!claimMookie('runner')) return;
      running = true;
      toBox = null;
      metFooterCat = false;
      jumpY = 0; jumpV = 0; leaping = false; chirpHold = 0; crossings = 0;
      runner.classList.remove('is-watching');
      runner.style.translate = '';
      runner.classList.remove('is-airborne');
      runner.hidden = false;
      runWidth = runner.offsetWidth;
      turnRunner(1);
      runX = -runWidth;
      runner.style.transform = 'translateX(' + runX + 'px)';
      lastFrame = performance.now();
      requestAnimationFrame(runnerTick);
    };
    var stopRunner = function () {
      running = false;
      releaseMookie('runner');
      leaping = false;
      chirpHold = 0;
      runner.classList.remove('is-watching');
      runner.hidden = true;
    };

    window.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (toBox) return;                      // he's off to the box and not taking orders
      if (e.key === 'ArrowUp' && running) {   // jump (and don't scroll the page while he's out)
        e.preventDefault();
        if (!e.repeat && jumpY === 0 && !runner.classList.contains('is-hop')) jumpV = JUMP_SPEED;
        return;
      }
      var dir = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!dir) return;
      unlockAudio(); // a key press counts as the "click" browsers need before they allow sound
      if (running) {
        heldDir = dir;
        turnRunner(dir);
        return;
      }
      if (dir !== 1 || e.repeat) return; // only fresh right-arrow taps call him
      rightTaps++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () { rightTaps = 0; }, 1400);
      if (rightTaps >= 3) {
        rightTaps = 0;
        heldDir = 1;
        startRunner();
      }
    });
    window.addEventListener('keyup', function (e) {
      var dir = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (dir && heldDir === dir) heldDir = 0;
    });
    window.addEventListener('blur', function () { heldDir = 0; }); // key-up can get lost if you switch windows
  }

  // Fun: press and hold (mouse button or finger) without moving.
  //   2 seconds         -> a bird flies by (see below)
  //   Shift + hold (mouse), or 4 seconds (finger) -> a red laser dot appears under the pointer and
  //                        Mookie (seen from above this time) chases it around until you let go.
  // When you let go he pounces, then trots off the nearest edge of the screen.
  var laser = document.getElementById('laser');
  var chaser = document.getElementById('chaser');
  var pressing = false;
  var pressType = 'mouse';
  var birdTimer = null;
  var laserTimer = null;
  var swallowClick = false;
  var laserOn = false;
  var pointerX = 0;
  var pointerY = 0;
  var pressX = 0;
  var pressY = 0;
  var chase = null;   // the chase state while Mookie is out on the screen

  function isInteractive(t) {
    return !!(t && t.closest && t.closest('a, button, #mookie, .footer-cat, .mookie-box, .peek-spot, .is-thief, .plane, input, textarea, select'));
  }
  function cancelPress() { clearTimeout(birdTimer); clearTimeout(laserTimer); }
  function mookieIsOpen() { return typeof mookieOpen !== 'undefined' && mookieOpen; }

  function startChase() {
    var w = chaser.offsetWidth || 72;
    var h = chaser.offsetHeight || 96;
    if (chase) { chase.leaving = false; return; }
    var sx, sy;
    if (typeof running !== 'undefined' && running) {      // he was running along the bottom: carry on from there
      sx = runX + runWidth / 2;
      sy = window.innerHeight - 70;
      stopRunner();
    } else {                                              // otherwise he pops up from just below the screen
      sx = Math.max(40, Math.min(window.innerWidth - 40, pointerX));
      sy = window.innerHeight + h;
    }
    mookieAct = 'laser';
    chase = { x: sx, y: sy, angle: 0, w: w, h: h, leaving: false, idle: false, exitX: 0, exitY: 0, last: performance.now() };
    chaser.hidden = false;
    chaser.classList.remove('is-idle');
    chaser.style.translate = (sx - w / 2) + 'px ' + (sy - h / 2) + 'px';
    chaser.style.rotate = '0deg';
    requestAnimationFrame(chaseTick);
  }
  function chaseTick(now) {
    if (!chase) return;
    var c = chase;
    var dt = Math.min(0.05, (now - c.last) / 1000);
    c.last = now;
    var tx = c.leaving ? c.exitX : pointerX;
    var ty = c.leaving ? c.exitY : pointerY;
    var dx = tx - c.x;
    var dy = ty - c.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var stop = c.leaving ? 0 : 22;
    if (dist > stop) {
      var maxV = Math.max(320, window.innerWidth * 0.32);
      var speed = c.leaving ? maxV * 0.8 : Math.min(maxV, 70 + dist * 4.5);
      var step = Math.min(dist, speed * dt);
      c.x += dx / dist * step;
      c.y += dy / dist * step;
      // face the way he's going, in 45-degree steps (and don't flip-flop near the boundary)
      var deg = Math.atan2(dx, -dy) * 180 / Math.PI;
      var diff = ((deg - c.angle) % 360 + 540) % 360 - 180;
      if (Math.abs(diff) > 32) c.angle += Math.round(diff / 45) * 45;
      if (c.idle) { c.idle = false; chaser.classList.remove('is-idle', 'is-pounce'); }
    } else if (!c.idle && !c.leaving) {
      c.idle = true;                                      // caught up with the dot: stop, and pounce
      chaser.classList.add('is-idle');
      chaser.classList.remove('is-pounce');
      void chaser.offsetWidth;
      chaser.classList.add('is-pounce');
    }
    chaser.style.translate = (c.x - c.w / 2).toFixed(1) + 'px ' + (c.y - c.h / 2).toFixed(1) + 'px';
    chaser.style.rotate = c.angle + 'deg';
    if (c.leaving && (c.x < -c.w || c.x > window.innerWidth + c.w || c.y < -c.h || c.y > window.innerHeight + c.h)) {
      chaser.hidden = true;
      chaser.classList.remove('is-idle', 'is-pounce');
      chase = null;
      releaseMookie('laser');
      return;
    }
    requestAnimationFrame(chaseTick);
  }
  function startLaser() {
    if (laserOn || mookieIsOpen() || !laser || !chaser) return;
    if (mookieAct && mookieAct !== 'runner' && mookieAct !== 'laser') return;   // busy with something else
    if (mookieAct === 'runner' && toBox) return;                                // he's on his way to the box
    laserOn = true;
    foundEgg('laser');
    swallowClick = true;
    cancelPress();
    laser.hidden = false;
    laser.style.translate = pointerX + 'px ' + pointerY + 'px';
    if (typeof unlockAudio === 'function') unlockAudio();
    startChase();
  }
  function endLaser() {
    if (!laserOn) return;
    laserOn = false;
    laser.hidden = true;
    if (chase) {
      var c = chase;
      c.leaving = true;
      var w = window.innerWidth, h = window.innerHeight;
      var edges = [[c.x, 0, -c.w - 20, c.y], [w - c.x, 1, w + c.w + 20, c.y], [c.y, 2, c.x, -c.h - 20], [h - c.y, 3, c.x, h + c.h + 20]];
      edges.sort(function (a, b) { return a[0] - b[0]; });
      c.exitX = edges[0][2];
      c.exitY = edges[0][3];
      chaser.classList.remove('is-idle');
      if (typeof sayWord === 'function' && c.y < h && c.y > 0) sayWord('mrrp!', 'mew', c.x, Math.max(30, c.y - c.h / 2 - 10));
    }
  }

  document.addEventListener('mousedown', function (e) {   // shift+click would otherwise select text
    if (e.shiftKey && !isInteractive(e.target)) e.preventDefault();
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || isInteractive(e.target) || mookieIsOpen()) return;
    pressing = true;
    pressType = e.pointerType || 'mouse';
    swallowClick = false;
    pointerX = pressX = e.clientX;
    pointerY = pressY = e.clientY;
    cancelPress();
    if (pressType === 'mouse' && e.shiftKey) {
      startLaser();
    } else {
      birdTimer = setTimeout(function () { swallowClick = true; flyBird(); }, 2000);
      if (pressType !== 'mouse') laserTimer = setTimeout(startLaser, 4000);
    }
  });
  document.addEventListener('pointermove', function (e) {
    if (!pressing) return;
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (laserOn) {
      laser.style.translate = pointerX + 'px ' + pointerY + 'px';
    } else if (Math.abs(pointerX - pressX) > 14 || Math.abs(pointerY - pressY) > 14) {
      cancelPress();   // moved too much: not a hold
    }
  });
  function releasePress() {
    pressing = false;
    cancelPress();
    endLaser();
    setTimeout(function () { swallowClick = false; }, 120);
  }
  document.addEventListener('pointerup', releasePress);
  document.addEventListener('pointercancel', releasePress);
  document.addEventListener('click', function (e) {       // the release after a hold isn't a real click
    if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('contextmenu', function (e) {  // a long press on a phone would open a menu
    if (pressing && pressType !== 'mouse') e.preventDefault();
  });
  document.addEventListener('touchmove', function (e) {    // while the laser is on, the finger steers it, not the page
    if (laserOn) e.preventDefault();
  }, { passive: false });

  // Fun: after 10 colour changes a pixel rainbow draws itself in an arc over the big cat in the
  // middle of the screen, and then pixel candies rain down from the top and bounce on the "floor".
  var rainbowBusy = false;
  var CANDY_COLORS = [['#e0262e', '#9c1218'], ['#f58a1f', '#b0560a'], ['#f7d117', '#b69a05'], ['#3ba935', '#237320'], ['#7a47b8', '#4c2480']];
  var CANDY_URLS = null;
  function candyUrls() {
    if (CANDY_URLS) return CANDY_URLS;
    var shape = ['..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..'];
    CANDY_URLS = CANDY_COLORS.map(function (pair) {
      var c = document.createElement('canvas');
      c.width = 7; c.height = 7;
      var g = c.getContext('2d');
      shape.forEach(function (row, y) {
        for (var x = 0; x < 7; x++) {
          if (row[x] !== 'X') continue;
          g.fillStyle = (x + y >= 8) ? pair[1] : pair[0];
          g.fillRect(x, y, 1, 1);
        }
      });
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(2, 1, 1, 1); g.fillRect(1, 2, 1, 1);
      return c.toDataURL();
    });
    return CANDY_URLS;
  }
  function rainbowAndCandy() {
    if (rainbowBusy) return;
    rainbowBusy = true;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    // the arc, drawn as chunky pixels on a tiny canvas that is then scaled up
    var R = Math.min(vh * 0.52, vw * 0.44);
    var u = Math.max(5, Math.round(R / 34));                   // size of one rainbow "pixel"
    var Rc = Math.floor(R / u);                                // outer radius in pixels
    var band = Math.max(2, Math.round(Rc / 16));               // thickness of each colour band
    var legs = Math.round(Rc * 0.25);                           // the ends run straight down a bit
    var cols = Rc * 2 + 1;
    var rows = Rc + legs + 1;
    var colors = ['#e8262f', '#f7861e', '#f9d614', '#3fb14a', '#2b7de0', '#7b3fb4'];
    var cv = document.createElement('canvas');
    cv.width = cols; cv.height = rows;
    var g = cv.getContext('2d');
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var dx = x - Rc;
        var dy = Rc - y;
        var d = dy >= 0 ? Math.sqrt(dx * dx + dy * dy) : Math.abs(dx);
        var k = Math.floor((Rc + 0.5 - d) / band);
        if (k >= 0 && k < colors.length) { g.fillStyle = colors[k]; g.fillRect(x, y, 1, 1); }
      }
    }
    cv.className = 'pixel-rainbow';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.width = cols * u + 'px';
    cv.style.height = rows * u + 'px';
    cv.style.left = (vw / 2 - cols * u / 2) + 'px';
    cv.style.top = (vh * 0.68 - Rc * u) + 'px';
    document.body.appendChild(cv);
    // then the candy
    var urls = candyUrls();
    var rain = document.createElement('div');
    rain.className = 'candy-rain';
    rain.setAttribute('aria-hidden', 'true');
    var size = vw < 700 ? 28 : 35;
    for (var i = 0; i < 70; i++) {
      var c = document.createElement('div');
      c.className = 'candy';
      c.style.backgroundImage = 'url(' + urls[i % urls.length] + ')';
      c.style.setProperty('--x', (Math.random() * 96 + 1).toFixed(1) + '%');
      c.style.setProperty('--floor', (vh - size - Math.random() * 40).toFixed(0) + 'px');
      c.style.setProperty('--spin', (Math.random() * 540 - 270).toFixed(0) + 'deg');
      c.style.setProperty('--dur', (1.6 + Math.random() * 1.4).toFixed(2) + 's');
      c.style.setProperty('--delay', (1.8 + Math.random() * 3.2).toFixed(2) + 's');
      c.style.width = c.style.height = size + 'px';
      rain.appendChild(c);
    }
    document.body.appendChild(rain);
    setTimeout(function () { cv.remove(); }, 8500);
    setTimeout(function () {
      rain.remove();
      rainbowBusy = false;
      foundEgg('rainbow');   // the notepad waits until the rainbow and candy are gone, so it can't block them
    }, 11500);
  }

  // Fun: a pixel bird flies across the whole page in a gentle swooping wave. Press and hold anywhere for two seconds
  // to call him (he also drops by on his own, now and then). If the running cat is out on the ground, he
  // stops and chirps at the bird, then runs on. Hold the right arrow to keep him looping round
  // the screen so he's there when the bird arrives.
  var bird = document.getElementById('bird');
  var birdActive = false;
  var birdChirped = false;
  var birdX = -9999;
  var birdW = 0;
  var birdState = 'idle';   // 'fly', 'stunned' (just been shot), 'fall'
  var birdY = 0;
  var birdHit = null;       // set while a bird is in the air: call it when a pellet lands
  // a harsh two-part "caw"
  function buildCaw(ctx, out, t0) {
    var all = [];
    [0, 0.2].forEach(function (off) {
      var t = t0 + off;
      var o = ctx.createOscillator();
      var o2 = ctx.createOscillator();
      var bp = ctx.createBiquadFilter();
      var gn = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      o.frequency.setValueAtTime(560, t);
      o.frequency.exponentialRampToValueAtTime(330, t + 0.17);
      o2.frequency.setValueAtTime(842, t);
      o2.frequency.exponentialRampToValueAtTime(495, t + 0.17);
      bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 2.5;
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(0.7, t + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      o.connect(bp); o2.connect(bp); bp.connect(gn); gn.connect(out);
      o.start(t); o2.start(t); o.stop(t + 0.2); o2.stop(t + 0.2);
      all.push(o, o2);
    });
    return all;
  }
  function flyBird() {
    if (!bird || birdActive) return;
    birdActive = true;
    birdChirped = false;
    birdState = 'fly';
    foundEgg('flyby');
    bird.hidden = false;
    bird.classList.remove('is-hit');
    bird.style.rotate = '';
    birdW = bird.offsetWidth;
    var birdH = bird.offsetHeight;
    var screenW = window.innerWidth;
    var screenH = window.innerHeight;
    var dir = Math.random() < 0.5 ? 1 : -1;               // 1 = flying right (the picture faces left)
    bird.classList.toggle('is-right', dir > 0);
    var travel = screenW + birdW;
    var duration = Math.min(9.5, Math.max(5, travel / 240));
    var baseY = screenH * (0.16 + Math.random() * 0.14);
    var swoop = 45 + Math.random() * 55;                   // how tall the waves are
    var waves = 1.4 + Math.random() * 1.2;                 // how many waves across the screen
    var start = null;
    var last = null;
    var stunLeft = 0, vy = 0, drift = 0, spin = 0, ang = 0;
    var finish = function () {
      birdActive = false;
      birdState = 'idle';
      birdHit = null;
      birdX = -9999;
      bird.hidden = true;
      bird.classList.remove('is-hit');
      bird.style.rotate = '';
    };
    // a bullet got him: he caws, freezes in the air for a moment, then drops
    birdHit = function () {
      if (birdState !== 'fly') return false;
      birdState = 'stunned';
      stunLeft = 0.5;
      birdChirped = true;                                  // Mookie's chirp is off the table now
      bird.classList.add('is-hit');
      playCatSound(buildCaw, 0.12);
      if (typeof sayWord === 'function') sayWord('CAW!', 'hiss', birdX + birdW / 2, Math.max(30, birdY - 16));
      foundEgg('kraven');
      return true;
    };
    var frame = function (now) {
      if (start === null) { start = now; last = now; }
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (birdState === 'fly') {
        var p = (now - start) / 1000 / duration;
        if (p >= 1) { finish(); return; }
        birdX = dir > 0 ? -birdW + p * travel : screenW - p * travel;
        // a smooth wave, and he dips a bit lower through the middle of the page
        birdY = baseY + swoop * Math.sin(p * waves * 2 * Math.PI) + Math.sin(p * Math.PI) * screenH * 0.12;
        bird.style.translate = birdX.toFixed(1) + 'px ' + birdY.toFixed(1) + 'px';
      } else if (birdState === 'stunned') {
        stunLeft -= dt;
        var jx = (Math.random() - 0.5) * 8;                // a little shudder
        bird.style.translate = (birdX + jx).toFixed(1) + 'px ' + birdY.toFixed(1) + 'px';
        if (stunLeft <= 0) {
          birdState = 'fall';
          vy = -140;
          drift = dir * 50;
          spin = (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 200);
        }
      } else {
        vy += 1900 * dt;
        birdY += vy * dt;
        birdX += drift * dt;
        ang += spin * dt;
        bird.style.rotate = ang.toFixed(0) + 'deg';
        bird.style.translate = birdX.toFixed(1) + 'px ' + birdY.toFixed(1) + 'px';
        if (birdY > screenH + birdH) { finish(); return; }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  // now and then a bird just drops by, once per visit at most, a minute or two after you arrive
  if (bird && !reduceMotion) {
    setTimeout(function () {
      if (Math.random() < 0.4 && !document.hidden && !(typeof mookieOpen !== 'undefined' && mookieOpen)) flyBird();
    }, 60000 + Math.random() * 90000);
  }

  // Fun: the Konami code (up up down down left right left right B A) sends in Commando Mookie:
  // a cat in a blue bandana, carrying a big rifle, who runs across the bottom of the screen
  // firing a five-way spread of glowing pellets, then trots off the far side.
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var konamiAt = 0;
  var konamiTimer = null;
  var partyOn = false;

  var commando = document.getElementById('commando');
  var COMMANDO_MUZZLES = [[171, 75], [171, 71], [175, 71], [175, 71], [175, 75], [171, 75]];   // where the rifle's end is in each of the 6 running frames
  var PELLET_URL = null;
  function pelletUrl() {
    if (PELLET_URL) return PELLET_URL;
    var c = document.createElement('canvas');
    c.width = 5; c.height = 5;
    var g = c.getContext('2d');
    var rows = ['.ggg.', 'ggwgg', 'gwwwg', 'ggwgg', '.ggg.'];
    rows.forEach(function (row, y) {
      for (var x = 0; x < 5; x++) {
        if (row[x] === 'w') { g.fillStyle = '#fffbe0'; g.fillRect(x, y, 1, 1); }
        else if (row[x] === 'g') { g.fillStyle = (x + y) % 2 ? '#5df2c0' : '#2fd6a4'; g.fillRect(x, y, 1, 1); }
      }
    });
    PELLET_URL = c.toDataURL();
    return PELLET_URL;
  }
  // a short synthesized "pew" for each burst of fire
  function buildPew(ctx, out, t0) {
    var o = ctx.createOscillator();
    var gn = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1100, t0);
    o.frequency.exponentialRampToValueAtTime(180, t0 + 0.11);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(0.5, t0 + 0.005);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    o.connect(gn); gn.connect(out);
    o.start(t0); o.stop(t0 + 0.15);
    return [o];
  }
  function startParty() {
    if (partyOn || !commando || !claimMookie('commando')) return;
    partyOn = true;
    var sprite = commando.firstElementChild;
    commando.hidden = false;
    var scale = commando.offsetWidth / 192;
    var cw = commando.offsetWidth;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var top = vh - commando.offsetHeight;
    var duration = 7.5;                                    // seconds to cross the screen
    var speed = (vw + cw) / duration;
    var x = -cw;
    var start = performance.now();
    var last = start;
    var nextShot = start + 700;
    var pellets = [];
    var pelletSize = Math.max(18, Math.round(scale * 12));
    var ANGLES = [-44, -22, 0, 22, 44];                   // the fan: two up, one straight, two down
    var fire = function (frame) {
      var m = COMMANDO_MUZZLES[frame];
      var ox = x + m[0] * scale;
      var oy = top + m[1] * scale;
      ANGLES.forEach(function (deg) {
        var rad = deg * Math.PI / 180;
        var el = document.createElement('div');
        el.className = 'pellet';
        el.style.width = el.style.height = pelletSize + 'px';
        el.style.backgroundImage = 'url(' + pelletUrl() + ')';
        document.body.appendChild(el);
        pellets.push({ el: el, x: ox, y: oy, vx: Math.cos(rad) * 980, vy: Math.sin(rad) * 980 });
      });
      playCatSound(buildPew, 0.09);
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      x += speed * dt;
      var frame = Math.floor((now - start) / 120) % 6;
      sprite.style.backgroundPositionX = (-frame * 192 * scale) + 'px';
      commando.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
      if (now >= nextShot && x > -cw * 0.3 && x < vw - cw * 0.5) { fire(frame); nextShot = now + 430; }
      for (var i = pellets.length - 1; i >= 0; i--) {
        var p = pellets[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (birdState === 'fly' && birdHit && p.x > birdX - 6 && p.x < birdX + birdW + 6 && p.y > birdY - 6 && p.y < birdY + bird.offsetHeight + 6) {
          if (birdHit()) { p.el.remove(); pellets.splice(i, 1); continue; }
        }
        if (p.x < -40 || p.x > vw + 40 || p.y < -40 || p.y > vh + 40) {
          p.el.remove();
          pellets.splice(i, 1);
        } else {
          p.el.style.transform = 'translate(' + (p.x - pelletSize / 2).toFixed(1) + 'px,' + (p.y - pelletSize / 2).toFixed(1) + 'px)';
        }
      }
      if (x > vw && !pellets.length) {
        commando.hidden = true;
        partyOn = false;
        releaseMookie('commando');
        return;
      }
      requestAnimationFrame(tick);
    };
    commando.style.transform = 'translateX(' + x + 'px)';
    requestAnimationFrame(tick);
  }

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey && e.key.length > 1) return;
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[konamiAt]) {
      konamiAt++;
      clearTimeout(konamiTimer);
      konamiTimer = setTimeout(function () { konamiAt = 0; }, 4000);
      if (konamiAt === KONAMI.length) {
        konamiAt = 0;
        unlockAudio(); // so the sound effects are allowed to play
        foundEgg('konami');
        startParty();
      }
    } else {
      konamiAt = key === KONAMI[0] ? 1 : 0;
    }
  });

  // The finale: once every easter egg on the notepad is crossed off, the screen goes dark like
  // space with pixel stars across the top, and a pixel rocket launches from the bottom with Mookie
  // looking out of the porthole. It rumbles on the pad in pixel smoke, blasts off the top, and then
  // "Houston, we have a Mookie" flashes up before space fades away again. Not on the list itself.
  var ROCKET_ROWS = [
    '............krk............',
    '..........krrrRRk..........',
    '..........krrrRRk..........',
    '.........krrrrrRRk.........',
    '.........koorrrRRk.........',
    '........koorrrrrRRk........',
    '........koorrrrrRRk........',
    '.......koorrrrrrrRRk.......',
    '.......koorrrrrrrRRk.......',
    '......koorrrrrrrrrRRk......',
    '......koorrrrrrrrrRRk......',
    '......koorrrrrrrrrRRk......',
    '.....koorrrrrrrrrrrRRk.....',
    '.....koorrrrrrrrrrrRRk.....',
    '.....koorrrrrrrrrrrRRk.....',
    '....koorrrrrrrrrrrrrRRk....',
    '....koorrrrrrrrrrrrrRRk....',
    '....kkkkkkkkkkkkkkkkkkk....',
    '....kwswwwwwwwwwwwwssSk....',
    '....kwsSwwwwwwwwwwwSsSk....',
    '....kwswwwwwwYwwwwwssSk....',
    '....kwswwwYkkkkkYwwssSk....',
    '....kwswYkkgggggkkYssSk....',
    '....kwsYkdgggggggdkysSk....',
    '....kwskgddgggggdhhksSk....',
    '....kwYkgdmdgggdmdhkySk....',
    '....kwkggdmcccccmdggkSk....',
    '....kwkgccmmmmmmmccgkSk....',
    '....kYkgcceemmmeeccgkyk....',
    '....kwkgccmmmmmmmccgkSk....',
    '....kwkggcmmmnmmmcggkSk....',
    '....kwYkgccmmmmmccgkySk....',
    '....kwskggccmmmccggksSk....',
    '....kwsYkggcccccggkysSk....',
    '....kwswykkgggggkkyssSk....',
    '....kwswwwykkkkkywwssSk....',
    '....kwswwwwwwywwwwwssSk....',
    '...kkwswwwwwwwwwwwwssSkk...',
    '...kkwsSwwwwwwwwwwwSsSkk...',
    '...kkwswwwwwwwwwwwwssSkk...',
    '..krkwswwwwwwwwwwwwssSkRk..',
    '..krkwswwwwwwwwwwwwssSkRk..',
    '..krkrrrrrrrrrrrrrrRRRkRk..',
    '.krrkrrrrrrrrrrrrrrRRRkRRk.',
    '.krrkwswwwwwwwwwwwwssSkRRk.',
    '.krrkwswwwwwwwwwwwwssSkRRk.',
    'krrrkwswwwwwwwwwwwwssSkRRRk',
    'krrrkwswwwwwwwwwwwwssSkRRRk',
    'krrrkkkkkkkkkkkkkkkkkkkRRRk',
    'kkkk....kYYYYyyyyyk....kkkk',
    '........kYYYYyyyyyk........',
    '.......kYYYYYyyyyyyk.......',
    '.......kYYYYYyyyyyyk.......',
    '.......kkkkkkkkkkkkk.......'
  ];
  var ROCKET_PAL = { k: '#1b130c', w: '#f2efe8', s: '#c9c3b8', S: '#9a948a', r: '#e0383e', R: '#a2202c', o: '#ff8a3d', g: '#a9e1f2', h: '#ffffff', y: '#586070', Y: '#969eb0', c: '#c0b19a', m: '#816d52', d: '#422907', e: '#6fd0ea', n: '#1e120a' };
  // three flame frames, swapped quickly so the exhaust flickers (w white-hot, y yellow, o orange, r red)
  var FLAME_FRAMES = [
    ['.oyywwwyyo.', '.oyywwwyyo.', '.ooyywyyoo.', '..oyywyyo..', '..ooyyyoo..', '..roooyor..', '...rooor...', '...rroor...', '....ror....', '....rr.....', '.....r.....'],
    ['.oyywwwyyo.', '.oyywwwyyo.', '.ooyywwyoo.', '.roywwyyor.', '..ooyyyyo..', '..rooyyoo..', '...rooyor..', '...roooor..', '....rooo...', '....rror...', '.....rr....', '.....r.....', '......r....'],
    ['.oyywwwyyo.', '.oyyywwyyo.', '.ooyywyyoo.', '..oyyyyyo..', '..rooyyor..', '...rooor...', '...rroo....', '....ror....', '....r......']
  ];
  var FLAME_PAL = { w: '#fff6c2', y: '#ffd23f', o: '#ff8a1f', r: '#e8402a' };
  function pixelUrl(rows, pal, w, h) {
    var c = document.createElement('canvas');
    c.width = w || rows[0].length; c.height = h || rows.length;
    var g = c.getContext('2d');
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (pal[row[x]]) { g.fillStyle = pal[row[x]]; g.fillRect(x, y, 1, 1); }
      }
    });
    return c.toDataURL();
  }
  // a round pixel puff of smoke: light on the top left, shaded on the bottom right
  function puffUrl(r, light, mid, dark) {
    var n = r * 2 + 1, rows = [];
    for (var y = 0; y < n; y++) {
      var row = '';
      for (var x = 0; x < n; x++) {
        var dx = x - r, dy = y - r;
        if (dx * dx + dy * dy > r * r + r * 0.6) { row += '.'; continue; }
        var shade = dx + dy;
        row += shade < -r * 0.6 ? 'l' : shade > r * 0.7 ? 'd' : 'm';
      }
      rows.push(row);
    }
    return pixelUrl(rows, { l: light, m: mid, d: dark });
  }
  var rocketArt = null;
  function rocketImages() {
    if (rocketArt) return rocketArt;
    rocketArt = {
      body: pixelUrl(ROCKET_ROWS, ROCKET_PAL),
      flames: FLAME_FRAMES.map(function (f) { return pixelUrl(f, FLAME_PAL, 11, 13); }),
      puffs: [
        puffUrl(2, '#ffffff', '#e4e1db', '#bdb8b0'),
        puffUrl(3, '#ffffff', '#e4e1db', '#bdb8b0'),
        puffUrl(4, '#f4f2ee', '#d3cfc8', '#a9a49c'),
        puffUrl(3, '#c9c5be', '#a39e96', '#7f7a73')
      ]
    };
    return rocketArt;
  }
  // the engine: a low rumble of filtered noise that swells at lift-off and fades as it climbs away
  function rocketRumble(seconds) {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var t0 = ctx.currentTime + 0.02;
      var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, seconds + 0.2);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(180, t0);
      lp.frequency.linearRampToValueAtTime(420, t0 + 1.0);
      lp.frequency.linearRampToValueAtTime(900, t0 + 1.4);
      lp.frequency.exponentialRampToValueAtTime(150, t0 + seconds);
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.35, t0 + 0.3);
      gn.gain.setValueAtTime(0.35, t0 + 0.9);
      gn.gain.exponentialRampToValueAtTime(0.8, t0 + 1.15);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      n.connect(lp); lp.connect(gn); gn.connect(ctx.destination);
      n.start(t0); n.stop(t0 + seconds + 0.1);
    } catch (err) {}
  }
  var rocketFlying = false;
  function launchRocket(onGone) {
    if (rocketFlying) return;
    rocketFlying = true;
    var art = rocketImages();
    var px = window.innerWidth <= 700 ? 3 : 5;             // size of one rocket pixel on screen
    var rw = 27 * px, rh = ROCKET_ROWS.length * px;
    var fw = 11 * px, fh = 13 * px;
    var vw = window.innerWidth, vh = window.innerHeight;
    var x = Math.round(vw * (0.25 + Math.random() * 0.5) - rw / 2);
    var padY = vh - rh;                                     // sitting on the bottom edge
    var rocket = document.createElement('div');
    rocket.className = 'rocket';
    rocket.setAttribute('aria-hidden', 'true');
    rocket.style.width = rw + 'px';
    rocket.style.height = (rh + fh) + 'px';
    var flame = document.createElement('div');
    flame.className = 'rocket-flame';
    flame.style.width = fw + 'px';
    flame.style.height = fh + 'px';
    flame.style.left = (8 * px) + 'px';
    flame.style.top = (rh - px) + 'px';
    var body = document.createElement('div');
    body.className = 'rocket-body';
    body.style.width = rw + 'px';
    body.style.height = rh + 'px';
    body.style.backgroundImage = 'url(' + art.body + ')';
    rocket.appendChild(flame);
    rocket.appendChild(body);
    document.body.appendChild(rocket);

    function puff(cx, cy, dx, dy, life, big) {
      var kind = big ? 1 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 4);
      var size = [5, 7, 9, 7][kind] * px;
      var p = document.createElement('div');
      p.className = 'rocket-puff';
      p.setAttribute('aria-hidden', 'true');
      p.style.width = p.style.height = size + 'px';
      p.style.left = Math.round(cx - size / 2) + 'px';
      p.style.top = Math.round(cy - size / 2) + 'px';
      p.style.backgroundImage = 'url(' + art.puffs[kind] + ')';
      p.style.setProperty('--dx', Math.round(dx) + 'px');
      p.style.setProperty('--dy', Math.round(dy) + 'px');
      p.style.setProperty('--grow', (1.4 + Math.random() * 0.9).toFixed(2));
      p.style.animationDuration = life + 'ms';
      document.body.appendChild(p);
      setTimeout(function () { p.remove(); }, life);
    }

    var IGNITE = 1100;                                      // ms of rumbling on the pad before lift-off
    var start = performance.now();
    var lastPuff = 0;
    var y = padY, vy = 0;
    rocketRumble(4.2);
    function tick(now) {
      var t = now - start;
      var frame = Math.floor(t / 70) % 3;
      flame.style.backgroundImage = 'url(' + art.flames[frame] + ')';
      var nozzleX = x + rw / 2;
      var nozzleY = y + rh + px * 2;
      var shake = 0;
      if (t < IGNITE) {
        // on the pad: shaking, flame growing, smoke billowing out sideways along the ground
        shake = (Math.random() < 0.5 ? -1 : 1) * (t > IGNITE * 0.4 ? px : 0);
        flame.style.transform = 'scaleY(' + (0.25 + 0.75 * t / IGNITE).toFixed(2) + ')';
        if (now - lastPuff > 45) {
          lastPuff = now;
          var side = Math.random() < 0.5 ? -1 : 1;
          puff(nozzleX + side * Math.random() * rw * 0.3, vh - px * 3, side * (60 + Math.random() * vw * 0.18), -(10 + Math.random() * 50), 1500 + Math.random() * 900, true);
        }
      } else {
        // lift-off: speeds up all the way to the top, dropping a trail of puffs behind it
        var dt = Math.min(0.05, (now - (tick.last || now)) / 1000);
        vy += vh * 1.1 * dt;
        y -= vy * dt;
        flame.style.transform = 'scaleY(' + (1 + Math.random() * 0.25).toFixed(2) + ')';
        if (now - lastPuff > 30 && y + rh > -fh) {
          lastPuff = now;
          puff(nozzleX + (Math.random() - 0.5) * rw * 0.35, nozzleY + fh * 0.6, (Math.random() - 0.5) * 70, 20 + Math.random() * 40, 1400 + Math.random() * 1000, false);
          if (t < IGNITE + 500) puff(nozzleX + (Math.random() - 0.5) * rw, vh - px * 3, (Math.random() < 0.5 ? -1 : 1) * (100 + Math.random() * vw * 0.2), -(20 + Math.random() * 40), 1800 + Math.random() * 800, true);
        }
      }
      tick.last = now;
      rocket.style.transform = 'translate(' + (x + shake) + 'px,' + Math.round(y) + 'px)';
      if (y + rh + fh < 0) {
        rocket.remove();
        // let the last of the smoke drift away before another rocket can go
        setTimeout(function () { rocketFlying = false; }, 400);
        if (onGone) onGone();
        return;
      }
      requestAnimationFrame(tick);
    }
    rocket.style.transform = 'translate(' + x + 'px,' + padY + 'px)';
    requestAnimationFrame(tick);
  }

  // Space: one small canvas, scaled up with hard pixels. Dark at the top, thinning out toward the
  // bottom with an ordered (checkerboard-ish) dither so even the fade is made of pixels, a little
  // darker round the sides, and stars sprinkled where it's dark. A few bigger stars twinkle.
  var BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  function buildSpace(px) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.ceil(vw / px), h = Math.ceil(vh / px);
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    var LEVELS = [0, 0.3, 0.55, 0.78, 0.93];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var down = y / h;
        var edge = Math.abs(x / w - 0.5) * 2;                       // 0 in the middle, 1 at the sides
        var dark = Math.max(0, 1 - down / 0.9) + edge * edge * 0.45 * (1 - down * 0.4);
        dark = Math.min(1, dark) * (LEVELS.length - 1);
        var lo = Math.floor(dark), frac = dark - lo;
        var lvl = frac * 16 > BAYER[y % 4][x % 4] ? lo + 1 : lo;
        var a = LEVELS[Math.min(lvl, LEVELS.length - 1)];
        if (!a) continue;
        g.fillStyle = 'rgba(8, 8, 30,' + a + ')';
        g.fillRect(x, y, 1, 1);
        if (a >= 0.78 && Math.random() < 0.012) {
          var tints = ['#ffffff', '#fff3b0', '#bfe3ff', '#ffd0e8'];
          g.fillStyle = tints[Math.floor(Math.random() * tints.length)];
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    var space = document.createElement('div');
    space.className = 'space';
    space.setAttribute('aria-hidden', 'true');
    space.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    space.style.backgroundSize = (w * px) + 'px ' + (h * px) + 'px';
    // twinkling plus-shaped stars, mostly up top
    var starUrl = pixelUrl(['..w..', '..y..', 'wyWyw', '..y..', '..w..'], { W: '#ffffff', y: '#fff3b0', w: '#9fb6ff' });
    var count = vw < 700 ? 9 : 18;
    for (var i = 0; i < count; i++) {
      var s = document.createElement('div');
      s.className = 'space-star';
      s.style.width = s.style.height = (5 * px) + 'px';
      s.style.left = (Math.floor(Math.random() * (w - 5)) * px) + 'px';
      s.style.top = (Math.floor(Math.pow(Math.random(), 1.6) * h * 0.55) * px) + 'px';
      s.style.backgroundImage = 'url(' + starUrl + ')';
      s.style.animationDelay = (-Math.random() * 1.6).toFixed(2) + 's';
      s.style.animationDuration = (1 + Math.random() * 1.2).toFixed(2) + 's';
      space.appendChild(s);
    }
    return space;
  }
  var finaleOn = false;
  var finaleSeen = false;
  var finaleWaiting = false;
  function spaceFinale() {
    if (finaleOn) return;
    if (!mookieFree()) {                     // let whatever he's doing finish and get off screen first
      if (!finaleWaiting) {
        finaleWaiting = true;
        var wait = function () {
          if (mookieFree()) { finaleWaiting = false; spaceFinale(); } else setTimeout(wait, 400);
        };
        setTimeout(wait, 400);
      }
      return;
    }
    claimMookie('finale');
    finaleOn = true;
    finaleSeen = true;
    if (finaleDone) saveEggs();              // earned it (not just #liftoff): remember, so "r" works next visit
    unlockAudio();
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}   // so the message is ready in pixels
    var px = window.innerWidth <= 700 ? 3 : 5;
    var space = buildSpace(px);
    document.body.appendChild(space);
    void space.offsetWidth;
    space.classList.add('is-on');                            // fades in, in chunky steps
    setTimeout(function () {
      launchRocket(function () {
        var msg = document.createElement('div');
        msg.className = 'houston';
        msg.setAttribute('role', 'status');
        msg.textContent = 'Houston, we have a Mookie';
        setTimeout(function () {
          document.body.appendChild(msg);
          setTimeout(function () {
            msg.classList.add('is-leaving');
            setTimeout(function () { msg.remove(); }, 1400);
          }, 4200);
          setTimeout(function () {                           // and then he floats back down
            mookieComesHome(function () {
              space.classList.remove('is-on');
              setTimeout(function () { space.remove(); finaleOn = false; releaseMookie('finale'); }, 1400);
            });
          }, 1600);
        }, 500);
      });
    }, 1100);
  }
  // Bring back progress from an earlier visit: the tab shows up with the count, the list comes back
  // already crossed off, and "r" still replays the finale if it was earned.
  (function () {
    var saved = loadEggs();
    if (!saved || !saved.found.length) return;
    saved.found.forEach(function (id) { eggsFound[id] = true; });
    if (saved.found.length === EGG_ORDER.length) finaleDone = true;   // don't relaunch it on every visit
    if (saved.finale && finaleDone) finaleSeen = true;
    buildEggPad();
  })();
  // For Ian, to see the finale without finding everything: open the page with #liftoff on the end.
  if (hashHas('liftoff')) setTimeout(spaceFinale, 800);
  // Once the finale has played (by finding everything, or #liftoff), "r" launches it again,
  // as often as you like, one launch at a time. Before that, "r" does nothing.
  window.addEventListener('keydown', function (e) {
    if ((e.key !== 'r' && e.key !== 'R') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!finaleSeen || finaleOn || finaleWaiting || !mookieFree()) return;
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    spaceFinale();
  });

  // ===================== More Mookie =====================
  // The newer tricks. Their art is drawn from strings of letters like the rocket: each letter is
  // one pixel and MOOKIE_PAL says its colour (the same browns and creams as the running cat).
  // Test links (they can be combined, like #xmas+box): #nap, #box, #zoomies, #xmas.
  var MOOKIE_PAL = { k: '#1b130c', c: '#422907', m: '#816d52', d: '#c0b19a', D: '#553f1f', b: '#6dc7de', B: '#4d9caf', e: '#1e120a', E: '#3a2303', w: '#ffffff', W: '#d9e2ea', r: '#d8263a', R: '#9c1626', o: '#c8925a', O: '#9a6a3a', q: '#e2b27a', g: '#f5f0e0', s: '#e0383e', S: '#a2202c', y: '#586070', Y: '#969eb0', G: '#a9e1f2' };
  var ART = {
    paw: [
      '.....kkkkkk..',
      '...kkccccccmk',
      '..kcccccccmmd',
      '.kcccccccccmd',
      'kkkccccccccmd',
      'kcccccccccmdd',
      'kkkccccccccmd',
      'kcccccccccmdd',
      'kkkccccccccmd',
      '.kcccccccccmd',
      '..kcccccccmmd',
      '...kkccccccmk',
      '.....kkkkkk..'
    ],
    loaf: [
      '..................................',
      '..................................',
      '.....................k......k.....',
      '....................kck....kck....',
      '....................kck.kkkkck....',
      '........kkkkkkkkkkkkccckdddccck...',
      '.....kkkmmmmmmmmmmmkkkdddddddkk...',
      '....kmmmmmmmmmmmmmmmmmdddddddddk..',
      '...kmmmmmmmmmmmmmmmmdddmmmmmdddk..',
      '..kdddddmmmmmmmdddddddmmmmmmmdddk.',
      '.kdddddddddddddddddddmkmkmkmkmddk.',
      '.kdddddddddddddddddddmmkmmmkmmddk.',
      '.kdddddddddddddddddddmmmcecmmmddk.',
      '.kddddddddddddddddddddmmcccmmddk..',
      '..kcdddddddddddddddddddmmmmmdddk..',
      '...kccccccccccccccccccdcccccckk...',
      '....kcccccccccccccccccccccccck....',
      '.....kkkdddddddddddkkkkkkkkkk.....'
    ],
    z: [
      '.kkkkk.',
      'kwwwwwk',
      '.kkkwwk',
      '..kwwk.',
      '.kwwkk.',
      'kwwwwwk',
      '.kkkkk.'
    ],
    box: [
      '..............................',
      '..............................',
      'kkkk......................kkkk',
      'Oqqqk....................kqqqO',
      'Oqqqqk..................kqqqqO',
      'kOqqqqk................kqqqqOk',
      'kOqqqqqk..............kqqqqqOk',
      '.kOqqqqqk............kqqqqqOk.',
      '.kOqqqqqqkkkkkkkkkkkkqqqqqqOk.',
      '..kOOOOOOOOOOOqqOOOOOOOOOOOk..',
      '..kooOooooOoooqqooooOooooOOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooOOOooooooooOOOooooOk..',
      '..koooooOoOooooooooOoOooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '...kkkkkkkkkkkkkkkkkkkkkkkk...'
    ],
    boxcat: [
      '..............................',
      '...........k.....k............',
      'kkkk......kdk...kdk.......kkkk',
      'Oqqqk....kdddk.kDdk......kqqqO',
      'Oqqqqk...kDdDkkkkDk.....kqqqqO',
      'kOqqqqk..kDDkddddkk....kqqqqOk',
      'kOqqqqqk.kkkddmmmdk...kqqqqqOk',
      '.kOqqqqqkddddbmmmbdk.kqqqqqOk.',
      '.kOqqqqqqdddmBmccBmkkqqqqqqOk.',
      '..kOOOOOOOOOOOqqOOOOOOOOOOOk..',
      '..kooOooooOoooqqooooOooooOOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooqqooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooOOOooooooooOOOooooOk..',
      '..koooooOoOooooooooOoOooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '..koooooooooooooooooooooooOk..',
      '...kkkkkkkkkkkkkkkkkkkkkkkk...'
    ],
    capsule: [
      '.........kkk.........',
      '......kkkyyykkk......',
      '.....kYYYYYYyyyk.....',
      '.....kYYYYYYyyyk.....',
      '....kYYYYYYYYyyyk....',
      '....kYYYYYYYYyyyk....',
      '....kYYYYYYYYyyyk....',
      '...kYYYYYkkkYYyyyk...',
      '...kYYYkkGGGkkyyyk...',
      '...kYYkGcGGGcGkyyk...',
      '...kYYkGccGccGkyyk...',
      '..kYYkGddmmmddGkyyk..',
      '..kYYkGdbmmmbdGkyyk..',
      '..kYYkGdmmemmdGkyyk..',
      '.kYYYYkGdmmmdGkYyyyk.',
      '.kYYYYkGGGGGGGkYyyyk.',
      '.kYYYYYkkGGGkkYYyyyk.',
      'kYYYYYYYYkkkYYYYYyyyk',
      'kYYYYYYYYYYYYYYYYyyyk',
      'kYsssssssssssssssssyk',
      'YYSSSSSSSSSSSSSSSSSyy',
      'kkkkkkkkkkkkkkkkkkkkk'
    ],
    chute: [
      '.........kkkkkkrkkkkkk.........',
      '......kkkrrggggrrrrrggkkk......',
      '....kkrrrrrggggrrrrrgggggkk....',
      '...kgrrrrrrrgggrrrrgggggggrk...',
      '..kggggrrrrrrggrrrggggggrrrrk..',
      '.kgggggggrrrrggrrrggggrrrrrrrk.',
      'kgggggggggrrrrgrrggggrrrrrrrrrk',
      'kgggggggggggrrgrrggrrrrrrrrrrrk',
      'kWWWWWWWWWWWWWRRWRRRRRRRRRRRRRk',
      'kEkkkkkkEkkkkkkEkkkkkkEkkkkkkEk',
      '..E......E.....E.....E......E..',
      '....E....E.....E.....E....E....',
      '.....E....E....E....E....E.....',
      '......E....E...E...E....E......',
      '.......E...E...E...E...E.......',
      '.........E..E..E..E..E.........',
      '..........E.E..E..E.E..........',
      '...........E.E.E.E.E...........',
      '............E.EEE.E............',
      '..............EEE..............',
      '...............E...............'
    ],
    hat: [
      '.kkk.........',
      'kwwwk........',
      'kwwwkkkk.....',
      '.kkkrrrrkk...',
      '...krrrrrrkk.',
      '..kwwwwwwwwwk',
      '..kWWWWWWWWWk',
      '...kkkkkkkkk.'
    ]
  };
  ART.capsuleEmpty = ART.capsule.map(function (row, y) {   // the capsule's window with nobody in it
    return row.split('').map(function (ch, x) { return Math.hypot(x - 10, y - 12) <= 4.4 ? 'G' : ch; }).join('');
  });
  var ARM_COLUMN = ['k', 'd', 'd', 'd', 'd', 'd', 'd', 'm', 'D', 'k'];   // the paw's arm, one pixel wide, repeated
  function hashHas(word) { return location.hash.slice(1).toLowerCase().split(/[^a-z]+/).indexOf(word) >= 0; }
  var XMAS = new Date().getMonth() === 11 || hashHas('xmas');
  var HAT_SPOTS = { loaf: [18, 0], boxcat: [8, -2], box: null };   // where the Santa hat sits in December
  function artPx() { return window.innerWidth <= 700 ? 3 : 6; }
  function artRows(name) {
    var rows = ART[name];
    if (!XMAS || !(name in HAT_SPOTS)) return rows;
    var w = rows[0].length, g = [];
    for (var i = 0; i < 3; i++) g.push(new Array(w + 1).join('.').split(''));   // room on top for the hat
    rows.forEach(function (r) { g.push(r.split('')); });
    var spot = HAT_SPOTS[name];
    if (spot) {
      ART.hat.forEach(function (r, j) {
        for (var i = 0; i < r.length; i++) {
          var x = spot[0] + i, y = spot[1] + 3 + j;
          if (r[i] !== '.' && g[y] && x >= 0 && x < w) g[y][x] = r[i];
        }
      });
    }
    return g.map(function (r) { return r.join(''); });
  }
  var artCache = {};
  function artUrl(name) { return artCache[name] || (artCache[name] = pixelUrl(artRows(name), MOOKIE_PAL)); }
  function artSize(name, P) { var r = artRows(name); return [r[0].length * P, r.length * P]; }
  function setArt(d, name, P) {
    var s = artSize(name, P);
    d.style.width = s[0] + 'px';
    d.style.height = s[1] + 'px';
    d.style.backgroundImage = 'url(' + artUrl(name) + ')';
  }
  function artDiv(name, P, cls) {
    var d = document.createElement('div');
    d.className = 'pixel-art ' + (cls || '');
    d.setAttribute('aria-hidden', 'true');
    setArt(d, name, P);
    return d;
  }
  // a pixel Mookie that walks/runs using the running cat's frames (38 x 32 pixels each)
  function makeWalker(P, cls) {
    var el = document.createElement('div');
    el.className = 'walker ' + (cls || '');
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--fw', (38 * P) + 'px');
    el.style.setProperty('--fh', (32 * P) + 'px');
    var s = document.createElement('div');
    s.className = 'walker-sprite';
    el.appendChild(s);
    document.body.appendChild(el);
    return el;
  }
  function placeWalker(el, x, y) { el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; }
  function popWord(text, x, y) {
    var w = document.createElement('div');
    w.className = 'cat-sfx is-mew';
    w.setAttribute('aria-hidden', 'true');
    w.textContent = text;
    var edge = Math.min(140, window.innerWidth * 0.22);     // keep the words on screen
    w.style.left = Math.round(Math.max(edge, Math.min(window.innerWidth - edge, x))) + 'px';
    w.style.top = Math.round(y) + 'px';
    document.body.appendChild(w);
    setTimeout(function () { w.remove(); }, 1300);
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function inputish(t) { return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable]')); }
  function bigShowOn() { return finaleOn || (typeof mookieOpen !== 'undefined' && mookieOpen); }
  // a soft little bump, for things landing
  function buildThud(ctx, out, t0) {
    var o = ctx.createOscillator();
    var gn = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(170, t0);
    o.frequency.exponentialRampToValueAtTime(48, t0 + 0.13);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(0.9, t0 + 0.006);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
    o.connect(gn); gn.connect(out);
    o.start(t0); o.stop(t0 + 0.2);
    return [o];
  }
  // a puff of pixel dust (the rocket's smoke puffs, small)
  function dustPuff(cx, cy, dx, dy, life, size, front) {
    var p = document.createElement('div');
    p.className = 'rocket-puff' + (front ? ' is-front' : '');
    p.setAttribute('aria-hidden', 'true');
    p.style.width = p.style.height = Math.round(size) + 'px';
    p.style.left = Math.round(cx - size / 2) + 'px';
    p.style.top = Math.round(cy - size / 2) + 'px';
    p.style.backgroundImage = 'url(' + rocketImages().puffs[Math.floor(Math.random() * 3)] + ')';
    p.style.setProperty('--dx', Math.round(dx) + 'px');
    p.style.setProperty('--dy', Math.round(dy) + 'px');
    p.style.setProperty('--grow', (1.2 + Math.random() * 0.6).toFixed(2));
    p.style.animationDuration = life + 'ms';
    document.body.appendChild(p);
    setTimeout(function () { p.remove(); }, life);
  }

  // --- Gravity Check: rest the mouse on a band's words for 3 seconds (or tap them 4 times) and a
  // paw reaches in from the side, pokes them twice, then swats them off. They tumble and bounce
  // along the bottom of the screen, then the words pop back into place.
  var knocking = false;
  var hoverP = null;
  var hoverTimer = null;
  function bandText(t) { return t && t.closest ? t.closest('#loop .blocks > p') : null; }
  document.addEventListener('mousemove', function (e) {
    var p = bandText(e.target);
    clearTimeout(hoverTimer);
    hoverP = p;
    if (!p || knocking) return;
    hoverTimer = setTimeout(function () { if (hoverP === p) knockOff(p); }, 3000);
  }, { passive: true });
  var tapP = null, tapN = 0, tapAt = 0;
  document.addEventListener('touchend', function (e) {
    var p = bandText(e.target);
    var now = performance.now();
    if (!p || isInteractive(e.target)) { tapN = 0; return; }
    if (p === tapP && now - tapAt < 1200) tapN++; else { tapP = p; tapN = 1; }
    tapAt = now;
    if (tapN >= 4) { tapN = 0; knockOff(p); }
  }, { passive: true });
  var armUrlCache = null;
  function knockOff(p) {
    if (knocking || !mookieFree() || bigShowOn() || p.style.visibility === 'hidden') return;   // (it's Mookie's paw: not while he's busy)
    var range = document.createRange();
    range.selectNodeContents(p);
    var r = range.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    if (!r.width || r.top < 0 || r.bottom > vh) return;
    knocking = true;
    var P = artPx();
    var cs = getComputedStyle(p);
    var txt = document.createElement('div');
    txt.className = 'knocked';
    txt.setAttribute('aria-hidden', 'true');
    txt.innerHTML = p.innerHTML;
    txt.style.width = Math.ceil(r.width + 2) + 'px';
    txt.style.height = Math.ceil(r.height) + 'px';
    txt.style.font = cs.font;
    txt.style.lineHeight = Math.ceil(r.height) + 'px';
    txt.style.color = cs.color;
    txt.style.letterSpacing = cs.letterSpacing;
    txt.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)';
    document.body.appendChild(txt);
    p.style.visibility = 'hidden';

    var arm = document.createElement('div');
    arm.className = 'paw-arm';
    arm.setAttribute('aria-hidden', 'true');
    arm.style.height = (10 * P) + 'px';
    arm.style.top = Math.round(r.top + r.height / 2 - 5 * P) + 'px';
    if (!armUrlCache) armUrlCache = pixelUrl(ARM_COLUMN, MOOKIE_PAL);
    arm.style.backgroundImage = 'url(' + armUrlCache + ')';
    arm.style.backgroundSize = P + 'px ' + (10 * P) + 'px';
    var hand = artDiv('paw', P, 'paw-hand');
    hand.style.top = (-2 * P) + 'px';
    arm.appendChild(hand);
    document.body.appendChild(arm);
    var reach = Math.max(10 * P, vw - r.right + P);
    var armTo = function (w, ms, snappy) {
      arm.style.transition = 'width ' + ms + 'ms ' + (snappy ? 'ease-in' : 'cubic-bezier(0.3, 0.7, 0.4, 1)');
      arm.style.width = Math.round(w) + 'px';
    };
    var nudge = function () {
      txt.classList.remove('is-nudged');
      void txt.offsetWidth;
      txt.classList.add('is-nudged');
    };
    arm.style.width = '0px';
    void arm.offsetWidth;
    armTo(reach, 450);
    setTimeout(function () { armTo(reach + 2 * P, 90, true); nudge(); }, 700);
    setTimeout(function () { armTo(reach, 120); }, 800);
    setTimeout(function () { armTo(reach + 2 * P, 90, true); nudge(); }, 1100);
    setTimeout(function () { armTo(reach - 6 * P, 300); }, 1220);           // wind up...
    setTimeout(function () { armTo(reach + 9 * P, 110, true); }, 1650);     // ...SWAT
    setTimeout(function () { launch(); }, 1720);
    setTimeout(function () { armTo(0, 550); }, 1950);
    setTimeout(function () { arm.remove(); }, 2600);

    function launch() {
      foundEgg('gravity');
      txt.classList.remove('is-nudged');
      var w = r.width, h = r.height;
      var cx = r.left + w / 2, cy = r.top + h / 2;
      var vx = -(560 + Math.random() * 340), vy = -(560 + Math.random() * 260);
      var ang = 0, spin = -(280 + Math.random() * 260);
      var settled = false, last = performance.now();
      var fly = function (now) {
        var dt = Math.min(0.04, (now - last) / 1000);
        last = now;
        var rad = ang * Math.PI / 180;
        var halfH = (Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))) / 2;
        var halfW = (Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))) / 2;
        if (!settled) {
          vy += 2300 * dt;
          cy += vy * dt;
          ang += spin * dt;
        }
        cx += vx * dt;
        if (cx - halfW < 0) { cx = halfW; vx = -vx * 0.5; }
        if (cx + halfW > vw) { cx = vw - halfW; vx = -vx * 0.5; }
        if (cy + halfH >= vh) {
          cy = vh - halfH;
          if (!settled && vy > 0) {
            if (vy > 170) {
              playCatSound(buildThud, Math.min(0.5, vy / 1800));
              vy = -vy * 0.42; vx *= 0.72; spin *= 0.35;
            } else {
              settled = true; vy = 0;
            }
          }
        }
        if (settled) {
          vx *= Math.max(0, 1 - 5 * dt);
          var flat = Math.round(ang / 180) * 180;               // lie flat (maybe upside down)
          ang += (flat - ang) * Math.min(1, 10 * dt);
        }
        txt.style.transform = 'translate(' + (cx - w / 2).toFixed(1) + 'px,' + (cy - h / 2).toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg)';
        if (settled && Math.abs(vx) < 6) {
          setTimeout(function () {
            txt.classList.add('is-gone');
            setTimeout(function () {
              txt.remove();
              p.style.visibility = '';
              p.classList.add('is-back');
              setTimeout(function () { p.classList.remove('is-back'); knocking = false; }, 600);
            }, 700);
          }, 2200);
          return;
        }
        requestAnimationFrame(fly);
      };
      requestAnimationFrame(fly);
    }
  }

  // --- Cat Nap: leave the page alone for a minute and Mookie wanders in at the bottom left,
  // curls up and dozes (Zs float up). Touch anything and he wakes with a chirp and trots off.
  var NAP_AFTER = hashHas('nap') ? 4000 : 60000;
  var lastActive = performance.now();
  var nap = null;
  function poke() {
    lastActive = performance.now();
    if (nap && nap.state !== 'waking') wakeNap();
  }
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, poke, { passive: true });
  });
  setInterval(function () {
    if (nap || document.hidden || !mookieFree() || knocking) return;
    if (performance.now() - lastActive >= NAP_AFTER) startNap();
  }, 1000);
  function startNap() {
    if (!claimMookie('nap')) return;
    var P = artPx(), fw = 38 * P, fh = 32 * P;
    var w = makeWalker(P);
    w.style.setProperty('--pace', '1000ms');
    var x = -fw, target = Math.round(window.innerWidth * 0.05);
    if (boxEl) target = Math.round(boxEl.getBoundingClientRect().right + 2 * P);   // next to the box, not on it
    nap = { state: 'walking', el: w, P: P, x: x };
    var last = performance.now();
    var walk = function (now) {
      if (!nap || nap.state !== 'walking') return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      nap.x = Math.min(target, nap.x + fw * 0.9 * dt);
      placeWalker(w, nap.x, window.innerHeight - fh);
      if (nap.x >= target) { fallAsleep(); return; }
      requestAnimationFrame(walk);
    };
    placeWalker(w, x, window.innerHeight - fh);
    requestAnimationFrame(walk);
  }
  function fallAsleep() {
    var P = nap.P, vh = window.innerHeight;
    nap.state = 'asleep';
    var loaf = artDiv('loaf', P, 'nap-loaf');
    var size = artSize('loaf', P);
    var lx = nap.x + 2 * P;
    loaf.style.left = Math.round(lx) + 'px';
    loaf.style.top = Math.round(vh - size[1]) + 'px';
    document.body.appendChild(loaf);
    nap.el.hidden = true;
    nap.loaf = loaf;
    var headX = lx + 25 * P, headY = vh - size[1] + (XMAS ? 6 : 3) * P;
    var z = function () {
      var d = artDiv('z', P, 'nap-z');
      d.style.left = Math.round(headX) + 'px';
      d.style.top = Math.round(headY) + 'px';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 2600);
    };
    z();
    nap.zTimer = setInterval(z, 1200);
  }
  function wakeNap() {
    var wasAsleep = nap.state === 'asleep';
    nap.state = 'waking';
    clearInterval(nap.zTimer);
    var P = nap.P, fw = 38 * P, fh = 32 * P, w = nap.el;
    var x = nap.x, vh = window.innerHeight;
    if (nap.loaf) nap.loaf.remove();
    w.hidden = false;
    w.classList.add('is-standing');
    placeWalker(w, x, vh - fh);
    if (wasAsleep) {
      foundEgg('nap');
      playSample('chirp', 0.9);
      popWord('chrrp?', x + fw * 0.75, vh - fh - 30);
    }
    var divertToBox = function () {          // the box was clicked: off to the box instead
      if (!nap || !nap.divert) return false;
      var go = nap.divert;
      w.remove();
      nap = null;
      mookieAct = 'box';
      go(x, P);
      return true;
    };
    setTimeout(function () {
      if (divertToBox()) return;
      w.classList.remove('is-standing');
      w.style.setProperty('--pace', '720ms');
      var last = performance.now();
      var run = function (now) {
        if (divertToBox()) return;
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        x += fw * 1.6 * dt;
        placeWalker(w, x, window.innerHeight - fh);
        if (x > window.innerWidth) { w.remove(); nap = null; releaseMookie('nap'); lastActive = performance.now(); return; }
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, wasAsleep ? 1100 : 250);
  }

  // --- If I Fits, I Sits: a cardboard box slides up in the bottom-left corner now and then (first
  // time 25-50 seconds after the page loads). Click it and Mookie runs in and hops inside.
  var boxEl = null;
  var boxState = 'away';
  var boxTimer = null;
  function showBox() {
    if (boxEl) return;
    // not while one of the big rides is on (diving, skiing, the bike, the yarn chase, the heist)
    if (bigShowOn() || document.hidden || nap || diving || skiing || motoOn || yarnOn || heistOn) { boxTimer = setTimeout(showBox, 20000); return; }
    var P = artPx();
    boxEl = artDiv('box', P, 'mookie-box');
    boxEl.style.left = Math.round(window.innerWidth * 0.04) + 'px';
    boxEl.addEventListener('click', boxClicked);
    document.body.appendChild(boxEl);
    void boxEl.offsetWidth;
    boxEl.classList.add('is-up');
    boxState = 'empty';
    boxTimer = setTimeout(hideBox, 30000);
  }
  function hideBox() {
    if (!boxEl || boxState === 'filling') return;
    var b = boxEl;
    var withMookie = boxState === 'full';
    boxEl = null;
    boxState = 'away';
    b.classList.remove('is-up', 'is-wiggle');
    setTimeout(function () { b.remove(); if (withMookie) releaseMookie('box'); }, 900);
    boxTimer = setTimeout(showBox, 90000 + Math.random() * 90000);
  }
  function boxClicked() {
    if (boxState !== 'empty') return;
    if (mookieAct === 'runner' && runnerGoToBox) {               // the running cat drops everything
      boxState = 'filling';
      clearTimeout(boxTimer);
      runnerGoToBox(function (x, width) { mookieIntoBox(x, width / 38); });
      return;
    }
    if (mookieAct === 'nap' && nap) {                           // so does the napping one
      boxState = 'filling';
      clearTimeout(boxTimer);
      nap.divert = function (x, P) { mookieIntoBox(x, P); };
      if (nap.state !== 'waking') wakeNap();
      return;
    }
    if (!claimMookie('box')) {                                  // he's busy elsewhere: the box just shrugs
      boxEl.classList.remove('is-nope');
      void boxEl.offsetWidth;
      boxEl.classList.add('is-nope');
      return;
    }
    boxState = 'filling';
    clearTimeout(boxTimer);
    mookieIntoBox(null, artPx());
  }
  // Mookie runs to the box (from the right edge, or from wherever he already is) and hops in
  function mookieIntoBox(startX, P) {
    unlockAudio();
    var fw = 38 * P, fh = 32 * P;
    var vw = window.innerWidth, vh = window.innerHeight;
    var b = boxEl.getBoundingClientRect();
    var targetX = b.left + b.width / 2 - fw / 2;
    var x = startX === null ? vw : startX;
    var dir = targetX < x ? -1 : 1;
    var w = makeWalker(P, dir < 0 ? 'is-left' : '');
    var y = vh - fh, phase = 'run', t0 = 0, fromX = 0;
    var last = performance.now();
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (phase === 'run') {
        if (dir < 0 ? x <= targetX + fw * 1.1 : x >= targetX - fw * 1.1) { phase = 'hop'; t0 = now; fromX = x; w.classList.add('is-airborne'); }
        else x += dir * fw * 2.2 * dt;
      }
      if (phase === 'hop') {
        var t = Math.min(1, (now - t0) / 650);
        x = fromX + (targetX - fromX) * t;
        y = vh - fh - 4 * b.height * 1.05 * t * (1 - t) + t * t * fh * 0.75;   // up over the rim, then down inside
        if (t >= 1) {
          w.remove();
          setArt(boxEl, 'boxcat', P);
          boxEl.classList.add('is-wiggle');
          boxState = 'full';
          playSample('chirp', 0.9);
          popWord('mrrp!', b.left + b.width / 2, b.top - 40);
          foundEgg('box');
          boxTimer = setTimeout(hideBox, 7000);     // off he goes, box and all
          return;
        }
      }
      placeWalker(w, x, y);
      requestAnimationFrame(tick);
    };
    placeWalker(w, x, y);
    requestAnimationFrame(tick);
  }
  boxTimer = setTimeout(showBox, hashHas('box') ? 1000 : 25000 + Math.random() * 25000);

  // --- 3am zoomies (not on the list): visit between 2 and 4 in the morning, your time, and Mookie
  // tears back and forth across the screen at all heights. Once per visit.
  function zoomies() {
    if (!claimMookie('zoomies')) { setTimeout(zoomies, 5000); return; }
    var P = artPx(), fw = 38 * P, fh = 32 * P;
    var w = makeWalker(P, 'is-zoomy');
    w.style.setProperty('--pace', '300ms');
    var passes = 7, dir = -1;
    var nextPass = function () {
      if (!passes--) { w.remove(); releaseMookie('zoomies'); return; }
      var vw = window.innerWidth, vh = window.innerHeight;
      dir = -dir;
      w.classList.toggle('is-left', dir < 0);
      var x = dir > 0 ? -fw : vw;
      var y = Math.round(vh * 0.08 + Math.random() * (vh * 0.92 - fh - vh * 0.08));
      var speed = fw * (5 + Math.random() * 2.5);
      var said = Math.random() < 0.45, lastPuff = 0, last = performance.now();
      var run = function (now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        x += dir * speed * dt;
        var bob = -Math.abs(Math.sin(now / 80)) * P * 3;
        placeWalker(w, x, y + bob);
        if (now - lastPuff > 60) {
          lastPuff = now;
          dustPuff(dir > 0 ? x + fw * 0.1 : x + fw * 0.9, y + fh - P * 2, -dir * (20 + Math.random() * 40), -(5 + Math.random() * 20), 600, P * 5);
        }
        if (!said && x + fw / 2 > vw * 0.35 && x + fw / 2 < vw * 0.65) {
          said = true;
          popWord(pick(['nyoom!', 'zoom!', 'brrrt!', '3am!!', 'wheee']), x + fw / 2, y - 24);
        }
        if ((dir > 0 && x > vw) || (dir < 0 && x < -fw)) { setTimeout(nextPass, 150 + Math.random() * 450); return; }
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    };
    nextPass();
  }
  var hourNow = new Date().getHours();
  if ((hourNow >= 2 && hourNow < 4 && !reduceMotion) || hashHas('zoomies')) setTimeout(zoomies, 4000);

  // --- Keyboard Cat: mash the keyboard (10+ keys in about a second) and Mookie strolls along the
  // bottom of the screen with gibberish typing itself out behind him. Halfway he stops and sits on
  // the keys for a moment. When he's gone the letters fall off the page.
  var mashTimes = [], mashKeys = [];
  var kbdCatOn = false;
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (inputish(e.target)) return;
    var now = performance.now();
    mashTimes.push(now);
    mashKeys.push(e.key.toLowerCase());
    while (mashTimes.length && now - mashTimes[0] > 1200) { mashTimes.shift(); mashKeys.shift(); }
    var distinct = {};
    mashKeys.forEach(function (k) { distinct[k] = true; });
    if (mashTimes.length >= 10 && Object.keys(distinct).length >= 5) {
      mashTimes = []; mashKeys = [];
      keyboardCat();
    }
  });
  function gibberish() {
    var rowsOfKeys = ['asdfghjkl;', 'qwertyuiop', 'zxcvbnm,./', '1234567890'];
    var out = '';
    while (out.length < 300) {
      if (Math.random() < 0.3) {
        out += new Array(3 + Math.floor(Math.random() * 6)).join(pick('asdfjkl;mnbvgh'.split('')));
      } else {
        var row = pick(rowsOfKeys);
        var s = Math.floor(Math.random() * (row.length - 3));
        out += row.substr(s, 2 + Math.floor(Math.random() * 4));
      }
    }
    return out;
  }
  function keyboardCat() {
    if (kbdCatOn || !claimMookie('keyboard')) return;
    kbdCatOn = true;
    foundEgg('keyboard');
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}
    var P = artPx(), fw = 38 * P, fh = 32 * P;
    var font = Math.max(11, Math.round(2.6 * P));
    var charW = font * 1.05;
    var w = makeWalker(P);
    w.style.setProperty('--pace', '1000ms');
    var gib = gibberish(), gi = 0;
    var x = -fw, cursor = 6, sitCursor = 0, sitUntil = 0, satDown = false, nextSitKey = 0;
    var letters = [];
    var addLetter = function (ch, lx, ly) {
      var s = document.createElement('span');
      s.className = 'kbd-key';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch;
      s.style.fontSize = font + 'px';
      s.style.left = Math.round(lx) + 'px';
      s.style.top = Math.round(ly) + 'px';
      document.body.appendChild(s);
      letters.push(s);
    };
    var last = performance.now();
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var vw = window.innerWidth, vh = window.innerHeight;
      var lineY = vh - fh * 0.62;
      if (!satDown && x + fw / 2 > vw * 0.5) {
        satDown = true;
        sitUntil = now + 1400;
        sitCursor = x + fw * 0.2;
        w.classList.add('is-standing');
      }
      var sitting = now < sitUntil;
      if (sitting) {
        if (now >= nextSitKey && sitCursor < x + fw * 0.9) {       // sat on the keys: one letter, lots of times
          nextSitKey = now + 45;
          addLetter(gib.charAt(gi % gib.length), sitCursor, lineY - font * 1.6);
          sitCursor += charW;
        }
      } else {
        if (w.classList.contains('is-standing')) { w.classList.remove('is-standing'); gi++; }
        x += fw * 0.85 * dt;
        while (cursor + charW <= x + fw * 0.3) {                   // typed out behind him as he walks
          addLetter(gib.charAt(gi % gib.length), cursor, lineY + (Math.random() < 0.15 ? P : 0));
          gi++;
          cursor += charW;
        }
      }
      placeWalker(w, x, vh - fh);
      if (x > vw) {
        w.remove();
        releaseMookie('keyboard');
        setTimeout(function () {
          letters.forEach(function (s) {
            s.style.setProperty('--spin', (Math.random() * 120 - 60).toFixed(0) + 'deg');
            s.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
            s.classList.add('is-falling');
          });
          setTimeout(function () { letters.forEach(function (s) { s.remove(); }); kbdCatOn = false; }, 1600);
        }, 1800);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // --- Mookie comes home (end of the finale): a capsule with a striped parachute floats down
  // under the stars, lands with a bump, and Mookie hops out and trots off. Then space fades.
  function mookieComesHome(done) {
    var P = window.innerWidth <= 700 ? 3 : 5;
    var vw = window.innerWidth, vh = window.innerHeight;
    var pod = document.createElement('div');
    pod.className = 'homecoming';
    pod.setAttribute('aria-hidden', 'true');
    var W = 31 * P, H = 42 * P;
    pod.style.width = W + 'px';
    pod.style.height = H + 'px';
    var chute = artDiv('chute', P, 'homecoming-chute');
    var cap = artDiv('capsule', P, 'homecoming-capsule');
    cap.style.left = (5 * P) + 'px';
    cap.style.top = (20 * P) + 'px';
    pod.appendChild(chute);
    pod.appendChild(cap);
    document.body.appendChild(pod);
    var baseX = vw * (0.3 + Math.random() * 0.4) - W / 2;
    var y = -H, landY = vh - H;
    var speed = (landY + H) / 5;                    // five seconds down
    var start = performance.now(), last = start, x = baseX;
    var fall = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var t = (now - start) / 1000;
      y += speed * dt;
      x = baseX + Math.sin(t * 1.5 - 0.6) * W * 0.25;
      var sway = Math.sin(t * 1.5) * 7 * Math.min(1, (landY - y) / (H * 0.5) + 0.1);
      if (y >= landY) {
        pod.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(landY) + 'px)';
        touchdown(x);
        return;
      }
      pod.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) rotate(' + sway.toFixed(1) + 'deg)';
      requestAnimationFrame(fall);
    };
    requestAnimationFrame(fall);
    function touchdown(px) {
      playCatSound(buildThud, 0.5);
      var baseY = vh - P * 2, midX = px + W / 2;
      for (var i = 0; i < 10; i++) {
        var side = i % 2 ? 1 : -1;
        dustPuff(midX + side * Math.random() * W * 0.3, baseY, side * (40 + Math.random() * 120), -(5 + Math.random() * 30), 1200 + Math.random() * 600, P * (6 + Math.random() * 3), true);
      }
      pod.classList.add('is-landed');
      setTimeout(function () {                      // Mookie hops out from behind the capsule
        var fw = 38 * P, fh = 32 * P;
        var dir = midX < vw / 2 ? 1 : -1;
        var wk = makeWalker(P, 'is-homecoming' + (dir < 0 ? ' is-left' : ''));
        setArt(cap, 'capsuleEmpty', P);                 // he's out, so the window's empty now
        wk.classList.add('is-airborne');
        var fromX = midX - fw / 2, toX = fromX + dir * fw * 0.95;
        var t0 = performance.now(), last2 = t0, wx = fromX, hopping = true;
        playSample('meow', 0.9, function () { playCatSound(buildMeow, 0.8); });
        var step = function (now) {
          var dt = Math.min(0.05, (now - last2) / 1000);
          last2 = now;
          var wy;
          if (hopping) {
            var t = Math.min(1, (now - t0) / 600);
            wx = fromX + (toX - fromX) * t;
            wy = vh - fh + fh * 0.6 * (1 - t) * (1 - t) - 4 * fh * 0.55 * t * (1 - t);
            if (t >= 1) {
              hopping = false;
              wk.classList.remove('is-airborne');
              popWord("I'm home!", wx + fw / 2, vh - fh - 34);
            }
          } else {
            wx += dir * fw * 1.4 * dt;
            wy = vh - fh;
          }
          placeWalker(wk, wx, wy);
          if (wx > vw || wx < -fw) {
            wk.remove();
            pod.classList.add('is-fading');
            done();
            setTimeout(function () { pod.remove(); }, 1400);
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 900);
    }
  }

  // --- Christmas: all of December, every pixel Mookie wears a Santa hat (the running cats, the
  // napper, the box cat) and so does the blessed nun Mookie, and light pixel snow falls.
  function setupXmas() {
    var sheet = new Image();
    sheet.onload = function () {
      var hat = new Image();
      hat.onload = function () {
        var c = document.createElement('canvas');
        c.width = sheet.naturalWidth; c.height = sheet.naturalHeight;
        var g = c.getContext('2d');
        g.drawImage(sheet, 0, 0);
        var data = g.getImageData(0, 0, c.width, c.height).data;
        g.imageSmoothingEnabled = false;
        for (var f = 0; f < 6; f++) {                  // find the ear tips in each frame and put the hat on
          var top = 7;
          search: for (var ay = 0; ay < 32; ay++) {
            for (var ax = 22; ax < 38; ax++) {
              if (data[((ay * 4 + 1) * c.width + f * 152 + ax * 4 + 1) * 4 + 3] > 128) { top = ay; break search; }
            }
          }
          g.drawImage(hat, f * 152 + 22 * 4, (top - 3) * 4, 13 * 4, 8 * 4);
        }
        document.documentElement.style.setProperty('--runner-sheet', 'url(' + c.toDataURL() + ')');
      };
      hat.src = pixelUrl(ART.hat, MOOKIE_PAL);
    };
    sheet.src = 'css/images/runner.png';

    // the nun's hat sits on top of her habit, and drops in with her
    var stage = document.querySelector('.mookie-stage');
    var img = document.querySelector('.mookie-img');
    if (stage && img) {
      var nunHat = document.createElement('div');
      nunHat.className = 'pixel-art mookie-hat';
      nunHat.setAttribute('aria-hidden', 'true');
      nunHat.style.backgroundImage = 'url(' + pixelUrl(ART.hat, MOOKIE_PAL) + ')';
      stage.appendChild(nunHat);
      var placeHat = function () {
        var iw = img.offsetWidth, ih = img.offsetHeight;
        var dw = Math.min(iw, ih * 870 / 960), dh = dw * 960 / 870;
        var left = img.offsetLeft + (iw - dw) / 2, top = img.offsetTop + (ih - dh) / 2;
        var hw = dw * 0.5;
        nunHat.style.width = Math.round(hw) + 'px';
        nunHat.style.height = Math.round(hw * 8 / 13) + 'px';
        nunHat.style.left = Math.round(left + dw * 0.1) + 'px';
        nunHat.style.top = Math.round(top + dh * 0.02 - hw * 8 / 13 * 0.4) + 'px';
        nunHat.style.rotate = '-8deg';
      };
      new MutationObserver(function () {
        if (mookie.classList.contains('is-on')) placeHat();
      }).observe(document.getElementById('mookie'), { attributes: true, attributeFilter: ['class'] });
    }
    if (!reduceMotion) startSnow();
  }
  function startSnow() {
    var cv = document.createElement('canvas');
    cv.className = 'snow';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var g = cv.getContext('2d');
    var P = 4, W = 0, H = 0;
    var size = function () {
      P = window.innerWidth <= 700 ? 3 : 4;
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
    };
    size();
    window.addEventListener('resize', size);
    var flakes = [];
    var n = window.innerWidth <= 700 ? 35 : 70;
    for (var i = 0; i < n; i++) {
      flakes.push({ x: Math.random() * W, y: Math.random() * H, v: 18 + Math.random() * 32, s: Math.random() < 0.3 ? 2 : 1, ph: Math.random() * 6.3 });
    }
    var last = performance.now(), on = true;
    var tick = function (now) {
      if (!on) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, W, H);
      flakes.forEach(function (f) {
        f.y += f.v * dt;
        f.ph += dt * 0.8;
        if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; }
        var x = Math.round((f.x + Math.sin(f.ph) * 14) / P) * P;
        var y = Math.round(f.y / P) * P;
        var s = f.s * P;
        g.fillStyle = 'rgba(70, 100, 150, 0.45)';     // a pixel of shadow so it shows on the light bands
        g.fillRect(x, y + P, s, s);
        g.fillStyle = '#ffffff';
        g.fillRect(x, y, s, s);
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return function () { on = false; cv.remove(); window.removeEventListener('resize', size); };   // (to stop it)
  }
  if (XMAS) setupXmas();

  // --- Surf's Up: wave the mouse quickly back and forth (or swipe back and forth on a phone, or
  // type "surf") and pixel ocean rises from the bottom of the screen. A big wave rolls across and
  // Mookie rides its face on a surfboard, pulls an aerial 360 halfway, and rides off. Then the tide
  // goes back out.
  ART.board = [
      '....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
      '..kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkkk..',
      '.kwwssssssssssssssssssssssssssssssssssswwkk',
      '.kWWwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwWkk.',
      '..kkWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWkkk...',
      '....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
      '......kkk..................................',
      '.......k...................................'
  ];
  var SEA = { foam: '#ffffff', spray: '#d6f1ff', light: '#8fd6f5', mid: '#3ea4dc', deep: '#1a74b8', deeper: '#0e4f86' };
  function surfSound(seconds) {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var t0 = ctx.currentTime + 0.02;
      var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, seconds + 0.2);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.6;
      bp.frequency.setValueAtTime(350, t0);
      bp.frequency.linearRampToValueAtTime(900, t0 + seconds * 0.45);
      bp.frequency.linearRampToValueAtTime(300, t0 + seconds);
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.28, t0 + 1.2);
      gn.gain.setValueAtTime(0.28, t0 + seconds - 2);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      n.connect(bp); bp.connect(gn); gn.connect(ctx.destination);
      n.start(t0); n.stop(t0 + seconds + 0.1);
    } catch (err) {}
  }
  var surfing = false;
  function surf() {
    if (surfing || !claimMookie('surf')) return;
    surfing = true;
    foundEgg('surf');
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = vw <= 700 ? 3 : 5;                       // one sea pixel on screen
    var MP = vw <= 700 ? 3 : 5;                      // one Mookie pixel on screen
    var cw = Math.ceil(vw / P), ch = Math.ceil(vh * 0.5 / P);
    var cv = document.createElement('canvas');
    cv.className = 'sea';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = cw; cv.height = ch;
    cv.style.width = (cw * P) + 'px';
    cv.style.height = (ch * P) + 'px';
    document.body.appendChild(cv);
    var g = cv.getContext('2d');

    // Mookie (the running cat's standing frame) on his board
    var bw = ART.board[0].length;
    var surfer = document.createElement('div');
    surfer.className = 'walker is-standing surfer';
    surfer.setAttribute('aria-hidden', 'true');
    surfer.style.setProperty('--fw', (38 * MP) + 'px');
    surfer.style.setProperty('--fh', (32 * MP) + 'px');
    surfer.style.width = (bw * MP) + 'px';
    surfer.style.height = ((31 + ART.board.length) * MP) + 'px';
    var cat = document.createElement('div');
    cat.className = 'walker-sprite';
    cat.style.position = 'absolute';
    cat.style.left = (2 * MP) + 'px';
    cat.style.top = '0px';
    var board = artDiv('board', MP, 'surf-board');
    board.style.position = 'absolute';
    board.style.left = '0px';
    board.style.top = (31 * MP) + 'px';
    surfer.appendChild(cat);
    surfer.appendChild(board);
    surfer.hidden = true;
    document.body.appendChild(surfer);
    var sw = bw * MP, sh = (31 + ART.board.length) * MP;
    var feet = (31 + 2) * MP;                         // from the top of the surfer to where the board meets the water

    var level = Math.round(ch * 0.42);                // how high the sea comes up, in sea pixels
    var sigma = Math.max(18, cw * 0.12);              // the big wave's size
    var swellH = Math.round(Math.min(ch * 0.38, sigma * 1.1));
    var RIDE = 7.5;                                   // seconds for the wave to cross
    var start = performance.now(), last = start;
    var spray = [];
    var aerialAt = -1, saidIt = false;
    var surface = function (x, t, lvl, wx, sw8) {
      var small = 1.4 * Math.sin(x * 0.09 - t * 2.4) + 0.9 * Math.sin(x * 0.23 + t * 1.6);
      var dx = x - wx;
      var s = dx < 0 ? Math.exp(-Math.pow(dx / (sigma * 1.5), 2)) : Math.exp(-Math.pow(dx / (sigma * 0.55), 2));
      return ch - lvl - small - sw8 * s;
    };
    var tick = function (now) {
      var t = (now - start) / 1000;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // the tide: in over 1.2 s, out over 1.2 s at the end
      var rise = Math.min(1, t / 1.2);
      var rideT = (t - 0.8) / RIDE;
      var fall = rideT > 1 ? Math.min(1, (rideT - 1) * RIDE / 1.2) : 0;
      var lvl = level * (1 - Math.pow(1 - rise, 2)) * (1 - fall * fall) - fall * 6;
      var wx = -sigma * 2 + (cw + sigma * 4) * Math.max(0, Math.min(1.05, rideT));
      var sw8 = swellH * Math.min(1, Math.max(0, rideT * 6)) * (1 - fall);

      // draw the sea, a column at a time
      g.clearRect(0, 0, cw, ch);
      for (var x = 0; x < cw; x++) {
        var top = Math.round(surface(x, t, lvl, wx, sw8));
        if (top >= ch) continue;
        var crest = sw8 > 4 && Math.abs(x - wx) < sigma * 0.45 && top < ch - lvl - sw8 * 0.55;
        g.fillStyle = SEA.deeper; g.fillRect(x, top, 1, ch - top);
        g.fillStyle = SEA.deep;   g.fillRect(x, top, 1, Math.min(10, ch - top));
        g.fillStyle = SEA.mid;    g.fillRect(x, top, 1, 4);
        g.fillStyle = SEA.light;  g.fillRect(x, top, 1, 2);
        if (crest || (x * 7 + Math.floor(t * 6)) % 23 === 0) { g.fillStyle = SEA.foam; g.fillRect(x, top, 1, crest ? 2 : 1); }
        // whitewater tumbling down the back of the breaking wave
        var back = wx - x;
        if (sw8 > 4 && back > 0 && back < sigma * 1.1 && (x * 5 + Math.floor(t * 10)) % 3 !== 0) {
          var foamDepth = Math.round(3 * (1 - back / (sigma * 1.1)) + ((x + Math.floor(t * 8)) % 2));
          g.fillStyle = SEA.foam; g.fillRect(x, top, 1, Math.max(1, foamDepth));
          g.fillStyle = SEA.spray; g.fillRect(x, top + foamDepth, 1, 1);
        }
        if ((x * 13 + Math.floor(top)) % 41 === 0) { g.fillStyle = SEA.light; g.fillRect(x, top + 6 + (x % 5), 2, 1); }   // glints
      }
      // the curl: foam spilling over the front of the crest
      if (sw8 > 6) {
        var peak = surface(wx, t, lvl, wx, sw8);
        g.fillStyle = SEA.foam;
        for (var k = -2; k < 10; k++) g.fillRect(Math.round(wx + k), Math.round(peak - 2 + Math.max(0, k) * Math.max(0, k) * 0.14), 1, 2);
        g.fillStyle = SEA.spray;
        for (var k2 = 0; k2 < 8; k2++) g.fillRect(Math.round(wx + 2 + k2), Math.round(peak + 1 + k2 * k2 * 0.2), 1, 1);
        if (Math.random() < 0.6) spray.push({ x: wx + Math.random() * 6, y: peak - 2, vx: 8 + Math.random() * 20, vy: -(10 + Math.random() * 20), life: 0.5 + Math.random() * 0.4 });
      }

      // Mookie rides the front face, just ahead of the peak
      var sx = wx + sigma * 0.38;
      var sy = surface(sx, t, lvl, wx, sw8);
      var slope = surface(sx + 2, t, lvl, wx, sw8) - surface(sx - 2, t, lvl, wx, sw8);
      var ang = Math.max(-22, Math.min(22, Math.atan2(slope, 4) * 180 / Math.PI * 0.7));   // leaning into it, not falling off
      var px = sx * P - sw / 2;
      var py = (vh - ch * P) + sy * P - feet;
      var spin = 0, lift = 0;
      if (rideT > 0.02 && rideT < 1.03) {
        surfer.hidden = false;
        if (aerialAt < 0 && px + sw / 2 > vw * 0.48) { aerialAt = now; popWord('cowabunga!', px + sw / 2, py - 40); }
        if (aerialAt >= 0) {
          var u = (now - aerialAt) / 950;
          if (u < 1) { lift = Math.sin(u * Math.PI) * sh * 1.1; spin = 360 * (u * u * (3 - 2 * u)); }
        }
        surfer.style.transform = 'translate(' + Math.round(px) + 'px,' + Math.round(py - lift) + 'px) rotate(' + (ang + spin).toFixed(1) + 'deg)';
        if (lift < 4 && Math.random() < 0.7) {     // spray off the tail of the board
          spray.push({ x: sx - sw / P * 0.4, y: sy - 1, vx: -(10 + Math.random() * 25), vy: -(18 + Math.random() * 22), life: 0.6 + Math.random() * 0.5 });
        }
      } else {
        surfer.hidden = true;
      }
      if (aerialAt >= 0 && !saidIt && now - aerialAt > 950) { saidIt = true; playCatSound(buildThud, 0.25); }
      g.fillStyle = SEA.spray;
      for (var i = spray.length - 1; i >= 0; i--) {
        var d = spray[i];
        d.vy += 60 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
        if (d.life <= 0) { spray.splice(i, 1); continue; }
        g.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
      }

      if (rideT > 1 && fall >= 1) {
        cv.remove();
        surfer.remove();
        surfing = false;
        releaseMookie('surf');
        return;
      }
      requestAnimationFrame(tick);
    };
    surfSound(RIDE + 2.2);
    requestAnimationFrame(tick);
  }
  // waving: count quick changes of direction (each after moving at least a little way)
  function waveDetector(minTravel, flipsNeeded) {
    var dir = 0, from = 0, lastX = null, flips = [];
    return function (x) {
      if (lastX === null) { lastX = from = x; return; }
      var d = x - lastX;
      if (!d) return;
      var nd = d > 0 ? 1 : -1;
      if (nd !== dir) {
        if (dir !== 0 && Math.abs(lastX - from) >= minTravel) flips.push(performance.now());
        dir = nd;
        from = lastX;
      }
      lastX = x;
      var now = performance.now();
      while (flips.length && now - flips[0] > 1600) flips.shift();
      if (flips.length >= flipsNeeded) { flips = []; surf(); }
    };
  }
  var mouseWave = waveDetector(40, 6);
  var touchWave = waveDetector(30, 4);
  document.addEventListener('mousemove', function (e) { mouseWave(e.clientX); }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (e.touches.length === 1) touchWave(e.touches[0].clientX); }, { passive: true });
  var surfTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    surfTyped = (surfTyped + e.key.toLowerCase()).slice(-4);
    if (surfTyped === 'surf') { surfTyped = ''; surf(); }
  });
  if (hashHas('surf')) setTimeout(surf, 1000);

  // ===================== Even more Mookie =====================
  // Roomba Rider, Hide and Seek, Treat Yo Self, Nose Print and Stop, Thief!
  // Test links: #roomba, #treats, #face, #thief (hide and seek is always on: scroll down and look).
  MOOKIE_PAL.L = '#4dff88';
  MOOKIE_PAL.p = '#e88aa8';
  MOOKIE_PAL.P = '#c45a7c';
  MOOKIE_PAL.f = '#2c1b0e';                 // the near-black of his muzzle
  ART.loafAwake = [
    '..................................',
    '..................................',
    '.....................k......k.....',
    '....................kck....kck....',
    '....................kck.kkkkck....',
    '........kkkkkkkkkkkkccckdddccck...',
    '.....kkkmmmmmmmmmmmkkkdddddddkk...',
    '....kmmmmmmmmmmmmmmmmmdddddddddk..',
    '...kmmmmmmmmmmmmmmmmdddmmmmmdddk..',
    '..kdddddmmmmmmmdddddddmmmmmmmdddk.',
    '.kdddddddddddddddddddmkkkmkkkmddk.',
    '.kdddddddddddddddddddmbbBmbbBmddk.',
    '.kdddddddddddddddddddmmmcecmmmddk.',
    '.kddddddddddddddddddddmmcccmmddk..',
    '..kcdddddddddddddddddddmmmmmdddk..',
    '...kccccccccccccccccccdcccccckk...',
    '....kcccccccccccccccccccccccck....',
    '.....kkkdddddddddddkkkkkkkkkk.....'
  ];
  ART.roombacat = [
    '........................................',
    '........................................',
    '........................k......k........',
    '.......................kck....kck.......',
    '.......................kck.kkkkck.......',
    '...........kkkkkkkkkkkkccckdddccck......',
    '........kkkmmmmmmmmmmmkkkdddddddkk......',
    '.......kmmmmmmmmmmmmmmmmmdddddddddk.....',
    '......kmmmmmmmmmmmmmmmmdddmmmmmdddk.....',
    '.....kdddddmmmmmmmdddddddmmmmmmmdddk....',
    '....kdddddddddddddddddddmkkkmkkkmddk....',
    '....kdddddddddddddddddddmbbBmbbBmddk....',
    '....kdddddddddddddddddddmmmcecmmmddk....',
    '....kddddddddddddddddddddmmcccmmddk.....',
    '.....kcdddddddddddddddddddmmmmmdddk.....',
    '......kccccccccccccccccccdcccccckk......',
    '......kkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
    '...kkkYYYYYYYYYYYYYYYLLYYYYYYYYYYYkkk...',
    '.kkYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYkk.',
    'kyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyk',
    '.kkyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyykk.',
    '...kkkkkk......................kkkkkk...',
    '....kkkk........................kkkk....'
  ];
  ART.peek = [
    '...k.....k...',
    '..kdk...kdk..',
    '.kdddk.kDdk..',
    '.kDdDkkkkDk..',
    '.kDDkddddkk..',
    '.kkkddmmmdk..',
    'kddddbmmmbdk.',
    'ddddmBmccBmk.'
  ];
  ART.peekBlink = [
    '...k.....k...',
    '..kdk...kdk..',
    '.kdddk.kDdk..',
    '.kDdDkkkkDk..',
    '.kDDkddddkk..',
    '.kkkddmmmdk..',
    'kddddkmmmkdk.',
    'ddddmmmccmmk.'
  ];
  ART.treat = [
    '.kkkk.kk.',
    'kqoooOkqk',
    'koooOOkk.',
    '.kkkk.kk.'
  ];
  ART.cursor = [
    'k.......',
    'kk......',
    'kwk.....',
    'kwwk....',
    'kwwwk...',
    'kwwwwk..',
    'kwwwwwk.',
    'kwwwwwwk',
    'kwwwkkkk',
    'kwkwk...',
    'kk.kwk..',
    '....kk..'
  ];
  ART.face = [
    '.....kck......................kck.....',
    '.....kck......................kck.....',
    '.....kcck....................kcck.....',
    '.....kccck..................kccck.....',
    '....kcccck..................kcccck....',
    '....kcDDcck................kccDDck....',
    '....kcDDcck................kccDDck....',
    '....kcDDDcck....kkkkkk....kccDDDck....',
    '...kccDDDDcckkkkddmmddkkkkccDDDDcck...',
    '...kcDDDDDcckdddddmmdddddkccDDDDDck...',
    '...kcDDDDDdddddddmmmmdddddddDDDDDck...',
    '...kcDDDDddddddddmmmmddddddddDDDDck...',
    '..kccDDDdddddddddmmmmdddddddddDDDcck..',
    '..kccccdddddddddmmmmmmdddddddddcccck..',
    '..kcccddddddddddmmmmmmddddddddddccck..',
    '.kckkdddddddddddmmmmmmdddddddddddkkck.',
    '..kkddddddddddddmmmmmmddddddddddddkk..',
    '...kddddmmmmmmmmmccccmmmmmmmmmddddk...',
    '...kdddmkbbbbbmmmccccmmmbbbbbkmdddk...',
    '..kddddmbbwkkbbkcccccckbbwkbbbmddddk..',
    '..kdddmmbbbkkbbkcccccckbbkkbbbmmdddk..',
    '..kddddmkBBkkBBmccccccmBBkkBBkmddddk..',
    '..kddddmmmkBBkmccccccccmkBBkmmmddddk..',
    '...kdddddmmmmmccccccccccmmmmmdddddk...',
    '...kddddddddmcccffffffcccmddddddddk...',
    '...kddddddddmccffeeeeffccmddddddddk...',
    '....kwwwWWWdmccfffeefffccmdWWWwwwk....',
    '..wwwdddddddmccfffeefffccmdddddddwww..',
    '.....kdwWWWdmccffkffkffccmdWWWwdk.....',
    '..wwwwwdddddmccccffffccccmdddddwwwww..',
    '.......kddddmccccccccccccmddddk.......',
    '........kkdmmccccccccccccmmdkk........',
    '..........kkmccccccccccccmkk..........',
    '............kkkkcccccckkkk............'
  ];
  ART.squish = [
    '.....kck......................kck.....',
    '.....kck......................kck.....',
    '.....kcck....................kcck.....',
    '.....kccck..................kccck.....',
    '....kcccck..................kcccck....',
    '....kcDDcck................kccDDck....',
    '....kcDDcck................kccDDck....',
    '....kcDDDcck....kkkkkk....kccDDDck....',
    '...kccDDDDcckkkkddmmddkkkkccDDDDcck...',
    '...kcDDDDDcckdddddmmdddddkccDDDDDck...',
    '...kcDDDDDdddddddmmmmdddddddDDDDDck...',
    '...kcDDDDddddddddmmmmddddddddDDDDck...',
    '..kccDDDdddddddddmmmmdddddddddDDDcck..',
    '..kccccdddddddddmmmmmmdddddddddcccck..',
    '..kcccddddddddddmmmmmmddddddddddccck..',
    '.kckkdddddddddddmmmmmmdddddddddddkkck.',
    '..kkddddddddddddmmmmmmddddddddddddkk..',
    '...kddddmmmmmmmmmccccmmmmmmmmmddddk...',
    '...kdddmmmmmmmmmmccccmmmmmmmmmmdddk...',
    '..kddddmffkfmmmmccccccmmmmkfffmddddk..',
    '..kdddmmfkfkfffmccccccmffkfkffmmdddk..',
    '..kddddmkmmmkmmmccccccmmkmmmkmmddddk..',
    '..kddddmmmmmmmmccccccccmmmmmmmmddddk..',
    '...kdddddmmmmmccccccccccmmmmmdddddk...',
    '...kddddddddmcccffffffcccmddddddddk...',
    '...kddddddddmcceeeeeeeeccmddddddddk...',
    '....kwwwWWWdmcceeeeeeeeccmdWWWwwwk....',
    '..wwwdddddddmccfkkkkkkfccmdddddddwww..',
    '.....kdwWWWdmccffffffffccmdWWWwdk.....',
    '..wwwwwdddddmccccffffccccmdddddwwwww..',
    '.......kddddmccccccccccccmddddk.......',
    '........kkdmmccccccccccccmmdkk........',
    '..........kkmccccccccccccmkk..........',
    '............kkkkcccccckkkk............'
  ];
  ART.tongue = [
    '..kkkkk..',
    '.kpppppk.',
    'kpppPpppk',
    'kpppPpppk',
    'kpppPpppk',
    'kpppppppk',
    'kpppppppk'
  ];
  ART.fog = [
    '......w......',
    '...w.w.w.w...',
    '..w.w.w.w.w..',
    '.w.w.w.w.w.w.',
    '..w.wwwww.w..',
    '.w.wwwwwww.w.',
    'w.w.wwwww.w.w',
    '.w.wwwwwww.w.',
    '..w.wwwww.w..',
    '.w.w.w.w.w.w.',
    '..w.w.w.w.w..',
    '...w.w.w.w...',
    '......w......'
  ];
  ART.smudge = [
    '.w.w.w.',
    'w.w.w.w',
    '.w.w.w.',
    'w.w.w.w',
    '.w.w.w.'
  ];
  HAT_SPOTS.roombacat = [21, 0];
  HAT_SPOTS.face = [13, 3];
  HAT_SPOTS.squish = [13, 3];
  // a bed of filtered noise (the Roomba's whir)
  function noiseBed(seconds, freq, q, vol) {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var t0 = ctx.currentTime + 0.02;
      var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, seconds + 0.2);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.4);
      gn.gain.setValueAtTime(vol, t0 + seconds - 0.6);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      n.connect(bp); bp.connect(gn); gn.connect(ctx.destination);
      n.start(t0); n.stop(t0 + seconds + 0.1);
    } catch (err) {}
  }
  // a crunch: a tiny burst of bright noise
  function buildCrunch(ctx, out, t0) {
    var n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx, 0.12);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.2;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(0.9, t0 + 0.004);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    n.connect(bp); bp.connect(gn); gn.connect(out);
    n.start(t0); n.stop(t0 + 0.12);
    return [n];
  }
  // a little growl: a low buzzy tone that rumbles (for the tug of war)
  function growl() {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var t0 = ctx.currentTime + 0.02;
      var o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(95 + Math.random() * 20, t0);
      o.frequency.linearRampToValueAtTime(80, t0 + 0.5);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      var trem = ctx.createGain(); trem.gain.value = 0.5;
      var lfo = ctx.createOscillator(); lfo.frequency.value = 24;
      var lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.5;
      lfo.connect(lfoAmt); lfoAmt.connect(trem.gain);
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.22, t0 + 0.06);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
      o.connect(lp); lp.connect(trem); trem.connect(gn); gn.connect(ctx.destination);
      o.start(t0); lfo.start(t0); o.stop(t0 + 0.6); lfo.stop(t0 + 0.6);
    } catch (err) {}
  }
  var pointerNowX = window.innerWidth / 2, pointerNowY = window.innerHeight / 2, pointerStillSince = performance.now(), pointerTarget = null;
  document.addEventListener('mousemove', function (e) {
    pointerNowX = e.clientX; pointerNowY = e.clientY;
    pointerStillSince = performance.now();
    pointerTarget = e.target;
  }, { passive: true });

  // --- Roomba Rider: a robot vacuum bumbles along the bottom of the screen with Mookie loafing on
  // top, looking unimpressed. It bonks into the far side, turns round and wanders off. Double-click
  // the "floor" (the bottom fifth of the screen) to call it (then it needs a minute's rest), or wait:
  // it sometimes comes by on its own (40% chance, first 2-4 minutes in, then every 5-8 minutes).
  var roombaOn = false;
  var roombaRest = 0;
  function roomba(force) {
    if (roombaOn || (!force && performance.now() < roombaRest) || !claimMookie('roomba')) return false;
    roombaOn = true;
    foundEgg('roomba');
    var P = artPx();
    var size = artSize('roombacat', P), w = size[0], h = size[1];
    // the outer box only moves; the picture inside it does the turning round and the bonk wobble
    // (flipping or rotating the moving box itself would also flip/rotate where it is on screen)
    var el = document.createElement('div');
    el.className = 'roomba';
    el.setAttribute('aria-hidden', 'true');
    var pic = artDiv('roombacat', P, 'roomba-pic');
    el.appendChild(pic);
    document.body.appendChild(el);
    var x = -w, dir = 1, bonked = false, pause = 0, last = performance.now();
    var speed = Math.max(90, window.innerWidth * 0.1);
    noiseBed((window.innerWidth * 2 + w * 2) / speed + 1, 1400, 2.5, 0.05);
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var vw = window.innerWidth, vh = window.innerHeight;
      if (pause > 0) {
        pause -= dt;
        if (pause <= 0) { dir = -dir; pic.classList.toggle('is-left', dir < 0); }
      } else {
        x += dir * speed * dt;
      }
      if (!bonked && dir > 0 && x + w >= vw) {
        x = vw - w;
        bonked = true;
        pause = 0.8;
        pic.classList.remove('is-bonk');
        void pic.offsetWidth;
        pic.classList.add('is-bonk');
        playCatSound(buildThud, 0.35);
        popWord('bonk', x + w * 0.8, vh - h - 34);
      }
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(vh - h) + 'px)';
      if (bonked && dir < 0 && x < -w) {
        el.remove();
        roombaOn = false;
        roombaRest = performance.now() + 60000;   // a minute's break before he can be called again
        releaseMookie('roomba');
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  }
  document.addEventListener('dblclick', function (e) {
    if (isInteractive(e.target) || (e.target.closest && e.target.closest('.peek-spot, .is-thief, .mookie-box'))) return;
    if (e.clientY < window.innerHeight * 0.8) return;          // only on the "floor": the bottom fifth of the screen
    if (roomba()) { try { window.getSelection().removeAllRanges(); } catch (err) {} }   // (a double-click also selects a word)
  });
  (function roombaVisits() {
    setTimeout(function visit() {
      if (!document.hidden && !reduceMotion && Math.random() < 0.4) roomba();
      setTimeout(visit, 300000 + Math.random() * 180000);
    }, 120000 + Math.random() * 120000);
    if (hashHas('roomba')) setTimeout(function () { roomba(true); }, 1200);
  })();

  // --- Hide and Seek: on every visit Mookie hides somewhere far down the page, just his ears
  // and eyes peeking over the top of a random band. Click him and he pops out. He ducks out of
  // sight while he's busy being Mookie somewhere else, and hides somewhere new a while after.
  var peekSpot = null;
  function hideMookie() {
    var bands = loop.querySelectorAll('.blocks');
    if (bands.length < 8) return;
    var band = bands[5 + Math.floor(Math.random() * (bands.length - 7))];   // (phones clip anything poking out of a band, so he sits inside the one above the line)
    var P = Math.round(artPx() * 1.4);
    var size = artSize('peek', P);
    var spot = document.createElement('div');
    spot.className = 'peek-spot';
    spot.setAttribute('aria-hidden', 'true');
    spot.style.width = size[0] + 'px';
    spot.style.height = size[1] + 'px';
    spot.style.bottom = '0px';                         // sits on the line between this band and the next
    spot.style.left = (8 + Math.random() * 78).toFixed(1) + '%';
    var face = artDiv('peek', P);
    spot.appendChild(face);
    band.appendChild(spot);
    peekSpot = spot;
    var blink = function () {
      if (peekSpot !== spot) return;
      setArt(face, 'peekBlink', P);
      setTimeout(function () { setArt(face, 'peek', P); }, 160);
      setTimeout(blink, 2200 + Math.random() * 2600);
    };
    setTimeout(blink, 2000);
    spot.addEventListener('click', function (e) {
      e.stopPropagation();                         // (so the band doesn't shuffle its cat too)
      if (spot.classList.contains('is-ducked') || !claimMookie('hide')) return;
      var r = spot.getBoundingClientRect();
      spot.remove();
      peekSpot = null;
      foundEgg('hide');
      playSample('chirp', 0.9);
      var fw = 38 * P, fh = 32 * P;
      var dir = r.left + r.width / 2 < window.innerWidth / 2 ? -1 : 1;   // off to the nearer side
      var wk = makeWalker(P, dir < 0 ? 'is-left' : '');
      wk.classList.add('is-airborne');
      var ground = r.bottom - fh, x = r.left + r.width / 2 - fw / 2;
      popWord('mrrp! found me', x + fw / 2, ground - 30);
      var t0 = performance.now(), last = t0;
      var step = function (now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        var t = (now - t0) / 1000, y = ground;
        if (t < 0.55) {
          var u = t / 0.55;
          y = ground + fh * 0.5 * (1 - u) * (1 - u) - fh * 0.9 * 4 * u * (1 - u) * 0.6;   // pops up out of hiding
        } else {
          wk.classList.remove('is-airborne');
          x += dir * fw * 1.8 * dt;
        }
        placeWalker(wk, x, y);
        if (x > window.innerWidth || x < -fw) {
          wk.remove();
          releaseMookie('hide');
          setTimeout(hideMookie, 25000 + Math.random() * 20000);
          return;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  setInterval(function () {                          // duck while he's off being Mookie elsewhere
    if (peekSpot) peekSpot.classList.toggle('is-ducked', !mookieFree());
  }, 300);
  setTimeout(hideMookie, 1500);

  // --- Treat Yo Self: shake your phone (or type "treats") and pixel treats rain down and scatter
  // along the bottom. Mookie dashes in and eats them one by one, then trots off happy. iPhones only
  // let a page feel the shake after asking, and only from a tap, so they get asked the first time
  // you pet the footer cat.
  function treats() {
    if (!claimMookie('treats')) return;
    foundEgg('treats');
    var P = artPx(), fw = 38 * P, fh = 32 * P;
    var ts = artSize('treat', P);
    var vw = window.innerWidth, vh = window.innerHeight;
    var items = [];
    var n = 7 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      var el = artDiv('treat', P, 'treat');
      document.body.appendChild(el);
      items.push({ el: el, x: vw * (0.14 + 0.74 * (i + Math.random() * 0.8) / n), y: -ts[1] - Math.random() * vh * 0.5, vy: 0, rot: Math.random() * 360, spin: (Math.random() - 0.5) * 600, bounces: 0, eaten: false });
    }
    var floor = vh - ts[1];
    var wk = null, wx = -fw, eating = 0, last = performance.now(), start = last, ate = 0, leaving = false;
    var nomWords = ['crunch', 'nom', 'crunch!', 'nom nom'];
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      items.forEach(function (it) {
        if (it.eaten) return;
        if (it.bounces < 3) {
          it.vy += 1900 * dt;
          it.y += it.vy * dt;
          it.rot += it.spin * dt;
          if (it.y >= floor) {
            it.y = floor;
            if (it.vy > 120) { it.vy = -it.vy * 0.32; it.spin *= 0.4; it.bounces++; if (it.bounces === 1) playCatSound(buildThud, 0.06); }
            else { it.vy = 0; it.bounces = 3; it.rot = Math.round(it.rot / 180) * 180; }
          }
        }
        it.el.style.transform = 'translate(' + Math.round(it.x - ts[0] / 2) + 'px,' + Math.round(it.y) + 'px) rotate(' + Math.round(it.rot) + 'deg)';
      });
      if (!wk && now - start > 1500) {
        wk = makeWalker(P);
        wk.style.setProperty('--pace', '600ms');
      }
      if (wk) {
        if (eating > 0) {
          eating -= dt;
          if (eating <= 0) { wk.classList.remove('is-standing'); }
        } else {
          var next = null;
          for (var j = 0; j < items.length; j++) if (!items[j].eaten && (!next || items[j].x < next.x)) next = items[j];
          var mouth = wx + fw * 0.88;
          if (next && mouth >= next.x && next.bounces >= 3) {
            next.eaten = true;
            next.el.remove();
            ate++;
            eating = 0.45;
            wk.classList.add('is-standing');
            playCatSound(buildCrunch, 0.25);
            popWord(nomWords[ate % nomWords.length], mouth, vh - fh - 26);
          } else if (!next && !leaving) {
            leaving = true;
            eating = 0.8;
            wk.classList.add('is-standing');
            playSample('chirp', 0.9);
            popWord('mrrp!', wx + fw * 0.7, vh - fh - 30);
          } else if (!(next && mouth >= next.x)) {
            wx += fw * 2 * dt;
          }
        }
        placeWalker(wk, wx, vh - fh);
        if (leaving && eating <= 0 && wx > vw) {
          wk.remove();
          releaseMookie('treats');
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  var lastAcc = null, shakes = [];
  function onMotion(e) {
    var a = e.accelerationIncludingGravity;
    if (!a || a.x === null) return;
    if (lastAcc) {
      var d = Math.abs(a.x - lastAcc.x) + Math.abs(a.y - lastAcc.y) + Math.abs(a.z - lastAcc.z);
      var now = performance.now();
      if (d > 25 && (!shakes.length || now - shakes[shakes.length - 1] > 120)) shakes.push(now);
      while (shakes.length && now - shakes[0] > 1200) shakes.shift();
      if (shakes.length >= 3) { shakes = []; treats(); }
    }
    lastAcc = { x: a.x, y: a.y, z: a.z };
  }
  if (window.DeviceMotionEvent) {
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      if (footerCatEl) {
        var askMotion = function () {
          footerCatEl.removeEventListener('click', askMotion);
          DeviceMotionEvent.requestPermission().then(function (r) {
            if (r === 'granted') window.addEventListener('devicemotion', onMotion);
          }).catch(function () {});
        };
        footerCatEl.addEventListener('click', askMotion);
      }
    } else {
      window.addEventListener('devicemotion', onMotion);
    }
  }
  var treatTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    treatTyped = (treatTyped + e.key.toLowerCase()).slice(-5);
    if (treatTyped === 'treat') { treatTyped = ''; treats(); }
  });
  if (hashHas('treats')) setTimeout(treats, 1000);

  // --- Nose Print: leave the mouse resting in the middle of the screen for 4 seconds (or tap with
  // two fingers on a phone) and Mookie's big face rises up and presses against the glass: nose
  // squashed flat, eyes squeezed happily shut, breath fogging it up, then one big lick up the glass,
  // and he's gone. The pixel smudges he left on the glass fade after.
  var faceTimer = null;
  document.addEventListener('mousemove', function (e) {
    clearTimeout(faceTimer);
    var vw = window.innerWidth, vh = window.innerHeight;
    if (Math.abs(e.clientX - vw / 2) > vw * 0.09 || Math.abs(e.clientY - vh / 2) > vh * 0.12) return;
    if (bandText(e.target) || isInteractive(e.target)) return;   // resting on words is the paw's trick
    faceTimer = setTimeout(glassFace, 4000);
  }, { passive: true });
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) glassFace();
  }, { passive: true });
  function glassFace() {
    if (!claimMookie('face')) return;
    foundEgg('face');
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = Math.max(5, Math.floor(Math.min(vw * 0.9, vh * 0.75) / 38));
    var size = artSize('face', P);
    var pad = artRows('face').length - 34;          // (room for the Santa hat in December)
    var wrap = document.createElement('div');
    wrap.className = 'glass-face';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.width = size[0] + 'px';
    wrap.style.height = size[1] + 'px';
    var left = Math.round(vw / 2 - size[0] / 2), top = Math.round(vh - size[1] * 0.92);
    wrap.style.left = left + 'px';
    wrap.style.top = top + 'px';
    var img = artDiv('face', P);
    wrap.appendChild(img);
    // one big lick: the tongue comes up out of his mouth, flat against the glass
    var tongue = artDiv('tongue', P, 'glass-tongue');
    tongue.style.left = (15 * P) + 'px';
    tongue.style.top = ((22 + pad) * P) + 'px';
    wrap.appendChild(tongue);
    document.body.appendChild(wrap);
    void wrap.offsetWidth;
    wrap.classList.add('is-up');
    var smudges = [];
    var onGlass = function (name, gx, gy, cls) {    // pixel marks left on the glass (they stay after he goes)
      var d = artDiv(name, P, cls);
      d.style.left = Math.round(left + gx * P) + 'px';
      d.style.top = Math.round(top + (gy + pad) * P) + 'px';
      document.body.appendChild(d);
      smudges.push(d);
      return d;
    };
    setTimeout(function () {                        // presses up against the glass: nose squashed, eyes squeezed
      setArt(img, 'squish', P);
      wrap.classList.add('is-pressed');
      playSample('purr', 0.5);
      onGlass('fog', 13, 19, 'glass-fog');          // his breath fogging it up
    }, 900);
    setTimeout(function () { tongue.classList.add('is-out'); popWord('*lick*', left + 19.5 * P, top + (13 + pad) * P); }, 1800);
    setTimeout(function () { tongue.classList.remove('is-out'); onGlass('smudge', 16, 22, 'glass-smudge'); }, 2750);
    setTimeout(function () { setArt(img, 'face', P); wrap.classList.remove('is-pressed'); }, 3200);
    setTimeout(function () { wrap.classList.remove('is-up'); }, 3600);
    setTimeout(function () { wrap.remove(); releaseMookie('face'); }, 4300);
    setTimeout(function () {                        // the smudges fade away
      smudges.forEach(function (d) { d.classList.add('is-gone'); });
      setTimeout(function () { smudges.forEach(function (d) { d.remove(); }); }, 2600);
    }, 5200);
  }
  if (hashHas('face')) setTimeout(glassFace, 1000);

  // --- Stop, Thief!: (mouse only) now and then, when the pointer is resting, Mookie runs in,
  // grabs it in his mouth and runs off with it. The pointer's gone, but a faint ghost of it shows
  // where it really is, tied to his mouth: click him, or win the tug of war by pulling away (he
  // braces, shakes and growls), and he lets go. If you leave it, he gives it back after a bit.
  var canThieve = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function cursorThief() {
    if (!claimMookie('thief')) return false;
    var P = artPx(), fw = 38 * P, fh = 32 * P;
    var vw = window.innerWidth, vh = window.innerHeight;
    var tx = pointerNowX, ty = pointerNowY;
    var dir = tx < vw / 2 ? 1 : -1;                  // comes in from the nearer side
    var wk = makeWalker(P, 'is-thief' + (dir < 0 ? ' is-left' : ''));
    wk.style.setProperty('--pace', '420ms');
    var cur = artDiv('cursor', P, 'stolen-cursor');
    wk.appendChild(cur);
    var y = Math.max(0, Math.min(vh - fh, ty - fh * 0.53));
    var x = dir > 0 ? -fw : vw;
    var phase = 'grab', stopX = 0, giveUp = null, last = performance.now();
    // tug of war: while he has it, your real pointer shows as a faint ghost on the end of a line from
    // his mouth. Pull away and he braces, shakes and growls; pull hard enough and he lets go.
    var tug = 0, tugNeed = Math.max(1600, vw * 1.4), lastGrowl = 0, lastGrr = 0, pulling = 0;
    var ghost = artDiv('cursor', Math.max(2, Math.round(P / 2)), 'tug-ghost');
    var rope = document.createElement('div');
    rope.className = 'tug-rope';
    rope.setAttribute('aria-hidden', 'true');
    rope.style.height = Math.max(2, Math.round(P / 2)) + 'px';
    var gx = tx, gy = ty;
    var onPull = function (e) {
      var nx = e.clientX, ny = e.clientY;
      var mx = mouthX(), my = y + fh * 0.5;
      var before = Math.hypot(gx - mx, gy - my), after = Math.hypot(nx - mx, ny - my);
      var moved = Math.hypot(nx - gx, ny - gy);
      gx = nx; gy = ny;
      if (phase !== 'sit' && phase !== 'run') return;
      tug += moved * (after > before ? 1 : 0.35);           // pulling away counts most
      pulling = 0.25;
      if (tug >= tugNeed) finish(true, true);
    };
    document.addEventListener('mousemove', onPull, { passive: true });
    var mouthX = function () { return dir > 0 ? x + fw * 0.9 : x + fw * 0.1; };
    var finish = function (caught, wonTug) {
      if (phase === 'gone' || phase === 'leave') return;
      clearTimeout(giveUp);
      phase = 'leave';
      document.removeEventListener('mousemove', onPull);
      ghost.remove();
      rope.remove();
      wk.classList.remove('is-tugging');
      wk.firstChild.style.rotate = '';
      document.documentElement.classList.remove('cursor-stolen');
      wk.classList.remove('is-standing', 'is-carrying');
      cur.classList.add('is-dropped');
      if (caught) { foundEgg('thief'); popWord(wonTug ? 'ok ok, yours' : 'fine...', x + fw / 2, y - 26); }
      else popWord('pfft', x + fw / 2, y - 26);
      setTimeout(function () { cur.remove(); }, 700);
    };
    wk.addEventListener('click', function (e) { e.stopPropagation(); if (phase === 'sit' || phase === 'run') finish(true); });
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (phase === 'grab') {
        x += dir * fw * 2.6 * dt;
        if ((dir > 0 && mouthX() >= tx) || (dir < 0 && mouthX() <= tx)) {
          phase = 'run';
          document.documentElement.classList.add('cursor-stolen');
          wk.classList.add('is-carrying');
          popWord('mine!', x + fw / 2, y - 26);
          document.body.appendChild(rope);
          document.body.appendChild(ghost);
          stopX = dir > 0 ? Math.min(vw - fw * 1.1, x + vw * 0.35) : Math.max(fw * 0.1, x - vw * 0.35);
          giveUp = setTimeout(function () { finish(false); }, 12000);
        }
      } else if (phase === 'run') {
        x += dir * fw * 2.2 * dt;
        if ((dir > 0 && x >= stopX) || (dir < 0 && x <= stopX)) {
          phase = 'sit';
          wk.classList.add('is-standing');
        }
      } else if (phase === 'leave') {
        x += dir * fw * 2.2 * dt;
        if (x > vw || x < -fw) {
          phase = 'gone';
          wk.remove();
          releaseMookie('thief');
          return;
        }
      }
      placeWalker(wk, x, y);
      if (phase === 'run' || phase === 'sit') {
        // the line from the cursor in his mouth to where your pointer really is
        var mx = mouthX() + (dir > 0 ? P * 2 : -P * 2), my = y + fh * 0.5;
        var len = Math.hypot(gx - mx, gy - my), ang = Math.atan2(gy - my, gx - mx);
        rope.style.width = Math.round(len) + 'px';
        rope.style.transform = 'translate(' + Math.round(mx) + 'px,' + Math.round(my) + 'px) rotate(' + ang.toFixed(3) + 'rad)';
        ghost.style.transform = 'translate(' + Math.round(gx) + 'px,' + Math.round(gy) + 'px)';
        pulling -= dt;
        var straining = pulling > 0 && phase === 'sit';
        wk.classList.toggle('is-tugging', straining);
        rope.classList.toggle('is-taut', straining);
        // he leans back, away from the pull, more the harder you've pulled
        var lean = straining ? (gx > mx ? -1 : 1) * (4 + 8 * Math.min(1, tug / tugNeed)) : 0;
        wk.firstChild.style.rotate = lean.toFixed(1) + 'deg';
        if (straining && now - lastGrowl > 650) { lastGrowl = now; growl(); }
        if (straining && now - lastGrr > 1300) { lastGrr = now; popWord(pick(['grrr', 'grrrr!', 'mrrrgh', 'nope']), x + fw / 2, y - 26); }
      }
      requestAnimationFrame(tick);
    };
    placeWalker(wk, x, y);
    requestAnimationFrame(tick);
    return true;
  }
  if (canThieve) {
    var thiefDue = performance.now() + (hashHas('thief') ? 1500 : 50000 + Math.random() * 50000);
    setInterval(function () {
      var now = performance.now();
      if (now < thiefDue || document.hidden || !mookieFree()) return;
      if (now - pointerStillSince < 1000 || (pointerTarget && isInteractive(pointerTarget))) return;
      if (cursorThief()) thiefDue = now + 150000 + Math.random() * 90000;
    }, 500);
  }

  // --- Mookie Knievel: type "vroom" (more o's, more speed: "vroooooom"), or on a phone hold a
  // finger still for half a second then drag it sideways like a throttle, or press V while the
  // running cat is out and he hops on mid-run. Mookie in goggles on a pixel motorbike: the page
  // turns into a sideways course about 6 screens long (see moto() below).
  MOOKIE_PAL.h = '#ffe66b';                 // the headlight
  ART.motoA = [
    '......................kkk.........................',
    '...................kkkccckkkkk....................',
    '..................kcckkkDDcccck...................',
    '...................kkcccccDDDDckkkk...............',
    '.....................kkcccccdddddddk..............',
    '.......................kkccdddddkkkdk.............',
    '.........................kdddddkwGGkdk............',
    '................kkkkkkkkkkdkkkkkGGGkk.............',
    '......kkk....kkkmmmmmmmmmddddddkGGGkmk............',
    '..k..kccck..kcmmmmmmmmmmmmdddddmkkkffek...........',
    '.kckkkcccckkccmmmmmmmmmmmddddddmmmfffek...........',
    '.kcccckkkccccddddddddddddddddddmmmffkk............',
    '..kccck..kcckdddddddddddddccdddddmmkkk............',
    '...kkk....kkkdddddddddddddcccccdcccYYkkkk.........',
    '.............kddddddddddddcckkkkkkkYYkhhhk........',
    '..........kkkkkdccdddddddddkkkk...kYYkhhhhk.......',
    '.........krrrrkkcccdddddssssssskk.kYYYhhhk........',
    '.........krrrrEEEcccEErrrrrrrrrrrk.kYYkkk.........',
    '..........kkEEEEEcccEErrrrrrrrrrrk.kYYk...........',
    '............kkkkkkcccrrrrrrrrrrrrk.kYYYk.kk.......',
    '.........kkkk....kyccYYYYYYYYkkkk.krrkkkkrrk......',
    '...k...kkkkkkkk..kyYyyyYyyyYyk.....kkkkkkkk.......',
    '..kykkkkkYYYYkkkkkYyyyYyyyYyyk....kkkYYYYkkk......',
    '..kyYYkkYkkykYkkyyyyyYyyyYyyyk....kkYkkykYkk......',
    '...kYkkYk.kykkYkkyyyYyyyYyyyYk...kkYk.kykkYkk.....',
    '....kkkYkkyykkYkkyyYyyyYyyyYyk...kkYkkyykkYkk.....',
    '.....kkYyyyyyyykkkkkkkkkkkkkk....kkYyyyyyyykk.....',
    '.....kkYkkyykkYkk................kkYkkyykkYkk.....',
    '.....kkYk.kykkYkk................kkYk.kykkYkk.....',
    '......kkYkkykYkk..................kkYkkykYkk......',
    '......kkkYYYYkkk..................kkkYYYYkkk......',
    '.......kkkkkkkk....................kkkkkkkk.......',
    '.........kkkk........................kkkk.........',
    '..................................................'
  ];
  ART.motoB = [
    '......................kkk.........................',
    '...................kkkccckkkkk....................',
    '..................kcckkkDDcccck...................',
    '...................kkcccccDDDDckkkk...............',
    '.....................kkcccccdddddddk..............',
    '.......................kkccdddddkkkdk.............',
    '.........................kdddddkwGGkdk............',
    '................kkkkkkkkkkdkkkkkGGGkk.............',
    '.....kkk....kkkkmmmmmmmmmddddddkGGGkmk............',
    '....kccck..kccmmmmmmmmmmmmdddddmkkkffek...........',
    '..kkccccckkcccmmmmmmmmmmmddddddmmmfffek...........',
    '.kccckkkcccckddddddddddddddddddmmmffkk............',
    '.kcck...kcckkdddddddddddddccdddddmmkkk............',
    '..kk.....kk.kdddddddddddddcccccdcccYYkkkk.........',
    '.............kddddddddddddcckkkkkkkYYkhhhk........',
    '..........kkkkkdccdddddddddkkkk...kYYkhhhhk.......',
    '.........krrrrkkcccdddddssssssskk.kYYYhhhk........',
    '.........krrrrEEEcccEErrrrrrrrrrrk.kYYkkk.........',
    '..........kkEEEEEcccEErrrrrrrrrrrk.kYYk...........',
    '............kkkkkkcccrrrrrrrrrrrrk.kYYYk.kk.......',
    '.........kkkk....kyccYYYYYYYYkkkk.krrkkkkrrk......',
    '...k...kkkkkkkk..kyYyyyYyyyYyk.....kkkkkkkk.......',
    '..kykkkkkYYYYkkkkkYyyyYyyyYyyk....kkkYYYYkkk......',
    '..kyYYkkYkkkkYkkyyyyyYyyyYyyyk....kkYkkkkYkk......',
    '...kYkkYykkkkyYkkyyyYyyyYyyyYk...kkYykkkkyYkk.....',
    '....kkkYkyyyykYkkyyYyyyYyyyYyk...kkYkyyyykYkk.....',
    '.....kkYkkyykkYkkkkkkkkkkkkkk....kkYkkyykkYkk.....',
    '.....kkYkyyyykYkk................kkYkyyyykYkk.....',
    '.....kkYykkkkyYkk................kkYykkkkyYkk.....',
    '......kkYkkkkYkk..................kkYkkkkYkk......',
    '......kkkYYYYkkk..................kkkYYYYkkk......',
    '.......kkkkkkkk....................kkkkkkkk.......',
    '.........kkkk........................kkkk.........',
    '..................................................'
  ];
  HAT_SPOTS.motoA = [24, -2];
  // Superman (a Mookie Knievel trick): the bike with nobody on it, and Mookie stretched out flat
  // behind it holding the handlebars (drawn as a layer on top, SUPER_AT art pixels from the bike's corner)
  ART.motoBareA = [
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '...................................YYkkkk.........',
    '..................................kYYkhhhk........',
    '..........kkkkk.kkkkkkkkkkkkkkk...kYYkhhhhk.......',
    '.........krrrrkkrrrrrrrrssssssskk.kYYYhhhk........',
    '.........krrrrrrrrrrrrrrrrrrrrrrrk.kYYkkk.........',
    '..........kk..........rrrrrrrrrrrk.kYYk...........',
    '.................k...rrrrrrrrrrrrk.kYYYk.kk.......',
    '.................ky..YYYYYYYYkkkk.krrkkkkrrk......',
    '...k....kkkkkk...kyYyyyYyyyYyk.....kkkkkkkk.......',
    '..kykkkkkYYYYkkkkkYyyyYyyyYyyk.....kkYYYYkk.......',
    '..kyYYkkYkkykYkkyyyyyYyyyYyyyk....kkYkkykYkk......',
    '...kYkkYk.kykkYkkyyyYyyyYyyyYk....kYk.kykkYk......',
    '....kkkYkkyykkYkkyyYyyyYyyyYyk....kYkkyykkYk......',
    '......kYyyyyyyykkkkkkkkkkkkkk.....kYyyyyyyyk......',
    '......kYkkyykkYk..................kYkkyykkYk......',
    '......kYk.kykkYk..................kYk.kykkYk......',
    '......kkYkkykYkk..................kkYkkykYkk......',
    '.......kkYYYYkk....................kkYYYYkk.......',
    '........kkkkkk......................kkkkkk........',
    '..................................................',
    '..................................................'
  ];
  ART.motoBareB = [
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
    '...................................YYkkkk.........',
    '..................................kYYkhhhk........',
    '..........kkkkk.kkkkkkkkkkkkkkk...kYYkhhhhk.......',
    '.........krrrrkkrrrrrrrrssssssskk.kYYYhhhk........',
    '.........krrrrrrrrrrrrrrrrrrrrrrrk.kYYkkk.........',
    '..........kk..........rrrrrrrrrrrk.kYYk...........',
    '.................k...rrrrrrrrrrrrk.kYYYk.kk.......',
    '.................ky..YYYYYYYYkkkk.krrkkkkrrk......',
    '...k....kkkkkk...kyYyyyYyyyYyk.....kkkkkkkk.......',
    '..kykkkkkYYYYkkkkkYyyyYyyyYyyk.....kkYYYYkk.......',
    '..kyYYkkYkkkkYkkyyyyyYyyyYyyyk....kkYkkkkYkk......',
    '...kYkkYykkkkyYkkyyyYyyyYyyyYk....kYykkkkyYk......',
    '....kkkYkyyyykYkkyyYyyyYyyyYyk....kYkyyyykYk......',
    '......kYkkyykkYkkkkkkkkkkkkkk.....kYkkyykkYk......',
    '......kYkyyyykYk..................kYkyyyykYk......',
    '......kYykkkkyYk..................kYykkkkyYk......',
    '......kkYkkkkYkk..................kkYkkkkYkk......',
    '.......kkYYYYkk....................kkYYYYkk.......',
    '........kkkkkk......................kkkkkk........',
    '..................................................',
    '..................................................'
  ];
  ART.superA = [
    '..................................kck.............',
    '.................................kcck.kkk.........',
    '..kk..............................kcckccckk.......',
    '.kcckkk............................kcDDDGGwk......',
    '.kccccckkk..........kkkkkkkkk.....kcccccGGGckk....',
    '..kccccccckkk..kkkkkmmmmmmmmmkkkkkcccccccccccck...',
    '...kkkccccccckkmmmmmmmmmmmmmmmmmmmkcccccccccckk...',
    '......kkkccccdddddddddddddddddddddddccccccckkk....',
    '........kkkkdddddddddddddddddddddddddkccckk.......',
    '..kkkkkkcccccdddddddddddddddddddDDdDDkkkk.........',
    '.kcccccccccccckdddddddddddddddddDDDDDDDkk.........',
    '.kcccccccccccckkkkkkdddddddddkkkkDDDDDDDDkk.......',
    '..kkcccccccckk......kkkkkkkkk....kkDDDDDDDDk......',
    '...kccckkkkk.......................kkDDDDDDDk.....',
    '....kkk..............................kkDccDcck....',
    '.......................................kkkkkk.....'
  ];
  ART.superB = [
    '..................................kck.............',
    '.................................kcck.kkk.........',
    '..................................kcckccckk.......',
    '...................................kcDDDGGwk......',
    '....................kkkkkkkkk.....kcccccGGGckk....',
    '..kkkkkk.......kkkkkmmmmmmmmmkkkkkcccccccccccck...',
    '.kcccccckkkkkkkmmmmmmmmmmmmmmmmmmmkcccccccccckk...',
    '.kcccccccccccdddddddddddddddddddddddccccccckkk....',
    '..kkkkkkccccdddddddddddddddddddddddddkccckk.......',
    '..kkkkkkcccccdddddddddddddddddddDDdDDkkkk.........',
    '.kcccccccccccckdddddddddddddddddDDDDDDDkk.........',
    '.kcccccccccccckkkkkkdddddddddkkkkDDDDDDDDkk.......',
    '..kkcccccccckk......kkkkkkkkk....kkDDDDDDDDk......',
    '...kccckkkkk.......................kkDDDDDDDk.....',
    '....kkk..............................kkDccDcck....',
    '.......................................kkkkkk.....'
  ];
  var SUPER_AT = [-7, 0];
  HAT_SPOTS.motoBareA = null;                                 // (no hat, but the same headroom as the bike)
  HAT_SPOTS.motoBareB = null;
  HAT_SPOTS.superA = [32, -2];
  HAT_SPOTS.superB = [32, -2];
  HAT_SPOTS.motoB = [24, -2];
  // the engine: a buzzy sawtooth that revs up, putters along, revs for the wheelie and the jump,
  // and drops away as he leaves
  function engineSound(seconds, wheelieAt, jumpAt) {
    try {
      var ctx = unlockAudio();
      if (!ctx) return;
      var t0 = ctx.currentTime + 0.02;
      var o = ctx.createOscillator(); o.type = 'sawtooth';
      var f = o.frequency;
      f.setValueAtTime(55, t0);
      f.exponentialRampToValueAtTime(150, t0 + 0.45);
      f.exponentialRampToValueAtTime(115, t0 + 0.8);
      if (wheelieAt > 0.9) {
        f.setValueAtTime(115, t0 + wheelieAt);
        f.exponentialRampToValueAtTime(190, t0 + wheelieAt + 0.3);
        f.exponentialRampToValueAtTime(125, t0 + wheelieAt + 0.8);
      }
      if (jumpAt > wheelieAt + 0.9) {
        f.setValueAtTime(125, t0 + jumpAt);
        f.exponentialRampToValueAtTime(210, t0 + jumpAt + 0.25);
        f.exponentialRampToValueAtTime(120, t0 + jumpAt + 0.9);
      }
      f.exponentialRampToValueAtTime(70, t0 + seconds);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      var putt = ctx.createGain(); putt.gain.value = 0.6;          // the putter of the cylinders
      var lfo = ctx.createOscillator(); lfo.frequency.value = 28;
      var lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.4;
      lfo.connect(lfoAmt); lfoAmt.connect(putt.gain);
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.13, t0 + 0.3);
      gn.gain.setValueAtTime(0.13, t0 + seconds - 0.8);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      o.connect(lp); lp.connect(putt); putt.connect(gn); gn.connect(ctx.destination);
      o.start(t0); lfo.start(t0); o.stop(t0 + seconds + 0.05); lfo.stop(t0 + seconds + 0.05);
    } catch (err) {}
  }
  // The crowd along Mookie Knievel's course: ordinary pixel cats (not Mookie) in four coats.
  // 'cheer' has a paw up; the three judges hold their score cards up with it.
  var FAN_ART = {
    sit: [
      '.k......k......',
      'kpk....kpk.....',
      'kffkkkkffk.....',
      'kfffffffffk....',
      'kfekfffekfk....',
      'kfffffffffk....',
      'kwffnnffwfk....',
      '.kwwkkkwwk..kk.',
      '.kffwwwffk..kfk',
      'kfffwwwfffk.kfk',
      'kffwwwwwffk.kfk',
      'kffwwwwwffkkffk',
      'kffwwwwwfffffk.',
      'kffkwwwkfffkk..',
      '.kkkkkkkkkk....'
    ],
    cheer: [
      '...........kk...',
      '.k......k..kfk..',
      'kpk....kpk.kfk..',
      'kffkkkkffk.kfk..',
      'kfffffffffkkfk..',
      'kfekfffekfkfk...',
      'kfffffffffkfk...',
      'kwffnnffwfkfk...',
      '.kwwkkkwwkfk.kk.',
      '.kffwwwffkk..kfk',
      'kfffwwwfffk..kfk',
      'kffwwwwwffk..kfk',
      'kffwwwwwffkkkffk',
      'kffwwwwwfffffkk.',
      'kffkwwwkfffkk...',
      '.kkkkkkkkkk.....'
    ]
  };
  var FAN_COATS = [
    { k: '#1b130c', f: '#e08a3c', w: '#f6e7d0', e: '#1b130c', n: '#e88a9a', p: '#e88a9a' },   // ginger
    { k: '#1b130c', f: '#8d929c', w: '#e6e8ec', e: '#2a7a3a', n: '#e88a9a', p: '#e88a9a' },   // grey
    { k: '#000000', f: '#2c2c33', w: '#2c2c33', e: '#f2d23c', n: '#55555f', p: '#55555f' },   // black
    { k: '#1b130c', f: '#f2f2f2', w: '#ffffff', e: '#3a7fd0', n: '#f0a0b0', p: '#f0a0b0' }    // white
  ];
  var fanCache = {};
  function fanUrl(pose, coat) {
    var key = pose + coat;
    if (!fanCache[key]) {
      var rows = FAN_ART[pose], wd = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      fanCache[key] = pixelUrl(rows.map(function (r) { return (r + new Array(wd + 1).join('.')).slice(0, wd); }), FAN_COATS[coat]);
    }
    return fanCache[key];
  }
  var motoOn = false;
  // The course. When he takes off, the site slides away left as if the page were ~6 screens wide
  // (we slide the band column ourselves: a really wider page makes phones zoom out). The band
  // colours carry on across the new space, a wooden track runs along the bottom, with a wooden
  // loop-de-loop he rides right round (upside down over the top), then the track builds up into a
  // big kicker ramp he launches off. In the air the visitor does tricks: a quick tap (or space / up /
  // click) is a backflip, more than one if they're quick; press and hold is a superman (he lets go
  // of the seat and flies flat out behind the bike, holding the bars) for as long as they hold.
  // A crowd of cats lines the course and three judges hold up score cards for the tricks and how
  // cleanly he lands (still flipping or still stretched out at touchdown = a wobble or a bail).
  // He rides off the end, and the page glides back.
  function moto(opts) {
    opts = opts || {};
    if (motoOn) return;
    if (!opts.handed && !claimMookie('moto')) return;
    motoOn = true;
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = artPx();
    var size = artSize('motoA', P), w = size[0], h = size[1];
    var rowsN = artRows('motoA').length, pad = rowsN - ART.motoA.length;
    var wheelRow = (32.7 + pad) * P;                         // his wheel line, from the top of the sprite
    var html = document.documentElement;
    var y0 = window.pageYOffset;                             // the page stays at this height for the ride
    // a faster "vroooom" means a longer jump: the course stretches to fit, so the landing (and the
    // judges just past it) always ends up in view as the screen scrolls along with him
    var boost = Math.min(2, opts.boost || 1);
    var jumpLen = vw * 0.55 * boost;
    var landX = vw * 4.8 + jumpLen;
    var worldW = Math.round(Math.max(vw * 6, landX + vw * 0.65));
    // everything on the course lives in one screen-sized layer; .moto-cam inside it slides with the camera
    var world = document.createElement('div');
    world.className = 'moto-world';
    world.setAttribute('aria-hidden', 'true');
    var camEl = document.createElement('div');
    camEl.className = 'moto-cam';
    world.appendChild(camEl);
    document.body.appendChild(world);
    var add = function (n) { camEl.appendChild(n); return n; };
    html.classList.add('moto-ride');                         // phones: their pinned band pictures fade out first

    // the band colours, carried on across the new space (sampled down the middle of the screen)
    var stripes = [], cur = null;
    for (var sy = 0; sy < vh; sy += 4) {
      var at = document.elementFromPoint(vw / 2, sy), col = '';
      while (at && at !== document.documentElement) {
        var bg = getComputedStyle(at).backgroundColor;
        if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) { col = bg; break; }
        at = at.parentElement;
      }
      col = col || 'ghostwhite';
      if (cur && cur.col === col) cur.h += 4; else { cur = { col: col, top: sy, h: 4 }; stripes.push(cur); }
    }
    stripes.forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'moto-stripe';
      d.style.left = vw + 'px';
      d.style.top = s.top + 'px';
      d.style.width = (worldW - vw) + 'px';
      d.style.height = s.h + 'px';
      d.style.background = s.col;
      add(d);
    });

    // the track, drawn in pixels on one canvas laid across the whole course
    var U = P;                                               // one track pixel
    var cw = Math.ceil(worldW / U), ch = Math.ceil(vh / U);
    var cv = document.createElement('canvas');
    cv.className = 'moto-course';
    cv.width = cw; cv.height = ch;
    cv.style.left = '0px';
    cv.style.top = '0px';
    cv.style.width = (cw * U) + 'px';
    cv.style.height = (ch * U) + 'px';
    add(cv);
    var g = cv.getContext('2d');
    var WOOD = { k: '#1b130c', q: '#e2b27a', o: '#c8925a', O: '#9a6a3a', n: '#6e4421' };
    var px = function (x, y, c) { g.fillStyle = WOOD[c]; g.fillRect(x, y, 1, 1); };
    var deckTop = ch - 4;                                    // the top of the boardwalk, in track pixels
    var groundY = deckTop * U;                               // ...and on screen (from the top of the screen)
    for (var x = 0; x < cw; x++) {                           // the boardwalk along the bottom
      px(x, deckTop - 1, 'k');
      px(x, deckTop, 'q'); px(x, deckTop + 1, x % 11 ? 'o' : 'O'); px(x, deckTop + 2, x % 11 ? 'o' : 'O'); px(x, deckTop + 3, 'O');
    }
    var R = Math.min(vh * 0.3, vw * 0.3, 230);               // the loop: its riding surface is a circle this big
    var loopX = vw * 2.3, loopCY = groundY - R;
    var lx = loopX / U, ly = loopCY / U, lr = R / U, lt = 3;
    for (var yy = Math.floor(ly - lr - lt - 2); yy <= deckTop; yy++) {        // scaffolding under and round it
      [-0.95, -0.55, 0.55, 0.95].forEach(function (f) {
        var postX = Math.round(lx + f * (lr + lt));
        var ringY = ly + Math.sqrt(Math.max(0, (lr + lt) * (lr + lt) - (f * (lr + lt)) * (f * (lr + lt))));
        if (yy > ringY) { px(postX, yy, 'n'); px(postX + 1, yy, 'n'); }
      });
    }
    for (var by = Math.floor(ly - lr - lt - 1); by <= Math.ceil(ly + lr + lt + 1); by++) {   // the ring of planks
      for (var bx = Math.floor(lx - lr - lt - 1); bx <= Math.ceil(lx + lr + lt + 1); bx++) {
        var d = Math.hypot(bx + 0.5 - lx, by + 0.5 - ly);
        if (d < lr - 1 || d > lr + lt + 1) continue;
        if (d < lr || d > lr + lt) { px(bx, by, 'k'); continue; }
        var a = Math.atan2(by + 0.5 - ly, bx + 0.5 - lx);
        var seam = Math.abs(((a * 180 / Math.PI) + 360) % 9) < 1.2;
        px(bx, by, seam ? 'O' : (d < lr + 1 ? 'q' : 'o'));
      }
    }
    var rampS = vw * 4.05, rampE = vw * 4.8;                  // the kicker: builds up, steeper and steeper
    var H = Math.min(vh * 0.36, 300);
    var rampH = function (wx) {                              // its height above the track at world x
      if (wx < rampS || wx > rampE) return 0;
      var u = (wx - rampS) / (rampE - rampS);
      return H * Math.pow(u, 1.8);
    };
    for (var rx = Math.floor(rampS / U); rx <= Math.ceil(rampE / U); rx++) {
      var top = Math.round(deckTop - rampH(rx * U) / U);
      for (var ry = top; ry < deckTop; ry++) px(rx, ry, ry === top ? 'q' : (rx % 6 === 0 ? 'n' : ((ry - top) % 4 ? 'o' : 'O')));
      px(rx, top - 1, 'k');
    }
    var rEnd = Math.ceil(rampE / U), rTop = Math.round(deckTop - H / U);
    for (var fy = rTop - 1; fy < deckTop; fy++) { px(rEnd, fy, 'k'); px(rEnd - 1, fy, 'O'); }

    // the crowd, sitting on the boardwalk behind him (none inside the loop or on the ramp)
    var fans = [], judges = [];
    var fanAt = function (fx, coat, judge) {
      var f = document.createElement('div');
      f.className = 'moto-fan';
      var fh2 = FAN_ART.cheer.length * P;
      f.style.width = (FAN_ART.cheer[0].length * P) + 'px';
      f.style.height = fh2 + 'px';
      f.style.left = Math.round(fx) + 'px';
      f.style.top = Math.round(groundY - fh2) + 'px';
      f.coat = coat;
      sitDown(f);
      add(f);
      (judge ? judges : fans).push(f);
      return f;
    };
    function sitDown(f) {
      f.style.backgroundSize = 'auto ' + (FAN_ART.sit.length * P) + 'px';
      f.style.backgroundImage = 'url(' + fanUrl('sit', f.coat) + ')';
    }
    var cheerUp = function (f, ms) {
      f.style.backgroundSize = 'auto ' + (FAN_ART.cheer.length * P) + 'px';
      f.style.backgroundImage = 'url(' + fanUrl('cheer', f.coat) + ')';
      f.classList.remove('is-cheer'); void f.offsetWidth; f.classList.add('is-cheer');
      if (ms) setTimeout(function () { f.classList.remove('is-cheer'); sitDown(f); }, ms);
    };
    var cheerAll = function (ms) { fans.forEach(function (f, i) { setTimeout(function () { cheerUp(f, ms); }, i * 40); }); };
    [1.12, 1.27, 1.74, 1.88, 2.8, 2.94, 3.08, 3.5, 3.64, 3.8].forEach(function (f, i) { fanAt(vw * f, (i * 3 + 1) % 4); });
    // the judges' table, near the end where he lands
    var jx = landX + vw * 0.05, jStep = Math.max(FAN_ART.cheer[0].length * P * 1.25, vw * 0.13);
    for (var j = 0; j < 3; j++) fanAt(jx + j * jStep, [0, 3, 1][j], true);
    var sign = document.createElement('div');               // the judges' table: they sit behind it
    sign.className = 'moto-sign';
    sign.textContent = 'JUDGES';
    var tLeft = jx - P * 3, tW = jStep * 2 + FAN_ART.cheer[0].length * P + P * 4, tH = P * 7;
    sign.style.left = Math.round(tLeft) + 'px';
    sign.style.width = Math.round(tW) + 'px';
    sign.style.height = Math.round(tH) + 'px';
    sign.style.top = Math.round(groundY - tH) + 'px';
    sign.style.fontSize = Math.max(7, Math.round(P * 2)) + 'px';
    sign.style.borderWidth = Math.max(2, Math.round(P / 2)) + 'px';
    add(sign);

    // Mookie and his bike: the outer box sits in the page; the picture tilts round his wheel line
    var el = document.createElement('div');
    el.className = 'moto is-course';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    var pic = artDiv('motoA', P, 'moto-pic');
    pic.style.transformOrigin = '50% ' + (wheelRow / h * 100).toFixed(1) + '%';
    el.appendChild(pic);
    var sup = artDiv('superA', P, 'moto-super');              // superman Mookie, shown only during the trick
    sup.style.left = (SUPER_AT[0] * P) + 'px';
    sup.style.top = (SUPER_AT[1] * P) + 'px';
    sup.style.display = 'none';
    pic.appendChild(sup);
    add(el);

    var base = vw / 2.4 * Math.min(2, opts.boost || 1);
    var mx = opts.startX !== undefined ? opts.startX + w / 2 : -w / 2;     // his wheel-line centre, in world x
    var my = groundY;                                        // ...and its height on screen
    var ang = 0, state = 'ride', th = 0, vx = 0, vy = 0, camX = 0;
    var wheelie = 0, wheelieDone = mx > vw * 0.12, saidLoop = false;
    var FLIP = 0.55, flipT = -1, flips = 0, queued = 0, flipAng = 0;   // backflips (flipT -1 = not flipping)
    var superOn = false, superT = 0, supers = 0, superOffAt = 0;      // superman: out while the press is held
    var pressing = false, pressAt = 0, HOLD = 170;           // a press shorter than HOLD ms is a tap
    var landAt = 0, wobT = 0, wobA = 0, landKind = '', arcAng = 0, bailWhy = '';
    var pivotY = h * 0.55 - wheelRow;                        // flips spin round his middle, not his wheels

    // the trick button: tap/click anywhere, or space / up / W / Enter. Tap = backflip, hold = superman.
    var hint = document.createElement('div');
    hint.className = 'moto-hint';
    hint.setAttribute('aria-hidden', 'true');
    var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}
    hint.innerHTML = (coarse ? '' : '<small>SPACE OR CLICK</small>') + 'TAP: BACKFLIP<br>HOLD: SUPERMAN';
    document.body.appendChild(hint);
    var press = function () { if (pressing) return; pressing = true; pressAt = performance.now(); };
    var release = function () {
      if (!pressing) return;
      pressing = false;
      if (superOn) { superOn = false; superOffAt = performance.now(); return; }
      if (performance.now() - pressAt >= HOLD) return;       // a hold that never became a superman
      if (state === 'air') {
        if (flipT < 0) flipT = 0; else queued = 1;
      } else if (state === 'ride' && mx > rampS + (rampE - rampS) * 0.6) {
        queued = 1;                                          // a tap just before the lip counts
      }
    };
    var KEYS = /^( |ArrowUp|Enter|w|W)$/;
    var onKey = function (e) {
      if (!KEYS.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'keydown') { if (!e.repeat) press(); } else release();
    };
    var onPoint = function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === 'pointerdown') press(); else if (e.type !== 'click') release();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    world.classList.add('is-live');
    ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave', 'click'].forEach(function (t) { world.addEventListener(t, onPoint); });
    var last = performance.now(), frameAt = 0, frame = 0, puffAt = 0, lineAt = 0;
    var dist = worldW + w - mx;
    engineSound(dist / base + 3, Math.max(0.4, (vw * 0.12 - mx) / base), (rampS - mx) / base);
    sampleEl('applause');

    var screenX = function () { return mx - camX; };
    var setCam = function (x) {                              // slide the site and the course together
      camX = x;
      if (x > 0) html.classList.add('moto-cam-on');
      var xr = Math.round(x);                                // whole pixels, so there's no hairline seam
      html.style.setProperty('--moto-cam', (-xr) + 'px');
      camEl.style.transform = 'translateX(' + (-xr) + 'px)';
      if (window.pageYOffset !== y0) window.scrollTo(window.pageXOffset, y0);
    };
    var cleanup = function () {
      world.remove();
      hint.remove();
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      html.classList.remove('moto-cam-on');
      html.style.removeProperty('--moto-cam');
      setTimeout(function () { html.classList.remove('moto-ride'); }, 50);
      motoOn = false;
      releaseMookie('moto');
      foundEgg('moto');
    };
    var glideBack = function () {                            // the page glides back to where it was
      var from = camX, t0 = performance.now();
      var step = function (now) {
        var u = Math.min(1, (now - t0) / 1100);
        setCam(from * (1 - (0.5 - Math.cos(u * Math.PI) / 2)));
        if (u < 1) requestAnimationFrame(step); else cleanup();
      };
      requestAnimationFrame(step);
    };
    // the judges hold up their cards, one after another. Tricks: 3 a backflip, 2.5 a superman,
    // +1 for doing both kinds; on top of 6 for a clean landing (capped at 10), 5 for a wobbly one
    // (capped at 8.5), and a bail is a bail.
    var judge = function () {
      var pts = flips * 3 + supers * 2.5 + (flips && supers ? 1 : 0);
      var raw = landKind === 'clean' ? 6 + pts : (landKind === 'wobbly' ? Math.min(8.5, 5 + pts / 2) : 2);
      var marks = judges.map(function () {
        if (landKind === 'clean' && raw >= 10) return 10;
        var j = landKind === 'bail' ? pick([-2, -1, -1, 0, 0.5]) : pick([-0.5, 0, 0, 0.5]);
        return Math.max(0, Math.min(10, Math.round((Math.min(10, raw) + j) * 2) / 2));
      });
      var avg = (marks[0] + marks[1] + marks[2]) / 3;
      judges.forEach(function (f, i) {
        setTimeout(function () {
          if (!world.isConnected) return;
          cheerUp(f, 0);
          var c = document.createElement('div');
          c.className = 'moto-card';
          c.textContent = marks[i] % 1 ? marks[i].toFixed(1) : String(marks[i]);
          var cw2 = Math.max(P * 10, 40), ch2 = Math.max(P * 6, 24);   // (readable on phones too)
          c.style.width = cw2 + 'px';
          c.style.height = ch2 + 'px';
          c.style.fontSize = Math.max(11, Math.round(P * 2.2)) + 'px';
          c.style.left = Math.round(12.5 * P - cw2 / 2) + 'px';
          c.style.bottom = Math.round(FAN_ART.cheer.length * P - P) + 'px';
          f.appendChild(c);
          playCatSound(buildDing, 0.25);
        }, 650 + i * 300);
      });
      setTimeout(function () {
        if (!world.isConnected) return;
        // a bad landing says why, so you know what to fix
        var word = landKind === 'bail' ? (bailWhy === 'super' ? 'let go before you land!' : 'finish the flip first!') :
          avg >= 10 ? 'PERFECT 10!' : avg >= 8.5 ? 'what a jump!' : avg >= 5.5 ? 'nice!' : avg >= 3.5 ? 'sketchy...' : 'ouch.';
        popWord(word, jx + jStep - camX + P * 7, groundY - FAN_ART.cheer.length * P - P * 16);
        if (avg >= 8) { playSample('applause', 0.3); cheerAll(1400); }
      }, 1700);
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      hint.classList.toggle('is-on', (state === 'ride' && mx > rampS - vw * 0.5) || state === 'air');
      // a little build-up of speed before the ramp
      var speed = base * (mx > rampS - vw * 0.9 && mx < rampE ? 1 + 0.4 * Math.min(1, (mx - (rampS - vw * 0.9)) / (vw * 0.9)) : 1);
      if (state === 'ride') {
        mx += speed * dt;
        var fw = mx + w * 0.28;                              // (the front wheel never reads past the lip)
        var hr = rampH(mx - w * 0.28), hf = fw > rampE && mx - w * 0.28 < rampE ? H : rampH(fw);
        my = groundY - (hr + hf) / 2;
        ang = -Math.atan2(hf - hr, w * 0.56) * 180 / Math.PI;
        // the wheelie, early on (tipping back onto the back wheel)
        if (!wheelieDone && mx >= vw * 0.12) { wheelieDone = true; wheelie = 0.001; popWord('VROOM VROOM!', screenX(), my - h - 10); }
        if (wheelie > 0) {
          wheelie += dt / 0.8;
          var wa = 16 * Math.sin(Math.min(1, wheelie) * Math.PI);
          ang = -wa;
          my -= (w * 0.28) * Math.sin(wa * Math.PI / 180);
          if (wheelie >= 1) wheelie = 0;
        }
        if (Math.abs(mx - loopX) < speed * dt && !saidLoop) {  // into the loop
          state = 'loop';
          th = Math.PI / 2;
          mx = loopX;
        }
        if (mx + w * 0.28 >= rampE) {                        // front wheel at the lip: off he goes
          // (leaves from exactly where he is, at the angle he's at, so there's no dip or snap)
          state = 'air';
          // the same jump however fast he's going ("vroooooom" used to throw him off the end of the
          // course): the height comes from his normal speed, and the length is set so he always
          // touches down in view, in front of the judges
          var a = -ang * Math.PI / 180;
          var normal = vw / 2.4 * 1.4;
          vy = -(normal * Math.sin(a) * 1.25 + 520);
          var drop = groundY - my;                               // he lands lower than he took off
          var airT = (-vy + Math.sqrt(vy * vy + 2 * 1500 * drop)) / 1500;
          vx = jumpLen / airT;
          arcAng = ang;
          if (queued) { queued = 0; flipT = 0; }
          popWord('wheee!', screenX(), my - h - 10);
        }
      } else if (state === 'loop') {
        // round the inside of the loop: his wheels on the planks, his head toward the middle
        var lsp = Math.max(speed, R * 2.6) * (0.7 + 0.3 * (Math.sin(th) + 1) / 2);
        th -= lsp / R * dt;
        if (th <= Math.PI / 2 - Math.PI * 2) {
          state = 'ride';
          saidLoop = true;
          mx = loopX + 1;
          my = groundY;
          ang = 0;
          playSample('chirp', 0.8);
          popWord('loop-de-loop!', screenX(), groundY - h - 10);
          cheerAll(1400);
        } else {
          mx = loopX + R * Math.cos(th);
          my = loopCY + R * Math.sin(th);
          ang = (th - Math.PI / 2) * 180 / Math.PI;
        }
      } else if (state === 'air') {
        vy += 1500 * dt;
        mx += vx * dt;
        my += vy * dt;
        // nose follows the arc, but levels out for the landing (no nosedives)
        var arc = Math.max(-30, Math.min(30, Math.atan2(vy, vx) * 180 / Math.PI * 0.7));
        var near = Math.max(0, Math.min(1, (groundY - my) / (h * 2.5)));
        arcAng = vy > 0 ? arc * near : arc;
        // a held press turns into a superman (not mid-flip: it waits for the flip to finish)
        if (pressing && !superOn && flipT < 0 && now - pressAt >= HOLD) { superOn = true; superT = 0; }
        if (superOn) {
          superT += dt;
          if (superT - dt < 0.25 && superT >= 0.25) {
            supers++;
            playSample('meow', 0.45);
            popWord(supers > 1 ? 'superman again!' : 'SUPERMAN!', screenX(), my - h - 14);
          }
        }
        if (flipT >= 0) {                                    // mid backflip
          flipT += dt / FLIP;
          if (flipT >= 1) {
            flips++;
            flipT = queued ? 0 : -1;
            queued = 0;
            playSample('chirp', 0.5);
            popWord(['backflip!', 'double!!', 'TRIPLE?!'][Math.min(2, flips - 1)], screenX(), my - h - 14);
          }
        }
        var ease = flipT < 0 ? 0 : (0.5 - Math.cos(flipT * Math.PI) / 2);
        flipAng = -360 * ease;
        ang = arcAng + flipAng;
        if (vy > 0 && my >= groundY) {                       // touchdown: how clean was it?
          my = groundY;
          landAt = now;
          hint.remove();
          var err = ((ang % 360) + 540) % 360 - 180;         // how far off level he is
          var stretched = superOn || now - superOffAt < 120; // still flying flat out = not on the seat
          landKind = Math.abs(err) > 45 ? 'bail' : (Math.abs(err) > 15 || stretched ? 'wobbly' : 'clean');
          if (superOn && superT < 0.25) landKind = Math.abs(err) > 45 ? 'bail' : 'wobbly';
          if (superOn && superT >= 0.25) landKind = 'bail';  // landed while still out of the seat
          bailWhy = superOn ? 'super' : 'flip';
          superOn = false;
          flipT = -1; flipAng = 0;
          playCatSound(buildThud, landKind === 'bail' ? 0.6 : 0.45);
          for (var i = 0; i < (landKind === 'bail' ? 16 : 10); i++) {
            dustPuff(screenX() + (Math.random() - 0.5) * w * 0.8, groundY - 4, -(30 + Math.random() * 90), -(5 + Math.random() * 25), 900 + Math.random() * 500, P * (5 + Math.random() * 3));
          }
          if (landKind === 'bail') {                         // bounces, tumbles back upright
            state = 'bounce';
            wobA = Math.abs(err) > 45 ? err : -40;
            vy = -Math.max(260, vh * 0.45);
            vx *= 0.6;
            wobT = 0;
            popWord('oof!', screenX(), my - h - 10);
          } else {
            state = 'out';
            wobA = landKind === 'wobbly' ? (err || 20) : 0;
            wobT = 0;
            ang = wobA;
            popWord(landKind === 'wobbly' ? 'whoa whoa!' : (flips || supers ? 'nailed it!' : 'smooth!'), screenX(), my - h - 10);
            cheerAll(1600);
          }
          judge();
        }
      } else if (state === 'bounce') {
        vy += 1500 * dt;
        mx += vx * dt;
        my += vy * dt;
        wobT += dt;
        ang = wobA * Math.max(0, 1 - wobT / 0.6);            // tumbles back onto his wheels
        if (vy > 0 && my >= groundY) {
          my = groundY;
          ang = 0;
          wobA = 0;
          state = 'out';
          vx = Math.min(vx, base * 0.7);
          playCatSound(buildThud, 0.3);
          popWord("I'm ok!", screenX(), my - h - 10);
        }
      } else if (state === 'out') {
        vx += ((landKind === 'bail' ? base * 0.7 : base) - vx) * Math.min(1, dt * 1.5);   // rolls off his landing speed gently
        mx += vx * dt;
        my = groundY;
        if (wobA) { wobT += dt; ang = wobA * Math.cos(wobT * 22) * Math.exp(-wobT * 4.5); }
        if (mx > worldW + w) { state = 'wait'; el.style.display = 'none'; }
      } else if (state === 'wait') {                         // gone: let the judges finish
        if (now - landAt > 3800) { state = 'done'; glideBack(); return; }
        requestAnimationFrame(tick);
        return;
      }
      // the camera follows him
      setCam(Math.max(0, Math.min(worldW - vw, mx - vw * 0.38)));
      if (now - frameAt > 60) {
        frameAt = now; frame = 1 - frame;
        setArt(pic, (superOn ? 'motoBare' : 'moto') + (frame ? 'B' : 'A'), P);
        if (superOn) setArt(sup, frame ? 'superB' : 'superA', P);
      }
      sup.style.display = superOn ? '' : 'none';
      var rad = ang * Math.PI / 180;
      if (now - puffAt > 70) {                               // exhaust out of the back of the pipe
        puffAt = now;
        var bx2 = -w * 0.44, by2 = -wheelRow * 0.3;
        dustPuff(screenX() + bx2 * Math.cos(rad) - by2 * Math.sin(rad), my + bx2 * Math.sin(rad) + by2 * Math.cos(rad), -40 * Math.cos(rad), -15, 650, P * 4);
      }
      if (now - lineAt > 85 && state !== 'loop') {            // speed lines streaming off behind him
        lineAt = now;
        var ln = document.createElement('div');
        ln.className = 'moto-line';
        ln.setAttribute('aria-hidden', 'true');
        var lw = Math.round(w * (0.3 + Math.random() * 0.5));
        ln.style.width = lw + 'px';
        ln.style.height = Math.max(2, Math.round(P / 2)) + 'px';
        ln.style.left = Math.round(screenX() - w * 0.5 - lw * 0.6) + 'px';
        ln.style.top = Math.round(my - h * (0.2 + Math.random() * 0.55)) + 'px';
        document.body.appendChild(ln);
        setTimeout(function () { ln.remove(); }, 420);
      }
      // (a flip turns round his middle: shift him to make up for the picture turning round his wheels)
      var fr = flipAng * Math.PI / 180, ox = pivotY * Math.sin(fr), oy = pivotY - pivotY * Math.cos(fr);
      el.style.transform = 'translate(' + Math.round(mx - w / 2 + ox) + 'px,' + Math.round(my - wheelRow + oy) + 'px)';
      pic.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // typed: v r o o (more o's = faster) m
  var vroomTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    var k = e.key.toLowerCase();
    // V while the running cat is out: he hops on mid-run and stops taking orders
    if (k === 'v' && !e.repeat && mookieAct === 'runner' && runnerGoToBox) {
      runnerGoToBox(function (rx, width, rdir) {
        var w = artSize('motoA', artPx())[0];
        moto({ handed: true, startX: rx + width / 2 - w / 2, dir: rdir || 1 });
      }, 'moto');
    }
    vroomTyped = (vroomTyped + k).slice(-20);
    var m = /vro(o+)m$/.exec(vroomTyped);
    if (m) {
      vroomTyped = '';
      moto({ boost: 1 + Math.max(0, m[1].length - 2) * 0.15 });
    }
  });
  // on a phone: hold a finger still for half a second, then drag it sideways (the throttle)
  var throttle = null;
  document.addEventListener('touchstart', function (e) {
    throttle = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), ok: true } : null;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!throttle || !throttle.ok || e.touches.length !== 1) return;
    var t = e.touches[0], held = performance.now() - throttle.t;
    var dx = t.clientX - throttle.x, dy = t.clientY - throttle.y;
    if (held < 450) {
      if (Math.abs(dx) > 12 || Math.abs(dy) > 12) throttle.ok = false;   // moved too soon: just scrolling
      return;
    }
    if (Math.abs(dy) > 70) { throttle.ok = false; return; }
    if (Math.abs(dx) > 110) {
      throttle.ok = false;
      moto({ dir: dx > 0 ? 1 : -1 });
    }
  }, { passive: true });
  if (hashHas('vroom')) setTimeout(function () { moto(); }, 1000);

  // --- Loop-de-Loop: type "fly" (or on a phone, draw a quick circle with your finger) and Mookie
  // takes off in a red biplane, leather cap and pilot goggles on, scarf flapping. YOU fly him:
  // up/down arrows (or W/S) are the stick, nose up / nose down, the way a pilot thinks (hold up
  // and he goes all the way round). On a phone, keep a finger on the screen and he steers toward
  // it. He leaves a smoke trail, so you can see your loops. Flying left upside down? He rolls
  // himself the right way up. Bonk off the ground or the sky. Esc to land, or he heads home when
  // you leave him alone for a bit. The notepad only crosses it off once you've done a full loop.
  MOOKIE_PAL.n = '#7a4a22';                 // the leather flying cap
  MOOKIE_PAL.N = '#5a3416';
  ART.planeA = [
    '..................................................',
    '...................k...kkk........................',
    '..................kckkknnnkk.kkkkkkkkkkkkkkkkk....',
    '..................kccnnnnnnnkqqqqqqqqqqqqqqqqqk...',
    '..k................knnnndkkkdoooooooooooooooook...',
    '.krk...............kNNNNkwGGkkkkOOkkkkkkkOkkOk....',
    '..krk..............kddddkGGGk..kOkk.....kOkkOk....',
    '..krrk........k....kddddkGGGk.kkOkOk....kOkkOk....',
    '..krrrk......kwkk..kdddddkkkfkekOkkk....kOkkOk....',
    '..krrrrkk..kkwwwwkkkdddddmmmfkekOkkOk...kOkkOk....',
    '..krrrrrwkkwwWkWWwwwwdddddmmkkkkOkkkkkkkkOkkOk....',
    '..krrrrrrwwwrrrrrrrkkkkkkkkkrrrrOrrrOrryYOykOk....',
    'kkkrrrkkrrrrrrrrrrrrrrrrrrrrrrssOssssssYyOYkk.....',
    'qqqqrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrOryyOykk.....',
    'kkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrrryYOykk.....',
    '..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrrOYyOYkk.....',
    '...kkkRRRRRRRRRRRRRRRRRRRRRRRRRRORRRRRRyyOykk.....',
    '......kkkkkkRRRRRRRRRRRRRRRRRRRRORRRRRRyYOykOk....',
    '............kkkkkkkkkkkkkkqqqqqqqqqqqqqqqqqkOk....',
    '.........................koooooooooooooooookOk....',
    '..........................kkkkkOkkkkOkkkkkkkOk....',
    '..............................kOk..kOk.....kOk....',
    '..............................kOkkkkOk.....kOk....',
    '...............................kkkkkOk.....kOk....',
    '...............................kkYYkk......kOk....',
    '...............................kkkkk........k.....',
    '................................kkk...............',
    '..................................................'
  ];
  ART.planeB = [
    '..................................................',
    '...................k...kkk........................',
    '..................kckkknnnkk.kkkkkkkkkkkkkkkkk....',
    '..................kccnnnnnnnkqqqqqqqqqqqqqqqqqk...',
    '..k................knnnndkkkdoooooooooooooooook...',
    '.krk...............kNNNNkwGGkkkkOOkkkkkkkOkkkk....',
    '..krk..............kddddkGGGk..kOkk.....kOk.......',
    '..krrk............kkddddkGGGk.kkOkOk....kOk.......',
    '..krrrk...kkkk...kwwdddddkkkfkekOkkk....kOk.kk....',
    '..krrrrk.kwwwwk.kwWWdddddmmmfkekOkkOk...kOkkWWk...',
    '..krrrrrkwWwWWwkwwkkkdddddmmkkkkOkkkkkkkkOkkWk....',
    '..krrrrrrWkkrrrrrrrkkkkkkkkkrrrrOrrrOrryYOykWWk...',
    'kkkrrrkkrrrrrrrrrrrrrrrrrrrrrrssOssssssYyOYkWk....',
    'qqqqrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrOryyOykWWk...',
    'kkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrrryYOykkk....',
    '..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrOrrrrrOYyOYkWWk...',
    '...kkkRRRRRRRRRRRRRRRRRRRRRRRRRRORRRRRRyyOykWk....',
    '......kkkkkkRRRRRRRRRRRRRRRRRRRRORRRRRRyYOykWWk...',
    '............kkkkkkkkkkkkkkqqqqqqqqqqqqqqqqqkWk....',
    '.........................koooooooooooooooookWWk...',
    '..........................kkkkkOkkkkOkkkkkk.kk....',
    '..............................kOk..kOk............',
    '..............................kOkkkkOk............',
    '...............................kkkkkOk............',
    '...............................kkYYkk.............',
    '...............................kkkkk..............',
    '................................kkk...............',
    '..................................................'
  ];
  HAT_SPOTS.planeA = [17, -3];
  HAT_SPOTS.planeB = [17, -3];
  // the engine: a buzzy drone with a propeller chop, a little higher when he's going faster
  function planeDrone() {
    var none = { stop: function () {}, rate: function () {} };
    try {
      var ctx = unlockAudio();
      if (!ctx) return none;
      var t0 = ctx.currentTime + 0.02;
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 78;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
      var chop = ctx.createGain(); chop.gain.value = 0.65;
      var lfo = ctx.createOscillator(); lfo.frequency.value = 17;
      var lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.35;
      lfo.connect(lfoAmt); lfoAmt.connect(chop.gain);
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.09, t0 + 0.6);
      o.connect(lp); lp.connect(chop); chop.connect(gn); gn.connect(ctx.destination);
      o.start(t0); lfo.start(t0);
      return {
        rate: function (k) { o.frequency.setTargetAtTime(70 + 30 * k, ctx.currentTime, 0.2); lfo.frequency.setTargetAtTime(14 + 8 * k, ctx.currentTime, 0.2); },
        stop: function () {
          var t = ctx.currentTime;
          gn.gain.cancelScheduledValues(t);
          gn.gain.setValueAtTime(Math.max(0.0001, gn.gain.value), t);
          gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
          o.stop(t + 0.85); lfo.stop(t + 0.85);
        }
      };
    } catch (err) { return none; }
  }
  // applause for a landing: a real recording (sounds/applause.mp3, from Pixabay, trimmed to 5s).
  // It only starts downloading once he takes off.
  SAMPLE_FILES.applause = 'sounds/applause.mp3';
  var flying = false;
  function fly() {
    if (flying || !claimMookie('plane')) return;
    flying = true;
    sampleEl('applause');                                     // fetch the applause now, ready for the landing
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = artPx();
    var size = artSize('planeA', P), w = size[0], h = size[1];
    var touchy = !canThieve;                                   // (no mouse: a phone or tablet)
    // the outer box only moves; the middle one turns to his heading; the inner one rolls him
    var el = document.createElement('div');
    el.className = 'plane';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    var rot = document.createElement('div');
    rot.className = 'plane-rot';
    var pic = artDiv('planeA', P, 'plane-pic');
    rot.appendChild(pic);
    el.appendChild(rot);
    document.body.appendChild(el);
    var hint = document.createElement('div');
    hint.className = 'plane-hint';
    hint.setAttribute('role', 'status');
    hint.textContent = touchy ? 'keep a finger on the screen to steer · tap him to land' : '↑ ↓ (or W S) to fly · click him to land';
    document.body.appendChild(hint);
    setTimeout(function () { hint.classList.add('is-gone'); setTimeout(function () { hint.remove(); }, 700); }, 5000);

    var cx = -w / 2, cy = vh * 0.38, th = 0, roll = 1, rollFrom = 1, rollTo = 1, rollT = 1;
    var base = Math.max(200, Math.min(420, vw * 0.28));
    var RATE = 2.8;                                           // how fast the stick turns him (radians a second)
    var keys = {}, target = null, lastInput = performance.now(), quietSince = performance.now();
    var turned = 0, loops = 0, start = performance.now(), last = start, leaving = false, comingBack = false;
    var landDir = 1, landState = '', taxiV = 0, dustAt = 0;
    var groundY = vh - h / 2;                                // where his centre is when his wheels are on the ground
    var frameAt = 0, frame = 0, smokeAt = 0, bonkAt = 0;
    var drone = planeDrone();
    popWord('chocks away!', vw * 0.2, cy - h);

    var onKey = function (e) {
      var k = e.key;
      var stick = k === 'ArrowUp' || k === 'ArrowDown' || k === 'w' || k === 'W' || k === 's' || k === 'S';
      if (stick || k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault();   // (don't scroll the page)
      if ((k === 'Escape' || k === 'Esc') && e.type === 'keydown') land();   // (quietly, where the browser lets Esc through)
      if (!stick) return;
      var up = k === 'ArrowUp' || k === 'w' || k === 'W';
      keys[up ? 'up' : 'down'] = e.type === 'keydown';
      lastInput = performance.now();
    };
    // landing: click (or tap) him. He glides down, levels off, touches down and taxis away.
    var land = function () {
      if (leaving) return;
      leaving = true;
      landState = 'approach';
      landDir = Math.cos(th) >= 0 ? 1 : -1;
      if (landDir > 0 && roll < 0) { rollFrom = roll; rollTo = 1; rollT = 0; }     // right way up for landing
      if (landDir < 0 && roll > 0) { rollFrom = roll; rollTo = -1; rollT = 0; }
      popWord('coming in to land!', cx, cy - h);
    };
    el.addEventListener('click', function (e) { e.stopPropagation(); land(); });
    var onTouch = function (e) {
      if (!e.touches.length) { target = null; return; }
      target = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      lastInput = performance.now();
    };
    window.addEventListener('keydown', onKey, true);       // (capture: hear the keys before anything else does)
    window.addEventListener('keyup', onKey, true);
    document.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('touchmove', onTouch, { passive: true });
    document.addEventListener('touchend', onTouch, { passive: true });

    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var before = th;
      var input = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      if (leaving) {
        var level = landDir > 0 ? 0 : Math.PI;
        if (landState === 'approach') {
          // a glide down steep enough to reach the ground on screen, then level off just above it
          var room = landDir > 0 ? vw * 0.9 - cx : cx - vw * 0.1;
          var slopeA = Math.max(0.15, Math.min(0.6, Math.atan2(groundY - cy, Math.max(160, room))));
          // close to the ground: flare to a shallow sink (not quite level) so he settles onto his wheels
          var sinkA = cy > groundY - h * 0.7 ? 0.09 : slopeA;
          var wantL = landDir > 0 ? sinkA : Math.PI - sinkA;
          var dL = Math.atan2(Math.sin(wantL - th), Math.cos(wantL - th));
          th += Math.max(-RATE * 1.4 * dt, Math.min(RATE * 1.4 * dt, dL));
        } else {
          th = level;
        }
      } else if (cy < 0 || (comingBack && cy < h * 0.8)) {
        // gone up off the top of the screen: he noses back down by himself till he's back in view
        comingBack = true;
        var glide = Math.cos(th) >= 0 ? 0.6 : Math.PI - 0.6;   // a gentle descent, still heading the same way
        var downD = Math.atan2(Math.sin(glide - th), Math.cos(glide - th));
        th += Math.max(-RATE * dt, Math.min(RATE * dt, downD));
      } else if ((comingBack = false) || target) {
        var want = Math.atan2(target.y - cy, target.x - cx);
        var diff = Math.atan2(Math.sin(want - th), Math.cos(want - th));
        th += Math.max(-RATE * dt, Math.min(RATE * dt, diff));
      } else if (input) {
        th -= input * RATE * dt * (roll >= 0 ? 1 : -1);      // the stick: nose toward his own head is "up"
      }
      if (input || target) quietSince = now;
      // count how far round he's turned: a full turn is a loop
      var d = Math.atan2(Math.sin(th - before), Math.cos(th - before));
      turned += d;
      if (Math.abs(turned) >= Math.PI * 2) {
        turned -= (turned > 0 ? 1 : -1) * Math.PI * 2;
        loops++;
        popWord(loops === 1 ? 'loop-de-loop!' : pick(['wheee!', 'again!', 'mrrrow!', 'meow!', 'wheeeee!']), cx, cy - h);
        if (loops % 2) playSample('chirp', 0.8); else playSample('meow', 0.8, function () { playCatSound(buildMeow, 0.6); });
      }
      if (now - quietSince > 1500) turned *= Math.pow(0.5, dt);   // a wander isn't a loop
      // he rolls himself the right way up when he's been flying along upside down for a moment
      var heading = Math.cos(th);
      if (rollT >= 1 && now - quietSince > 700 && !leaving) {
        if (heading < -0.35 && roll > 0) { rollFrom = 1; rollTo = -1; rollT = 0; }
        else if (heading > 0.35 && roll < 0) { rollFrom = -1; rollTo = 1; rollT = 0; }
      }
      if (rollT < 1) {
        rollT = Math.min(1, rollT + dt / 0.45);
        roll = rollFrom + (rollTo - rollFrom) * (1 - Math.cos(rollT * Math.PI)) / 2;
      }
      // speed: quicker diving, slower climbing; easing off to land, then taxiing slower and slower
      var v = base * (1 + 0.3 * Math.sin(th));
      if (landState === 'approach') v = base * 0.85;
      if (landState === 'taxi') { taxiV = Math.max(base * 0.3, taxiV - base * 0.6 * dt); v = taxiV; }
      drone.rate(v / base - 0.7);
      if (landState === 'taxi') {
        cx += landDir * v * dt;
        cy = groundY;
      } else {
        cx += Math.cos(th) * v * dt;
        cy += Math.sin(th) * v * dt;
      }
      if (landState !== 'taxi') {
        if (cx > vw + w / 2) cx = -w / 2;                    // round the screen and back again
        if (cx < -w / 2) cx = vw + w / 2;
      }
      if (landState === 'approach' && cy >= groundY) {      // touchdown!
        cy = groundY;
        th = landDir > 0 ? 0 : Math.PI;
        landState = 'taxi';
        taxiV = base * 0.85;
        playCatSound(buildThud, 0.25);
        playSample('applause', 0.3);                         // a round of applause for the pilot (kept quiet: no one wants a fright)
        for (var di = 0; di < 8; di++) {
          dustPuff(cx + (Math.random() - 0.5) * w * 0.6, vh - P * 2, -landDir * (30 + Math.random() * 90), -(5 + Math.random() * 25), 900 + Math.random() * 500, P * (4 + Math.random() * 3));
        }
      }
      if (landState === 'taxi' && now - dustAt > 140) {     // a little dust off the wheels as he rolls
        dustAt = now;
        dustPuff(cx - landDir * w * 0.1, vh - P * 2, -landDir * 30, -8, 600, P * 3);
      }
      var half = h * 0.55;
      if (!leaving && cy > vh - half && Math.sin(th) > 0) {                         // and off the ground
        cy = vh - half; th = -th;
        if (now - bonkAt > 600) { bonkAt = now; playCatSound(buildThud, 0.35); popWord('bonk!', cx, cy - h); }
      }
      if (now - frameAt > 50) { frameAt = now; frame = 1 - frame; setArt(pic, frame ? 'planeB' : 'planeA', P); }
      if (now - smokeAt > 55 && landState !== 'taxi') {       // a smoke trail from the tail
        smokeAt = now;
        var tx = cx - Math.cos(th) * w * 0.46, ty = cy - Math.sin(th) * w * 0.46;
        dustPuff(tx, ty, -Math.cos(th) * 12, -Math.sin(th) * 12 - 6, 1900, P * 4);
      }
      el.style.transform = 'translate(' + Math.round(cx - w / 2) + 'px,' + Math.round(cy - h / 2) + 'px)';
      rot.style.transform = 'rotate(' + (th * 180 / Math.PI).toFixed(1) + 'deg)';
      pic.style.transform = 'scaleY(' + roll.toFixed(3) + ')';
      // time to go home: a click, a long flight, or nobody flying him for a while
      if (!leaving && (now - start > 45000 || (now - start > 5000 && now - lastInput > 9000))) land();
      if (landState === 'taxi' && (cx > vw + w || cx < -w)) {
        el.remove();
        drone.stop();
        window.removeEventListener('keydown', onKey, true);
        window.removeEventListener('keyup', onKey, true);
        document.removeEventListener('touchstart', onTouch);
        document.removeEventListener('touchmove', onTouch);
        document.removeEventListener('touchend', onTouch);
        flying = false;
        releaseMookie('plane');
        if (loops > 0) foundEgg('plane');
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  var flyTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    flyTyped = (flyTyped + e.key.toLowerCase()).slice(-3);
    if (flyTyped === 'fly') { flyTyped = ''; fly(); }
  });
  // on a phone: draw a quick circle with one finger (the path keeps turning the same way, all
  // the way round, fast)
  var circ = null;
  document.addEventListener('touchstart', function (e) {
    circ = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, a: null, turn: 0, len: 0, t: performance.now() } : null;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!circ || e.touches.length !== 1 || flying) return;
    var t = e.touches[0];
    var dx = t.clientX - circ.x, dy = t.clientY - circ.y;
    if (dx * dx + dy * dy < 64) return;
    var a = Math.atan2(dy, dx);
    if (circ.a !== null) circ.turn += Math.atan2(Math.sin(a - circ.a), Math.cos(a - circ.a));
    circ.a = a;
    circ.len += Math.sqrt(dx * dx + dy * dy);
    circ.x = t.clientX; circ.y = t.clientY;
    if (performance.now() - circ.t > 1800) { circ = null; return; }
    if (Math.abs(circ.turn) > Math.PI * 1.8 && circ.len > 220) { circ = null; fly(); }
  }, { passive: true });
  if (hashHas('fly')) setTimeout(fly, 1000);

  // --- Black Diamond: type "ski", or tap/click the "Ian Andreu" name at the top 3 times quickly.
  // The whole site is the mountain: Mookie (beanie, goggles pushed up, poles) starts at the top
  // and the page scrolls under him as he skis all the way down a slalom of 20 gates (pairs of red
  // or blue flags). He carves toward your mouse (or finger), leaving ski tracks in the "snow" that
  // fade behind him. Each gate he skis through: +1 (tally top-left). At the bottom: a hockey stop,
  // then his score and a medal: gold 18+, silver 14-17, bronze 10-13. Esc stops early where the
  // browser lets it.
  MOOKIE_PAL.u = '#2f6fd0';                 // his ski jacket (and the blue flags)
  MOOKIE_PAL.U = '#1f4c94';
  MOOKIE_PAL.z = '#ff7a1a';                 // orange skis
  MOOKIE_PAL.Z = '#c4560c';
  MOOKIE_PAL['1'] = '#ffd23f'; MOOKIE_PAL['2'] = '#b8860b'; MOOKIE_PAL['3'] = '#fff3a8';   // gold
  MOOKIE_PAL['4'] = '#d9dee5'; MOOKIE_PAL['5'] = '#8f98a3'; MOOKIE_PAL['6'] = '#ffffff';   // silver
  MOOKIE_PAL['7'] = '#d08a4a'; MOOKIE_PAL['8'] = '#8a4f1f'; MOOKIE_PAL['9'] = '#f3c18e';   // bronze
  ART.skiL = [
    '.............kwwk.................',
    '........k..kkwwwwkk..k............',
    '.......kckkrrRrrRrrkkck...........',
    '.......kccrrRrrRrrRrcck...........',
    '.......kcrkhhhZZhhhkRck...........',
    '.......kcrRrrRrrRrrRrck...........',
    '........kcrrRrrRrrRrck............',
    '........kcwwwwwwwwwwck............',
    '........kdddwwwwwwdddk............',
    '........kdmmmmmmmmmmdk............',
    '........kdmwbmmmmmbwdk............',
    '........kdmBBmmmmmBBdk............',
    '........kdddmfeefmdddk............',
    '.........kdmmffffmmdk.............',
    '..........kmmmmmmmmk..............',
    '..........kkummmmuuk..............',
    '........kkwwwwwwwwwwkkkk..........',
    '.......kykuuBBBBBuuuuuuyk.........',
    '.......kuuuuBBBBBuuuuukuk.........',
    '.......kyuuuBBBBuuuuuukyk.........',
    '.......kyuuuuuuuuuuuuukkyk........',
    '.......kykuuuuuuuuuuuk.kyk........',
    '.......kykkuuuuuuuuuzk.kyk........',
    '.......kyk.kuuuuuuuzzk..kyk.......',
    '.......kyk.kUUkkkUUzk...kyk.......',
    '......kyykkzUUk.kUUzk...kyyk......',
    '......kyk.kzUUkkUUUk.....kyk......',
    '......kykkzzkk.kzzzk.....kyk......',
    '......kykkzzk..kzzk......kyyk.....',
    '......kykzzk..kzzzk.......kyk.....',
    '......kyzzzk..kzzk........kyk.....',
    '......kyzzk..kzzzk.........kyk....',
    '......kyzzk..kzzk..........kyk....',
    '.....kyyzk..kzzk...........kyk....',
    '.....kzzk...kzzk............k.....',
    '.....kzzk..kzzk...................',
    '....kZzk..kZzzk...................',
    '.....kk....kkk....................',
    '..................................',
    '..................................'
  ];
  ART.skiS = [
    '...............kwwk...............',
    '..........k..kkwwwwkk..k..........',
    '.........kckkRrrRrrRrkkck.........',
    '.........kccRrrRrrRrrRcck.........',
    '.........kcRkhhhZZhhhkrck.........',
    '.........kcrrRrrRrrRrrRck.........',
    '..........kcRrrRrrRrrRck..........',
    '..........kcwwwwwwwwwwck..........',
    '..........kdddwwwwwwdddk..........',
    '..........kdmmmmmmmmmmdk..........',
    '..........kdmwbmmmmmbwdk..........',
    '..........kdmBBmmmmmBBdk..........',
    '..........kdddmfeefmdddk..........',
    '...........kdmmffffmmdk...........',
    '............kmmmmmmmmk............',
    '............kkummmmukk............',
    '..........kkwwwwwwwwwwkkk.........',
    '.........kyuuuBBBBuuuuuuyk........',
    '.........kuuuBBBBBuuuuuukuk.......',
    '........kyyuuuBBBuuuuuukyyk.......',
    '........kykuuuuuuuuuuuukkyk.......',
    '........kykuuuuuuuuuuuukkyk.......',
    '........kykkuuuuuuuuuuk.kyk.......',
    '.......kyyk.kkuuuuuuUzk.kyyk......',
    '.......kyk...kUUkkkUUzk..kyk......',
    '.......kyk...kUUk.kUUzk..kyk......',
    '.......kyk...kUUk.kUUzk..kyk......',
    '......kyyk...kzzk..kzzk..kyyk.....',
    '......kyk....kzzk..kzzk...kyk.....',
    '......kyk....kzzk..kzzk...kyk.....',
    '......kyk....kzzk..kzzk...kyk.....',
    '.....kyyk....kzzk..kzzk...kyyk....',
    '.....kyk.....kzzk..kzzk....kyk....',
    '.....kyk.....kzzk..kzzk....kyk....',
    '......k......kzzk..kzzk.....k.....',
    '.............kzzk..kzzk...........',
    '.............kzzk..kzzk...........',
    '.............kzzk..kzzk...........',
    '.............kZzk..kZzk...........',
    '..............kk....kk............'
  ];
  ART.skiR = [
    '.................kwwk.............',
    '............k..kkwwwwkk..k........',
    '...........kckkrRrrRrrRkkck.......',
    '...........kccrRrrRrrRrrcck.......',
    '...........kcrkhhhZZhhhkrck.......',
    '...........kcRrrRrrRrrRrrck.......',
    '............kcrRrrRrrRrrck........',
    '............kcwwwwwwwwwwck........',
    '............kdddwwwwwwdddk........',
    '............kdmmmmmmmmmmdk........',
    '............kdmwbmmmmmbwdk........',
    '............kdmBBmmmmmBBdk........',
    '............kdddmfeefmdddk........',
    '.............kdmmffffmmdk.........',
    '..............kmmmmmmmmk..........',
    '.............kkuummmmuk...........',
    '...........kkwwwwwwwwwwkkkk.......',
    '..........kyyuuuBBBBuuuuuuyk......',
    '..........kuuuuBBBBBuuuuukuuk.....',
    '..........kyuuuBBBBuuuuuukyk......',
    '.........kykuuuuuuuuuuuuukyk......',
    '.........kykkuuuuuuuuuuukkyk......',
    '.........kyk.kuuuuuuuuuk.kyk......',
    '........kyk...kuuuuuuuUzkkyk......',
    '........kyk....kUUkkkUUzkkyk......',
    '.......kyyk....kUUk.kUUzzkyyk.....',
    '.......kyk.....kUUzkkUUUzkkyk.....',
    '.......kyk......kzzzkkkkzzkyk.....',
    '......kyyk.......kzzk..kzzkyk.....',
    '......kyk........kzzzk..kzzyk.....',
    '......kyk.........kzzk..kzzyk.....',
    '.....kyk..........kzzzk..kzyk.....',
    '.....kyk...........kzzk..kzyzk....',
    '.....kyk............kzzk..kyyk....',
    '......k.............kzzk...kzzk...',
    '.....................kzzk..kzzk...',
    '.....................kzZzk..kZzk..',
    '......................kkk....kk...',
    '..................................',
    '..................................'
  ];
  ART.medalGold = [
    '.krrk...kuuk.',
    '.krrk...kuuk.',
    '..krrk.kuuk..',
    '..krrk.kuuk..',
    '...krrkuuk...',
    '...krrkuuk...',
    '...k21111k...',
    '..k2111121k..',
    '.k211131111k.',
    '.k111311111k.',
    'k11113211121k',
    'k11131221111k',
    '.k111122111k.',
    '.k211111111k.',
    '..k1112111k..',
    '...k12111k...',
    '....kkkkk....'
  ];
  ART.medalSilver = [
    '.krrk...kuuk.',
    '.krrk...kuuk.',
    '..krrk.kuuk..',
    '..krrk.kuuk..',
    '...krrkuuk...',
    '...krrkuuk...',
    '...k54444k...',
    '..k5444454k..',
    '.k544464444k.',
    '.k444644444k.',
    'k44446544454k',
    'k44464554444k',
    '.k444455444k.',
    '.k544444444k.',
    '..k4445444k..',
    '...k45444k...',
    '....kkkkk....'
  ];
  ART.medalBronze = [
    '.krrk...kuuk.',
    '.krrk...kuuk.',
    '..krrk.kuuk..',
    '..krrk.kuuk..',
    '...krrkuuk...',
    '...krrkuuk...',
    '...k87777k...',
    '..k8777787k..',
    '.k877797777k.',
    '.k777977777k.',
    'k77779877787k',
    'k77797887777k',
    '.k777788777k.',
    '.k877777777k.',
    '..k7778777k..',
    '...k78777k...',
    '....kkkkk....'
  ];
  ART.flagRed = [
    'kykkkkk.',
    'kyRrrrrk',
    'kyRrrrrr',
    'kyRrrrrr',
    'kyRrrrrr',
    'kyRrrrrk',
    'kykkkkk.',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    '.k......'
  ];
  ART.flagBlue = [
    'kykkkkk.',
    'kyUuuuuk',
    'kyUuuuuu',
    'kyUuuuuu',
    'kyUuuuuu',
    'kyUuuuuk',
    'kykkkkk.',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    'kyk.....',
    '.k......'
  ];
  var SKI_GATES = 12;
  var SKI_MEDALS = [[11, 'Gold', 'medalGold'], [8, 'Silver', 'medalSilver'], [6, 'Bronze', 'medalBronze']];
  // Trees on the run (hit one and the snow-cat gets him), and his crash: sat in the snow seeing
  // stars while his skis, poles and beanie go flying.
  ART.skiCrash = [
    '..........k...........k...........',
    '.........kck.........kck..........',
    '.........kcck.......kcck..........',
    '.........kcdkkkkkkkkkdck..........',
    '..........kcwwwwwwwwwwck..........',
    '..........kdddwwwwwwdddk..........',
    '..........kdmmmmmmmmmmdk..........',
    '..........kdmkkmmmmmkkdk..........',
    '.....kk...kdmkkmmmmmkkdk....kk....',
    '....kddk..kdddmfeefmdddk...kddk...',
    '....kuuk...kdmmffffmmdk....kuuk...',
    '.....kuuk...kmmmmmmmmk....kuuk....',
    '.....kuuk...kkummmmukk....kuuk....',
    '......kuukkkwwwwwwwwwwkkkkuuk.....',
    '......kuukkuuuBBBBuuuuuukkuuk.....',
    '.......kkkuuuBBBBBuuuuuukukk......',
    '..........kuuuBBBuuuuuuk.k........',
    '..........kuuuuuuuuuuuukk.........',
    '..........kuuuuuuuuuuuukk.........',
    '..........kkuuuuuuuuuukkk.........',
    '........kkUUkkkkkkkkkkUUkk........',
    '......kkUUUUk........kUUUUkk......',
    '....kkUUUUkk..........kkUUUUkk....',
    '...kUUUUkk..............kkUUUUk...',
    '...kkUkk..................kkUkk...',
    '...kkk......................kkk...',
    '..................................'
  ];
  ART.skiLoose = [
    '.kk.',
    'kZZk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    'kzzk',
    '.kk.'
  ];
  ART.poleLoose = [
    '.k..',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kyk.',
    'kkkk',
    'kyyk',
    'kkkk'
  ];
  ART.beanieLoose = [
    '......kwwk......',
    '.k..kkwwwwkk..k.',
    'kckkRrrRrrRrkkck',
    'kccRrrRrrRrrRcck',
    'kcRkhhhZZhhhkrck',
    'kcrrRrrRrrRrrRck',
    '.kcRrrRrrRrrRck.'
  ];
  var TREE_ART = [
    '......kWWk......',
    '......kGGk......',
    '.....kWGgWk.....',
    '.....kGgGGk.....',
    '....kWgGGGWk....',
    '....kWWWWWWk....',
    '...kWGGGGgGWk...',
    '....kGGGgGGk....',
    '....kGGgGGGk....',
    '...kWGgGGGGWk...',
    '..kWGgGGGGgGWk..',
    '..kGWWWWWWWWGk..',
    '.kWgGGGGgGGGGWk.',
    '..kkGGGgGGGGkk..',
    '..kWGGgGGGGgWk..',
    '..kGGgGGGGgGGk..',
    '.kWGgGGGGgGGGWk.',
    'kWGgGGGGgGGGGgWk',
    'kGgGGGGgGGGGgGGk',
    'WgGGGGgttGGgGGGW',
    'kkkkkkkttkkkkkkk',
    '......kttk......',
    '......kttk......',
    '......kttk......'
  ];
  var TREE_PAL = { k: '#1b2a1e', G: '#2f7a4a', g: '#245f3a', W: '#ffffff', t: '#6b4423' };
  var treeUrlCache = null;
  function treeUrl() { return treeUrlCache || (treeUrlCache = pixelUrl(TREE_ART, TREE_PAL)); }
  // what the snow-cat says when Mookie gets away
  var BEAST_PRAISE = ['ok... that was impressive.', 'fine. you\u2019re fast.', 'respect, tiny cat.', 'teach me to ski?'];
  var BEAST_SNARK = ['lucky.', 'next time, kitty.', 'I let you win.', 'nice medal. is it chocolate?', 'whatever. I wasn\u2019t even trying.'];
  var BEAST_NOMEDAL = ['no medal? HA.', 'lucky. no medal though.', 'I let you win. you still lost.'];
  var BEAST_BRAWL = ['@#$%!', '!!', 'hiss!', 'ROWR!', 'pow!', 'thwack!', 'mrrrow!', '*&%#!'];
  // a little rising "ding" for a gate
  function buildDing(ctx, out, t0) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(880, t0);
    o.frequency.setValueAtTime(1320, t0 + 0.07);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.6, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    o.connect(g); g.connect(out);
    o.start(t0); o.stop(t0 + 0.32);
    return [o];
  }
  // The abominable snow-cat: a giant shaggy frost-monster (an original design) that chases Mookie down
  // the ski run. He gallops after him, gets close, lunges ("ROWR!") and stumbles in the snow, and
  // can't turn as quickly as Mookie, so carving shakes him off. He never catches him: at the bottom
  // he sits and sulks, then trudges off the side of the screen once Mookie has his medal.
  var BEAST_ART = { A: [
      '........................................',
      '........................................',
      '............K...............K...........',
      '...........kWk.............kWk..........',
      '...........kWWk...........kWWk..........',
      '..........kWpWk...........kWpWk.kk......',
      '..........kWpWWk.K.kK..K.kWWpWkkWWkk....',
      '..........kWpWWkkKkWKkkKkkWWpWkWWWWWk...',
      '.........kWWppWWWWWWWWWWWWWppWWWWWWWk...',
      '.........kWWkkWWWWWWWWWWWWWkkWWWWWWWWk..',
      '.........kWpkkkkWWWWWWWWWkkkkpWWWWWWWk..',
      '........kWkWWWkkkkWWWWWkkkkWWkWWWWWWSk..',
      '.........kkWWWWWkkWWWWWkkWWWWWWWWWWWSk..',
      '.........kWWWiiIiWWWWWWWiIiiWWWSWWWWk...',
      '........kWWWWiiIiWWWWWWWiIiiWWWSWWSSSk..',
      '........kWWWWiiIiWWWWWWWiIiiWWWSSSSSSk..',
      '........KKKWWWWWWWSnnnSWWWWWWWKKKSSSk...',
      '.....KKK..kWWWWWSSSSnSSSSWWWWWWSSKKKSk..',
      '..........kWWWWmffmmmmmmffWWWWWSSSSSSk..',
      '........KKKWWWWmffmmmmmmffWWWWKKKSSSSk..',
      '.....KKK..kWWWWmffmmmmmmffWWkkkSSKKKk...',
      '.........kWWWWWmfmmpppmmmfWWWWWSSSk.....',
      '.........kWWWWWWWWWWWWWWWWWWWWWkkk......',
      '.........kWWWWWWWWWWWWWWWWWWWWWk........',
      '........kkWWWWWWWWWWWWWWWWWWWWWk........',
      '......kkWWWWWWWWWWWWWWWWWWWWWWWWkkk.....',
      '.....kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWk....',
      '....kWWWWWWWWWWsWWWWWWWWWsWWWWWWWWWWk...',
      '.....kWWWWWWWWWWsWWWWWWWsWWWWWWWWWWWk...',
      '......kWWWWWWWWWWWWWWWWWWWWWWWWWWWWk....',
      '.......kWWWWWWWWWWWWsWWWWWWWWWWWWkk.....',
      '........kWWWWWWWWWWWWsWWWSWWWWSWk.......',
      '.......kWWWWWWWWWWWWWWWWWSWWWWSWWk......',
      '......kWWWSWWWWSWWsWWWWWWSWWWWSWWk......',
      '......kSSSSWWWWSSSSSSSSsSSWWWWSSSSk.....',
      '......kSSSSWWWWSSSSSSSSSSskskssSSSk.....',
      '.......kkkSWWWWSSSSSSSSSSSSSkkkkkk......',
      '.........kSWWWWSSSSSSSSSSSSSk...........',
      '.........kSWWWWSSkSSSSSkSSSSk...........',
      '.........kSWWWWSk.kSSSk.kSSSk...........',
      '.........kskskssk.kSSk...kkk............',
      '..........k.k.kk...kk...................'
    ], B: [
      '........................................',
      '........................................',
      '............K...............K...........',
      '...........kWk.............kWk..........',
      '...........kWWk...........kWWk..........',
      '..........kWpWk...........kWpWk...kk....',
      '..........kWpWWk.K.kK..K.kWWpWk..kWWkk..',
      '..........kWpWWkkKkWKkkKkkWWpWk.kWWWWWk.',
      '.........kWWppWWWWWWWWWWWWWppWWkkWWWWWk.',
      '.........kWWkkWWWWWWWWWWWWWkkWWkWWWWWWWk',
      '.........kWpkkkkWWWWWWWWWkkkkpWkWWWWWWWk',
      '........kWkWWWkkkkWWWWWkkkkWWkkWWWWWWWSk',
      '.........kkWWWWWkkWWWWWkkWWWWWkkWWWWWWSk',
      '.........kWWWiiIiWWWWWWWiIiiWWWkSSWWWWk.',
      '........kWWWWiiIiWWWWWWWiIiiWWWkSSWWSSSk',
      '........kWWWWiiIiWWWWWWWiIiiWWWkSSSSSSSk',
      '........KKKWWWWWWWSnnnSWWWWWWWKKKSSSSSk.',
      '.....KKK..kWWWWWSSSSnSSSSWWWWWWk.KKKSSSk',
      '..........kWWWWmffmmmmmmffWWWWWkkSSSSSSk',
      '........KKKWWWWmffmmmmmmffWWWWKKKSSSSSSk',
      '.....KKK..kWWWWmffmmmmmmffWWkkk..KKKSkk.',
      '.........kWWWWWmfmmmmmmmmfWWWWWkkSSSk...',
      '.........kWWWWWmmmmpppmmmmWWWWWk.kkk....',
      '.........kWWWWWWWWWWWWWWWWWWWWWk........',
      '........kkWWWWWWWWWWWWWWWWWWWWWk........',
      '......kkWWWWWWWWWWWWWWWWWWWWWWWWkkk.....',
      '.....kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWk....',
      '....kWWWWWWWWWWsWWWWWWWWWsWWWWWWWWWWk...',
      '.....kWWWWWWWWWWsWWWWWWWsWWWWWWWWWWWk...',
      '......kWWWWWWWWWWWWWWWWWWWWWWWWWWWWk....',
      '.......kWWWWWWWWWWWWsWWWWWWWWWWWWkk.....',
      '........kWSWWWWSWWWWWsWWWWWWWWWWk.......',
      '.......kWWSWWWWSWWWWWWWWWWWWWWWWWk......',
      '......kWWWSWWWWSWWsWWWWWWSWWWWSWWk......',
      '......kSSSSWWWWSSSSSSSSsSSWWWWSSSSk.....',
      '......kSSSskskssSSSSSSSSSSWWWWSSSSk.....',
      '.......kkkk.kSSSSSSSSSSSSSWWWWSkkk......',
      '............kSSSSSSSSSSSSSWWWWSk........',
      '............kSSSSkSSSSSkSSWWWWSk........',
      '............kSSkk.kSSSk.kSWWWWSk........',
      '.............kk...kSSk..kskskssk........',
      '...................kk....k.k.kk.........'
    ], sad: [
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '........................................',
      '...................kk...................',
      '...............kkkkWWkkkk...............',
      '.........k....kWWWWWWWWWWkkk...k........',
      '........kWk.kkWWWWWWWWWWWWWWk.kWk.......',
      '........kWWkWWWWWWWWWWWWWWWWWkWWk.......',
      '.......kWWWWWWWWWWWWWWWWWWWWWWWWWk......',
      '.......kWWWWWWWWWWWWWWWWWWWWWWWWWk......',
      '......kWWWWWWWkWWWWWWWWWWWkWWWWWWWk.....',
      '.....kWkkWWWWWkkkWWWWWWWkkkWWWWkkkWk....',
      '......k.kWWWWWWWWWWWWWWWWWWWWWWk..k.....',
      '.........kWWWWWWWWSnnnSWWWWWWWWk........',
      '.........KKWWWWWSSSSnSSSSWWWWWKK........',
      '.......KK.kWWWWSSSSSSSSSSSWWWWWkKK......',
      '......K..KKWWWWWSSkkkkkSSWWWWWKK..K.....',
      '.......KKkWWWWWWWkSSSSSkWWWWWWWkKK......',
      '......K..kWWWWWWWWWWWWWWWWWWWWWk..K.....',
      '.........kWWWWWWWWWWWWWWWWWWWWWk........',
      '........kkWWWWWWWWWWWWWWWWWWWWWk........',
      '......kkWWWWWWWWWWWWWWWWWWWWWWWWkkk.....',
      '.....kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWkkk..',
      '....kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWSSk.',
      '.....kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWSSSk',
      '......kWWWWWWWWWWWWWWWWWWWWWWWWWWWWSSSSS',
      '.......kWWWWWWWWWWWWWWWWWWWWWWWWWSSSSSSS',
      '........kWWWWWWWWWWWWWWWWWWWWWWWSSSSSSSS',
      '.......kWWWWWWWWWWWWWWWWWWWWWWWWWSSSSSSk',
      '......kSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSk.',
      '......kSSSSSSSSSSSSSSSSSSSSSSSSSSSkkkk..',
      '......kSSSSWWWWSSSSSSSSSSSWWWWSSSSk.....',
      '.......kkkSWWWWSSSSSSSSSSSWWWWSkkk......',
      '.........kSWWWWSSSSSSSSSSSWWWWSk........',
      '.........kskskssSkSSSSSkSskskssk........',
      '..........k.kSSkk.kSSSk.kSSSkkk.........'
    ] };
  var BEAST_PAL = { k: '#16203a', W: '#f4f7fb', S: '#c6d4e6', s: '#8ea6c8', i: '#7fe3ff', I: '#1a6fa0', n: '#5c6f92', m: '#3b1d33', f: '#ffffff', p: '#f0b6c8', K: '#d8f3ff' };
  var beastCache = {};
  function beastUrl(f) { return beastCache[f] || (beastCache[f] = pixelUrl(BEAST_ART[f], BEAST_PAL)); }
  var skiing = false;
  function ski() {
    if (skiing || !claimMookie('ski')) return;
    if (boxEl && boxState !== 'filling') hideBox();                 // the cardboard box gets out of the way
    skiing = true;
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = artPx();
    var size = artSize('skiS', P), w = size[0], h = size[1];
    var html = document.documentElement;
    var oldBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';                            // (we do the scrolling, frame by frame)
    window.scrollTo(0, 0);
    var maxScroll = Math.max(0, html.scrollHeight - vh);
    var stopSnow = XMAS ? null : startSnow();                        // (in December it's already snowing)
    html.classList.add('ski-ride');                                  // the band cat pictures step aside for the run

    // the ski tracks: one canvas over the screen, drawn from a list of points kept in page terms
    var tc = document.createElement('canvas');
    tc.className = 'ski-tracks';
    tc.setAttribute('aria-hidden', 'true');
    tc.width = vw; tc.height = vh;
    document.body.appendChild(tc);
    var tg = tc.getContext('2d');
    var marks = [];

    // the gates: pairs of flags, evenly down the site, zig-zagging left and right
    var gap = w * (vw <= 700 ? 1.6 : 1.75);                         // a bit wider than he is
    var first = vh * 1.1, lastY = maxScroll + vh * 0.45;
    var gates = [];
    for (var gi = 0; gi < SKI_GATES; gi++) {
      var gy = first + (lastY - first) * gi / (SKI_GATES - 1);
      var side = gi % 2 ? 1 : -1;
      // far enough out to the sides that you have to carve for every one (going straight scores nothing)
      var gcx = vw / 2 + side * Math.min(vw * (0.22 + Math.random() * 0.08), vw / 2 - gap / 2 - 6);
      var name = gi % 2 ? 'flagBlue' : 'flagRed';
      var fs = artSize(name, P);
      var pair = [-1, 1].map(function (s) {
        var f = artDiv(name, P, 'ski-flag');
        f.style.left = Math.round(gcx + s * gap / 2 - P * 1.5) + 'px';      // (the pole is the flag's 2nd pixel column)
        f.style.top = Math.round(gy - fs[1]) + 'px';
        document.body.appendChild(f);
        return f;
      });
      gates.push({ y: gy, cx: gcx, done: false, flags: pair });
    }
    // trees between the gates, kept well off the line from one gate to the next
    var tw = TREE_ART[0].length * P, th = TREE_ART.length * P, trees = [];
    var stops = [{ y: vh * 0.95, cx: vw / 2 }].concat(gates.map(function (g) { return { y: g.y, cx: g.cx }; }), [{ y: lastY + vh * 0.25, cx: vw / 2 }]);
    for (var si = 0; si < stops.length - 1; si++) {
      [0.35, 0.68].forEach(function (f) {
        var ty = stops[si].y + (stops[si + 1].y - stops[si].y) * f;
        var pathX = stops[si].cx + (stops[si + 1].cx - stops[si].cx) * f;
        for (var tries = 0; tries < 24; tries++) {
          var tx = tw * 0.5 + Math.random() * (vw - tw);
          // clear of the diagonal between the gates and of the columns straight above each gate
          var clear = tw * 0.36 + w * 0.1 + w * 0.4;
          if (Math.abs(tx - pathX) < clear || Math.abs(tx - stops[si].cx) < clear || Math.abs(tx - stops[si + 1].cx) < clear) continue;
          var t = document.createElement('div');
          t.className = 'ski-tree';
          t.setAttribute('aria-hidden', 'true');
          t.style.width = tw + 'px';
          t.style.height = th + 'px';
          t.style.left = Math.round(tx - tw / 2) + 'px';
          t.style.top = Math.round(ty - th) + 'px';
          t.style.backgroundImage = 'url(' + treeUrl() + ')';
          document.body.appendChild(t);
          trees.push({ x: tx, y: ty, el: t });
          break;
        }
      });
    }
    var score = 0, gatesPassed = 0, beastAfter = 1 + Math.floor(Math.random() * 5);   // the snow-cat turns up after gate 1-5
    var hud = document.createElement('div');
    hud.className = 'ski-hud';
    hud.setAttribute('role', 'status');
    hud.textContent = 'GATES 0/' + SKI_GATES;
    document.body.appendChild(hud);

    var el = artDiv('skiS', P, 'skier');
    document.body.appendChild(el);
    // the snow-cat: off screen above until a few seconds in
    var beast = document.createElement('div');
    beast.className = 'ski-beast';
    beast.setAttribute('aria-hidden', 'true');
    var BP = P >= 6 ? 5 : P;                                          // (a touch smaller on big screens)
    var bw = BEAST_ART.A[0].length * BP, bh = BEAST_ART.A.length * BP;
    beast.style.width = bw + 'px';
    beast.style.height = bh + 'px';
    beast.style.backgroundImage = 'url(' + beastUrl('A') + ')';
    var beastPic = 'A';
    document.body.appendChild(beast);
    var bState = 'waiting', bx = vw / 2, bGap = 0, lungeAt = 0, lungeT = -1, shove = 0, bFrameAt = 0, bFrame = 0;
    var bSadAt = 0, bWalkDir = 1, bWalkX = 0, kickAt = 0, yBase = 0.2;
    var medal = null;
    var x = vw / 2, vx = 0, sy = 0, yOnScreen = vh * 0.1, pose = 'skiS';
    var target = pointerNowX;
    var base = Math.max(450, Math.min(1500, maxScroll / 17));       // the whole site in about 20-25 seconds
    var start = performance.now(), last = start, sprayAt = 0, lastMarkY = -999, powAt = start, pows = 0;
    var phase = 'ski', stopT = 0, runFrom = 0;
    var onMove = function (e) { target = e.clientX; };
    var onTouch = function (e) { if (e.touches.length) target = e.touches[0].clientX; };
    var onKey = function (e) { if ((e.key === 'Escape' || e.key === 'Esc') && phase === 'ski') phase = 'bail'; };
    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('keydown', onKey, true);

    var spray = function (n, dir, big) {
      for (var i = 0; i < n; i++) {
        dustPuff(x + dir * w * 0.3 + (Math.random() - 0.5) * w * 0.3, yOnScreen + h * 0.85,
          dir * (40 + Math.random() * (big ? 160 : 70)), -(20 + Math.random() * (big ? 90 : 40)),
          700 + Math.random() * 500, P * (big ? 6 : 4), true);
      }
    };
    var drawTracks = function (now) {
      tg.clearRect(0, 0, vw, vh);
      while (marks.length && now - marks[0].t > 4200) marks.shift();
      tg.lineWidth = Math.max(2, P * 0.9);
      tg.lineCap = 'square';
      [-1, 1].forEach(function (sd) {
        for (var i = 1; i < marks.length; i++) {
          var a = marks[i - 1], b = marks[i];
          var age = (now - b.t) / 4200;
          tg.strokeStyle = 'rgba(110, 130, 170,' + (0.6 * Math.min(1, (1 - age) * 2)).toFixed(2) + ')';
          tg.beginPath();
          tg.moveTo(a.x + sd * 3.5 * P, a.y - sy);
          tg.lineTo(b.x + sd * 3.5 * P, b.y - sy);
          tg.stroke();
        }
      });
    };
    var finish = function () {
      [el, tc, hud, medal, beast, runner2].forEach(function (n) { if (n) n.remove(); });
      pieces.forEach(function (pc) { pc.el.remove(); });
      trees.forEach(function (tr) { tr.el.remove(); });
      gates.forEach(function (g) { g.flags.forEach(function (f) { f.remove(); }); });
      var res = document.querySelector('.ski-result');
      if (res) { res.classList.add('is-gone'); setTimeout(function () { res.remove(); }, 700); }
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('touchstart', onTouch);
      document.removeEventListener('touchmove', onTouch);
      window.removeEventListener('keydown', onKey, true);
      html.style.scrollBehavior = oldBehavior;
      html.classList.remove('ski-ride');
      if (stopSnow) setTimeout(stopSnow, 1500);
      skiing = false;
      releaseMookie('ski');
    };
    var ceremony = function () {
      // the score, and a medal hung on him if he earned one
      var award = null;
      for (var i = 0; i < SKI_MEDALS.length; i++) if (score >= SKI_MEDALS[i][0]) { award = SKI_MEDALS[i]; break; }
      // gold gets grudging praise, no medal gets snark, silver and bronze could go either way
      quipText = !award ? pick(BEAST_NOMEDAL) : award[1] === 'Gold' ? pick(BEAST_PRAISE) : pick(Math.random() < 0.5 ? BEAST_PRAISE : BEAST_SNARK);
      var res = document.createElement('div');
      res.className = 'ski-result';
      res.setAttribute('role', 'status');
      res.innerHTML = '<div class="ski-result-score">' + score + ' / ' + SKI_GATES + ' gates</div>' +
        '<div class="ski-result-medal">' + (award ? award[1] + ' medal!' : 'no medal this time') + '</div>';
      document.body.appendChild(res);
      html.classList.remove('ski-ride');                             // the band pictures come back once it's over
      if (award) {
        medal = artDiv(award[2], P, 'ski-medal');
        medal.style.left = Math.round(x - artSize(award[2], P)[0] / 2) + 'px';
        medal.style.top = Math.round(yOnScreen + h * 0.32) + 'px';
        document.body.appendChild(medal);
        playSample('chirp', 0.8);
        if (award[1] === 'Gold') playSample('applause', 0.3);
      }
    };
    sampleEl('applause');
    var beastIn = function () {
      bState = 'enter';
      bGap = yOnScreen + 4;                                           // its paws right at the top edge
      popWord('ROWR!', vw / 2, 30);
      playCatSound(buildHiss, 0.25);
    };
    // --- the crash: skis, poles and beanie fly everywhere; the snow-cat pounces; a brawl; both run off
    var pieces = [], crashAt = 0, brawlAt = 0, cx0 = 0, cy0 = 0, fleeDir = 1, runner2 = null, rx2 = 0;
    var puffAt2 = 0, wordAt2 = 0, bitAt2 = 0, thudAt2 = 0, quipText = '', quipShown = false;
    var fling = function (name, vx0, vy0, vr0, lie) {
      var d = artDiv(name, P, 'ski-piece');
      document.body.appendChild(d);
      var sz = artSize(name, P);
      pieces.push({ el: d, w: sz[0], h: sz[1], x: x, y: yOnScreen + h * 0.5, vx: vx0, vy: vy0, r: 0, vr: vr0, lie: lie,
        landY: yOnScreen + h * (0.5 + Math.random() * 0.9), done: false });
    };
    var crash = function (tr, now) {
      phase = 'crash';
      crashAt = now;
      pose = 'skiCrash';
      tr.el.classList.add('is-hit');
      for (var i = 0; i < 12; i++) {                                  // the tree dumps its snow on him
        dustPuff(tr.x + (Math.random() - 0.5) * tw, tr.y - sy - th * (0.3 + Math.random() * 0.6), (Math.random() - 0.5) * 120, 40 + Math.random() * 80, 900, P * (4 + Math.random() * 3), true);
      }
      playCatSound(buildThud, 0.55);
      playSample('meow', 0.6);
      popWord('OUCH!', x, yOnScreen - 10);
      setTimeout(function () { if (phase === 'crash') popWord('@ * @', x, yOnScreen + h * 0.1); }, 450);   // seeing stars
      var spread = Math.min(vw * 0.5, 620);                            // they go everywhere
      fling('skiLoose', -(spread * (0.5 + Math.random() * 0.5)), -(700 + Math.random() * 250), -(900 + Math.random() * 500), false);
      fling('skiLoose', spread * (0.5 + Math.random() * 0.5), -(650 + Math.random() * 250), 900 + Math.random() * 500, false);
      fling('poleLoose', -(spread * (0.3 + Math.random() * 0.4)), -(800 + Math.random() * 200), 1100, false);
      fling('poleLoose', spread * (0.3 + Math.random() * 0.4), -(500 + Math.random() * 200), -1100, false);
      fling('beanieLoose', (Math.random() - 0.5) * spread * 0.4, -(950 + Math.random() * 150), 600, true);
    };
    var updatePieces = function (dt) {
      pieces.forEach(function (pc) {
        if (!pc.done) {
          pc.vy += 1600 * dt;
          pc.x += pc.vx * dt;
          pc.y += pc.vy * dt;
          pc.r += pc.vr * dt;
          if (pc.vy > 0 && pc.y >= pc.landY) {                         // thunk: skis and poles stick in the snow
            pc.done = true;
            pc.y = pc.landY;
            pc.r = pc.lie ? 0 : (Math.random() - 0.5) * 50;
            dustPuff(pc.x, pc.y + pc.h * 0.4, 0, -30, 500, P * 4, true);
          }
        }
        pc.el.style.transform = 'translate(' + Math.round(pc.x - pc.w / 2) + 'px,' + Math.round(pc.y - pc.h / 2) + 'px) rotate(' + pc.r.toFixed(0) + 'deg)';
      });
    };
    var pawUrlW = null;
    var brawlBit = function () {
      var white = Math.random() < 0.5;
      var b = artDiv('paw', P, 'ski-brawl-bit');
      if (white) b.style.backgroundImage = 'url(' + (pawUrlW || (pawUrlW = pixelUrl(ART.paw, { k: '#16203a', c: '#f4f7fb', m: '#c6d4e6', d: '#8ea6c8' }))) + ')';
      var a = Math.random() * Math.PI * 2, R = w * 0.55;
      b.style.transform = 'translate(' + Math.round(cx0 + Math.cos(a) * R - P * 6) + 'px,' + Math.round(cy0 + Math.sin(a) * R * 0.7 - P * 6) + 'px) rotate(' + Math.round(a * 180 / Math.PI) + 'deg)';
      document.body.appendChild(b);
      setTimeout(function () { b.remove(); }, 170);
    };
    var wipeout = function () {
      var res = document.createElement('div');
      res.className = 'ski-result';
      res.setAttribute('role', 'status');
      res.innerHTML = '<div class="ski-result-score">WIPEOUT!</div><div class="ski-result-medal">the snow-cat got you \u00b7 ' + score + ' / ' + SKI_GATES + ' gates</div>';
      document.body.appendChild(res);
      html.classList.remove('ski-ride');
    };
    var quip = function (text) {
      var q = document.createElement('div');
      q.className = 'beast-quip';
      q.setAttribute('role', 'status');
      q.textContent = text;
      q.style.left = Math.round(Math.max(vw * 0.25, Math.min(vw * 0.75, bx))) + 'px';
      q.style.top = Math.round(Math.max(8, yOnScreen - bGap - bh - 50)) + 'px';
      document.body.appendChild(q);
      setTimeout(function () { q.remove(); }, 2900);
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var t = (now - start) / 1000;
      updatePieces(dt);
      if (phase === 'crash') {
        // a moment to see stars, then the snow-cat pounces (bounding in from the top if he wasn't out yet)
        if (now - crashAt > 650) {
          if (bState === 'waiting') beastIn();
          if (bState !== 'pounce') { bState = 'pounce'; popWord('GOTCHA!', bx, Math.max(30, yOnScreen - bGap - bh * 0.6)); }
          bGap -= vh * 1.4 * dt;
          bx += (x - bx) * Math.min(1, dt * 6);
          if (bGap <= -h * 0.35) {
            phase = 'brawl'; brawlAt = now; bState = 'brawl';
            cx0 = x; cy0 = yOnScreen + h * 0.55;
            el.style.display = 'none'; beast.style.display = 'none';
            playCatSound(buildHiss, 0.35);
          }
        }
      } else if (phase === 'brawl') {
        // the cartoon dust-up: a swirling cloud, paws flying out of it, cartoon swearing
        if (now - puffAt2 > 30) {
          puffAt2 = now;
          for (var q2 = 0; q2 < 2; q2++) {
            var a2 = Math.random() * Math.PI * 2, r2 = w * (0.15 + Math.random() * 0.45);
            dustPuff(cx0 + Math.cos(a2) * r2, cy0 + Math.sin(a2) * r2 * 0.7, -Math.sin(a2) * 160, Math.cos(a2) * 110, 450, P * (6 + Math.random() * 5), true);
          }
        }
        if (now - bitAt2 > 140) { bitAt2 = now; brawlBit(); }
        if (now - wordAt2 > 300) { wordAt2 = now; popWord(wordAt2 - brawlAt < 320 ? '@#$%!' : pick(BEAST_BRAWL), cx0 + (Math.random() - 0.5) * w * 1.4, cy0 - w * 0.6 - Math.random() * w * 0.4); }
        if (now - thudAt2 > 420) { thudAt2 = now; playCatSound(buildThud, 0.22); }
        if (now - brawlAt > 2400) {
          // out they burst, in opposite directions
          phase = 'flee';
          fleeDir = Math.random() < 0.5 ? -1 : 1;
          runner2 = makeWalker(P, 'ski-runner' + (fleeDir < 0 ? ' is-left' : ''));
          runner2.style.setProperty('--pace', '320ms');
          rx2 = cx0;
          bState = 'flee'; bx = cx0;
          bGap = yOnScreen - (cy0 + bh * 0.35);
          beast.style.display = '';
          for (var q3 = 0; q3 < 14; q3++) dustPuff(cx0 + (Math.random() - 0.5) * w, cy0 + (Math.random() - 0.5) * w * 0.5, (Math.random() - 0.5) * 300, -(Math.random() * 120), 700, P * 7, true);
          popWord('nope nope nope!', cx0 + fleeDir * w * 0.6, cy0 - w * 0.5);
          setTimeout(function () { popWord('...ow.', cx0 - fleeDir * w * 0.6, cy0 - w * 0.9); }, 400);
        }
      } else if (phase === 'flee') {
        rx2 += fleeDir * vw * 0.85 * dt;
        bx -= fleeDir * vw * 0.6 * dt;
        placeWalker(runner2, rx2 - 19 * P, cy0 - 26 * P);
        if ((rx2 < -40 * P || rx2 > vw + 40 * P) && (bx < -bw || bx > vw + bw)) {
          phase = 'wiped'; stopT = now;
          beast.style.display = 'none'; bState = 'gone';
          wipeout();
        }
      } else if (phase === 'wiped') {
        if (now - stopT > 3800) { finish(); return; }
      }
      if (phase === 'ski') {
        // steering: no momentum, he just goes where you point (with a hair of smoothing so it
        // isn't jittery). His speed sideways only decides how hard he leans.
        var nx = x + (target - x) * Math.min(1, dt * 16);
        nx = Math.max(w * 0.4, Math.min(vw - w * 0.4, nx));
        var rawVx = (nx - x) / Math.max(dt, 0.001);
        vx += (rawVx - vx) * Math.min(1, dt * 12);
        x = nx;
        var steer = Math.max(-1, Math.min(1, vx / 500));
        pose = steer < -0.25 ? 'skiL' : steer > 0.25 ? 'skiR' : 'skiS';
        // down the mountain: a little slower while carving hard
        yBase += ((bState === 'chase' || bState === 'enter' ? 0.34 : 0.2) - yBase) * Math.min(1, dt * 1.2);
        yOnScreen = vh * (0.1 + (yBase - 0.1) * Math.min(1, t / 1.2));
        if (t > 0.6) sy = Math.min(maxScroll, sy + base * (1 - 0.3 * Math.abs(steer)) * Math.min(1, (t - 0.6) / 1.2) * dt);
        window.scrollTo(0, sy);
        var feetY = sy + yOnScreen + h * 0.62;                       // where his ski tails are, in page terms
        if (feetY - lastMarkY > 10) { lastMarkY = feetY; marks.push({ x: x, y: feetY, t: now }); }
        // gates: through the flags is +1
        for (var k = 0; k < gates.length; k++) {
          var g = gates[k];
          if (g.done || feetY < g.y) continue;
          g.done = true;
          gatesPassed++;
          if (Math.abs(x - g.cx) < gap / 2 - P) {
            score++;
            hud.textContent = 'GATES ' + score + '/' + SKI_GATES;
            hud.classList.remove('is-bump'); void hud.offsetWidth; hud.classList.add('is-bump');
            popWord('+1', x, yOnScreen - 16);
            playCatSound(buildDing, 0.25);
            g.flags.forEach(function (f) { f.classList.add('is-made'); });
          } else {
            g.flags.forEach(function (f) { f.classList.add('is-missed'); });
          }
        }
        if (Math.abs(steer) > 0.6 && now - sprayAt > 110) { sprayAt = now; spray(1, steer > 0 ? 1 : -1, false); }
        if (pows < 2 && Math.abs(steer) > 0.9 && now - powAt > 9000 && Math.random() < 0.02) { powAt = now; pows++; popWord('pow pow!', x, yOnScreen - 20); }
        if (sy >= maxScroll - 1 && t > 1.5) {
          // the bottom: skate on down the screen a little, then the hockey stop
          phase = 'runout';
          stopT = now;
          runFrom = yOnScreen;
        }
        // the snow-cat gallops down after him (bGap = from its paws to Mookie's head, on screen)
        var mSpeed = base * (1 - 0.3 * Math.abs(steer));
        if (bState === 'waiting' && gatesPassed >= beastAfter) beastIn();
        // trees: hit one and that's the end of the run
        for (var ti = 0; ti < trees.length; ti++) {
          var tr = trees[ti];
          if (feetY > tr.y - th * 0.3 && feetY < tr.y + P * 2 && Math.abs(x - tr.x) < tw * 0.36 + w * 0.1) { crash(tr, now); break; }
        }
        if (bState === 'enter' || bState === 'chase') {
          var bSpeed = base * (0.9 + 0.08 * Math.sin(t * 1.3));       // surges now and then
          bGap -= (bSpeed - mSpeed) * dt;
          if (bState === 'enter' && bGap < yOnScreen - bh * 0.15) bState = 'chase';
          if (shove > 0) { var sh = Math.min(shove, vh * 0.6 * dt); bGap += sh; shove -= sh; }   // tumbling back
          var maxGap = Math.max(h * 0.6, yOnScreen - bh - P * 2);         // never further back than fully on screen
          if (bState === 'chase') bGap = Math.min(bGap, maxGap);
          // lunge when he gets close, miss, and tumble back
          if (bGap < h * 0.35 && now - lungeAt > 2500) {
            lungeAt = now; lungeT = 0;
            popWord(pick(['ROWR!', 'GRRAAH!', 'mine!']), bx, yOnScreen - bGap - bh * 0.8);
            playCatSound(buildHiss, 0.3);
            setTimeout(function () {
              if (phase !== 'ski') return;
              popWord(pick(['eek!', 'nope!', 'mrrp!']), x, yOnScreen - 14);
              spray(6, 0, true);
              shove = vh * 0.22;
            }, 260);
          }
          bGap = Math.max(bGap, h * 0.1);
          bx += (x - bx) * Math.min(1, dt * 1.6);                      // he can't turn as fast as Mookie
        }
      } else if (phase === 'runout') {
        var u = Math.min(1, (now - stopT) / 700);
        yOnScreen = runFrom + (vh * 0.62 - h * 0.6 - runFrom) * (1 - (1 - u) * (1 - u));
        var feet2 = sy + yOnScreen + h * 0.62;
        if (feet2 - lastMarkY > 10) { lastMarkY = feet2; marks.push({ x: x, y: feet2, t: now }); }
        if (u >= 1) {
          phase = 'stopped';
          stopT = now;
          var dir = vx >= 0 ? 1 : -1;
          pose = dir > 0 ? 'skiR' : 'skiL';
          spray(14, dir, true);
          playCatSound(buildThud, 0.3);
          foundEgg('ski');                                           // (made it all the way down)
          setTimeout(function () { if (phase === 'stopped') { pose = 'skiS'; ceremony(); } }, 600);
        }
      } else if (phase === 'bail') {
        phase = 'gone';
        spray(8, 0, false);
        finish();
        return;
      } else if (phase === 'stopped' && now - stopT > 6600) {
        spray(6, 0, false);                                          // and off he goes in a puff of snow
        finish();
        return;
      }
      // the snow-cat: at the bottom he skids to a stop up the slope and sulks, then trudges off
      if ((phase === 'runout' || phase === 'stopped') && (bState === 'chase' || bState === 'enter')) {
        bState = 'sulk'; bSadAt = now;
      }
      if (bState === 'sulk') {
        var sulkAt = Math.min(yOnScreen - P * 6, bh + vh * 0.05);      // where his paws rest: fully on screen, above Mookie
        bGap += ((yOnScreen - sulkAt) - bGap) * Math.min(1, dt * 2);
        bx += (x - bx) * Math.min(1, dt * 0.8);
        if (now - bSadAt > 500 && beastPic !== 'sad') { beastPic = 'sad'; beast.style.backgroundImage = 'url(' + beastUrl('sad') + ')'; popWord('hmph.', bx, yOnScreen - bGap - bh - 10); }
        if (phase === 'stopped' && now - stopT > 1500 && !quipShown && quipText) { quipShown = true; quip(quipText); }
        if (phase === 'stopped' && now - stopT > 3900) {
          bState = 'leave'; bWalkX = bx; bWalkDir = bx < vw / 2 ? -1 : 1;
          if (BEAST_PRAISE.indexOf(quipText) < 0) popWord('*sigh*', bx, yOnScreen - bGap - bh - 10);
        }
      } else if (bState === 'leave') {
        bWalkX += bWalkDir * vw * 0.22 * dt;                           // a slow, sad trudge
        bx = bWalkX;
        if (bx < -bw || bx > vw + bw) { bState = 'gone'; beast.style.display = 'none'; }
      }
      if (bState !== 'waiting' && bState !== 'gone' && bState !== 'brawl') {
        var running = bState === 'enter' || bState === 'chase' || bState === 'pounce' || bState === 'flee';
        if (running && now - bFrameAt > 140) {
          bFrameAt = now; bFrame = 1 - bFrame;
          beastPic = bFrame ? 'B' : 'A';
          beast.style.backgroundImage = 'url(' + beastUrl(beastPic) + ')';
        }
        var lungeY = 0;
        if (lungeT >= 0) { lungeT += dt; lungeY = Math.sin(Math.min(1, lungeT / 0.35) * Math.PI) * h * 0.45; if (lungeT > 0.35) lungeT = -1; }
        var bob = bState === 'leave' ? Math.abs(Math.sin(now / 160)) * -P * 2 : (running ? (bFrame ? -P : 0) : 0);
        beast.style.transform = 'translate(' + Math.round(bx - bw / 2) + 'px,' + Math.round(yOnScreen - bGap - bh + lungeY + bob) + 'px)';
        if (running && now - kickAt > 120) {                           // snow kicked up behind him
          kickAt = now;
          dustPuff(bx + (Math.random() - 0.5) * bw * 0.6, yOnScreen - bGap - P * 2, (Math.random() - 0.5) * 80, -(30 + Math.random() * 50), 600, P * 4, false);
        }
      }
      drawTracks(now);
      setArt(el, pose, P);
      var yOff = pose === 'skiCrash' ? h - artSize('skiCrash', P)[1] : 0;
      el.style.transform = 'translate(' + Math.round(x - w / 2) + 'px,' + Math.round(yOnScreen + yOff) + 'px)';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // tap or click the name at the top three times quickly
  (function () {
    var name = loop && loop.querySelector('.blocks > p');
    if (!name) return;
    var taps = [];
    name.addEventListener('click', function () {
      var now = performance.now();
      taps.push(now);
      while (taps.length && now - taps[0] > 1200) taps.shift();
      if (taps.length >= 3) {
        taps = [];
        try { window.getSelection().removeAllRanges(); } catch (err) {}   // (a triple-click selects the text)
        ski();
      }
    });
  })();
  var skiTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    skiTyped = (skiTyped + e.key.toLowerCase()).slice(-3);
    if (skiTyped === 'ski') { skiTyped = ''; ski(); }
  });
  if (hashHas('ski')) setTimeout(ski, 1000);

  // --- Deep Dive: type "scuba" (or press and hold the Swap colors button on a phone). A boat bobs on
  // the water near the top of the page with Mookie aboard in a wetsuit, mask, tank and fins; he tips
  // backward over the side (backside first, like a pro) and dives to the bottom of the site while
  // the page scrolls. Steer with the mouse or a finger; point lower to dive faster, higher to slow
  // down and look. The water gets murkier with depth, until only a pool of light round him is clear.
  // On the way (random every dive, so he never sees everything): schools of fish that scatter,
  // sharks, a dolphin pod, jellyfish (glowing in the deep), a whale, pufferfish that puff up when he
  // gets close, starfish and clams on rocky ledges (clams open: bubbles, or a pearl). At the bottom:
  // sand, seaweed and a treasure chest that bursts open with gold, then a card of what he spotted.
  var SEA_ART = {
    diveA: [
      '.....kck........kck.....',
      '....kcck........kcck....',
      '....kccckkkkkkkkccck....',
      '....kcccddddddddccck....',
      '...kcccddddddddddccck...',
      '....kkKKKKKKKKKKKKkk....',
      '...kKKKwbbbbKwbbbKKKk...',
      '...kKKKbbbbbKbbbbKKKk...',
      '....kdKKKKKKKKKKKKdk....',
      '....kdddccccccccdddkk...',
      '.....kddccccccccddUUUk..',
      '......kddccTTTcddkTTTk..',
      '.......kddcTTTkkkkTTTk..',
      '.......kkkkkkkkkkkTTTk..',
      '....kkkXXXXXXXXXXkTTTk..',
      '...kxxxXXXXXXXXXXxxxTk..',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk.kk',
      '...kdddxxxxvvxxxxdddkkcc',
      '...kdddxxxxvvxxxccddkkcc',
      '....kkkxxxxvvxxxcccckccc',
      '.......kxxxkkxxxkccccccc',
      '.......kxxxkkxxxkkkcccck',
      '.......kxxxkkxxxk..kkcck',
      '.......kxxxkkxxxk....kk.',
      '.......kxxFkkxxxk.......',
      '......kFFFFkkFFFFk......',
      '......kFFFFkkFFFFk......',
      '......kFFFFkkFFFFk......',
      '......kFFFFkkFFQFFk.....',
      '......kFFFFk.kkkkk......',
      '.....kFFFFFk............',
      '....kFFFQFFk............'
    ],
    diveB: [
      '.....kck........kck.....',
      '....kcck........kcck....',
      '....kccckkkkkkkkccck....',
      '....kcccddddddddccck....',
      '...kcccddddddddddccck...',
      '....kkKKKKKKKKKKKKkk....',
      '...kKKKwbbbbKwbbbKKKk...',
      '...kKKKbbbbbKbbbbKKKk...',
      '....kdKKKKKKKKKKKKdk....',
      '....kdddccccccccdddkk...',
      '.....kddccccccccddUUUk..',
      '......kddccTTTcddkTTTk..',
      '.......kddcTTTkkkkTTTk..',
      '.......kkkkkkkkkkkTTTk..',
      '....kkkXXXXXXXXXXkTTTk..',
      '...kxxxXXXXXXXXXXxxxTk..',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk...',
      '...kxxxxxxxvvxxxxxxxk.kk',
      '...kdddxxxxvvxxxxdddkkcc',
      '...kdddxxxxvvxxxccddkkcc',
      '....kkkxxxxvvxxxcccckccc',
      '.......kxxxkkxxxkccccccc',
      '.......kxxxkkxxxkkkcccck',
      '.......kxxxkkxxxk..kkcck',
      '.......kxxxkkxxxk....kk.',
      '.......kxxFkkxxxk.......',
      '......kFFFFkkFFFFk......',
      '......kFFFFkkFFFFk......',
      '......kFFFFkkFFFFk......',
      '.....kFFQFFkkFFFFk......',
      '......kkkkk.kFFFFk......',
      '............kFFFFFk.....',
      '............kFFQFFFk....'
    ],
    boat: [
      '..............................................................',
      '..............kkkkkkkkk.......................................',
      '.............knrrrrrrrwk......................................',
      '.............knrrrrrwwwk......................................',
      '.............knrrrrwwwrk......................................',
      '.............knrrwwwwrrk......................................',
      '.............knrwwwrrrrk......................................',
      '.............knwwrrrrrrk..............................kkkkkkk.',
      '.............knkkkkkkkk..............................kGGGGGGGk',
      '.............knk.....................................kGgggggGk',
      '.............knk.....................................kGgggggGk',
      '...kkkkkkkkkkknkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkGgggggGk',
      '..koooooooooooooooooooooooooooooooooooooooooooooooooooGGGGGGGk',
      '..kOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOGGGGGGGk',
      '...kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwGGkk.',
      '....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwGGk..',
      '.....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGGk..',
      '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkGGk..',
      '......krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkGGk..',
      '.......kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkGGk..',
      '........kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkGGk..',
      '.........kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkkGGkk.',
      '..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkGGGGGk',
      '.......................................................kGGGGGk',
      '........................................................kkkkk.',
      '..............................................................'
    ],
    shark: [
      '......................kggk....................',
      '.....................kgggk....................',
      'k...................kgggggk...................',
      'gk.........kkkkkkkkkggggggkkkkkkk.............',
      'gGk....kkkkggggggggggggggggggggggkkkk.........',
      'gGGk.kkggggggggggggggggggggggggggggggkk.......',
      'ggGkkggggggggggggggggggggggggggggggwgggk......',
      'ggGGgggggggggggggggggggggggggggggggeegggk.....',
      'ggGGGggggggggggggggggggggggggGGGgggggggggk....',
      'gggggggggggggggggggggggggggggggggggggggggk....',
      'gggkgggghhhhhhhhhhhhhhhhhhhhhhGGGhhhhhggkk....',
      'gggkkggghhhhhhhhhhhhhhhhhhhhhhhhhhhhwheeeek...',
      'ggk..kkggghhhhhhhhhhhhhhhhhhhhhhhheeeekkkk....',
      'gk.....kkkkgggghhhhhGGGGGhhhhhhggkkkkk........',
      'gk.........kkkkkkkkkGGGGkkkkkkkkk.............',
      'k.................kGGGkk......................',
      '..................kGGk........................',
      '...................kk.........................'
    ],
    jellyA: [
      '....JJJJJJJJ....',
      '...JjjjjjjjjJ...',
      '..JjjiiiiiijjJ..',
      '.JjjiiiiiiiijjJ.',
      'JjjjiiiiiiiijjjJ',
      'JjjjjieiiiejjjjJ',
      'JjjjjjjjjjjjjjjJ',
      'JjjjjjjjjjjjjjjJ',
      '.JJJJJJJJJJJJJJJ',
      '.JJJJJJJJJJJJJJJ',
      '..JjJJjJ.JjJJjJ.',
      '..JjJ.JjJJjJJjJ.',
      '...JJ..J.JJ.JJ..',
      '...JjJJjJjJJjJ..',
      '...JjJjJJjJjJ...',
      '...JJJJ.JJ.J....',
      '..JjJjJJjJJjJ...',
      '.JjJJjJJjJJjJ...',
      '..J..J..JJ.JJJ..',
      '.JjJJjJ.JjJ.JjJ.',
      '.JjJ.JjJ.JjJJjJ.',
      '..JJ..JJ..J..J..',
      '................',
      '................'
    ],
    jellyB: [
      '....JJJJJJJJ....',
      '...JjjjjjjjjJ...',
      '..JjjiiiiiijjJ..',
      '.JjjiiiiiiiijjJ.',
      'JjjjiiiiiiiijjjJ',
      'JjjjjieiiiejjjjJ',
      'JjjjjjjjjjjjjjjJ',
      'JjjjjjjjjjjjjjjJ',
      '.JJJJJJJJJJJJJJJ',
      '.JJJJJJJJJJJJJJJ',
      '...JjJJjJJjJjJ..',
      '...JjJJjJjJJjJ..',
      '...JJ.JJJJ.JJ...',
      '..JjJJjJjJJjJ...',
      '..JjJjJJjJJjJ...',
      '..JJ.J..J..JJ...',
      '.JjJJjJJjJ.JjJ..',
      '.JjJJjJ.JjJ.JjJ.',
      '..JJ.JJJ.JJ..J..',
      '..JjJ.JjJJjJJjJ.',
      '...JjJJjJJjJJjJ.',
      '....J..J..J.JJ..',
      '................',
      '................'
    ],
    whale: [
      '....................................................................................',
      '....................................................................................',
      '....................................................................................',
      '....................................................................................',
      '.................................KKKKKKKKKKKKKKKKKK.....KK..........................',
      '..........................KKKKKKKBBBBBBBBBBBBBBBBBBKKKKKNNK.........................',
      'K.....................KKKKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBNNKKKK......................',
      'BK.................KKKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBKKK...................',
      'BBK.............KKKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBKKK................',
      'KBBK..........KKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBKK..............',
      'KBBBK........KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.............',
      '.KBBBK.....KKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBKK...........',
      '.KBBBBK...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..........',
      '.KBBBBBK.KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.........',
      '..KBBBBBKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBwBBBBBBBBK........',
      '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBeeBBBBBBBK........',
      '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.......',
      '...KBKKKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.......',
      '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.......',
      '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBNNNNBK.......',
      '..KBBBBKKBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBNNNNNNNBBBK........',
      '..KBBBK.KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBNNNNBBBBBBBBBK........',
      '.KBBBK...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK.........',
      '.KBBBK....KBBBBBBllllllllllllllllllllllllllllllllllllllllllllllllllllllBBK..........',
      '.KBBK......KKBBBllllllllllllllllllllllllllllllllllllllllllllllllllllllllK...........',
      'KBBK.........KBBllllllllllllllllllllllllllllllllllllllllllllllllllllllllK...........',
      'KBK...........KKBlllNllNllNllNllNllNllNllNllNllNllNllNllNllNllNllNlllllK............',
      'BK..............KKKlllllllllllllllllllllNNNNNNNNNNNllllllllllllllllllKK.............',
      'BK.................KNllNllNllNllNllNllNNNNNNNNNNllNllNllNllNllNllNlKK...............',
      'K...................KKKKKlllllllllllllNNNNNNNNlllllllllllllllllKKKK.................',
      '.........................KKKKKKKKlllllNNNNNllllllllllllKKKKKKKK.....................',
      '.................................KKKKNNNNKKKKKKKKKKKKKK.............................',
      '....................................KNKKK...........................................',
      '.....................................K..............................................'
    ],
    starfish: [
      '......kssk.....',
      '......kssk.....',
      '......kssk.....',
      '......kssk.....',
      '.kkk.kkssk..kkk',
      'kssskssssskksss',
      'ksssssssssyssss',
      '.kkssssyssssskk',
      '...kkssssskkk..',
      '....kysssssk...',
      '...kssssssssk..',
      '...kssskksssk..',
      '..ksssk..ksssk.',
      '..ksssk..ksssk.',
      '...kkk....kkk..'
    ],
    puffer: [
      '..........kYk.......',
      '.........kYYk.......',
      '......kkkYYYYk......',
      '....kkyyyyyYYk......',
      '...kyyyyyyyyyyk.....',
      'k.kyyyyyYyyyywyk....',
      'YkyyyyYyyyyyyeyyk...',
      'YYyyyyyyyyYyyyyykk..',
      'YYyyyyyyyyyyyyyySSk.',
      'YkyyyYyyyyyyyyyySSk.',
      'k.kttttttttttttkkk..',
      '...kttttttttttk.....',
      '....kkyyyyyykk......',
      '......kkkkkk........',
      '....................',
      '....................'
    ],
    puffed: [
      '............kYk...........',
      '.......k....kYk....k......',
      '......kYk.kkkYkk..kYk.....',
      '......kYkkyyyYyykkYYk.....',
      '......kkYyyyyyyyyyYk......',
      '.....kyyyyyyyyyyyyyyk.....',
      '..kkkyyyyyyyyyyyyyyyyk.kk.',
      '.kYYkyyyyyyyyyyyyyyyykkYYk',
      '..kYYyyyyyyyyyyyyyyyyyYkk.',
      '...kyyyyywyyyyyyywyyyyk...',
      '..kyyyyyyeyyyyyyyeyyyyyk..',
      '..kyyyyyyyyyyyyyyyyyyyyk..',
      'kkkyyyyyyyyyyyyyyyyyyyykkk',
      'YYYYyyyyyyyyyyyyyyyyyyyYYY',
      'kkkyyyyyyyyyyyyyyyyyyyykkk',
      '..kyyttttttttttttttttyyk..',
      '...kytttttttSSSttttttyk...',
      '...kytttttttSSSttttttykk..',
      '..kYYyttttttttttttttykYYk.',
      '.kYYkyyttttttttttttyykkYYk',
      '..kk.kyyyyttttttyyyyk..kk.',
      '......kkyyyyyyyyyykk......',
      '.......kYkyyyyyykkYk......',
      '......kYYkkkkYkk.kYYk.....',
      '......kYk...kYk...kYk.....',
      '.......k....kYk....k......'
    ],
    dolphin: [
      '.................kNNk...................',
      '.................kNNk...................',
      '................kNNNNk..................',
      'k...........kkkkkNNNNNkkkk..............',
      'Nk......kkkkNNNNNNNNNNNNNNkkkk..........',
      'NNk...kkNNNNNNNNNNNNNNNNNNNNNNkk........',
      'NNNk.kNNNNNNNNNNNNNNNNNNNNNNNNwNk.......',
      'NNNNkNNNNNNNNNNNNNNNNNNNNNNNNNeNNk......',
      'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkkkkk.',
      'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk',
      'NNNNkNNNllllllllllllllllllllllllNNNNNNNk',
      'NNNk.kNNllllllllllllllllllllllllklllllk.',
      'NNk...kkNNllllllllllllllllllllkk.kkkkk..',
      'Nk......kkkkNNNNNNBBBBNNNNkkkk..........',
      'k...........kkkkkBBBBkkkkk..............',
      '................kBBkk...................',
      '...............kBBk.....................',
      '................kk......................'
    ],
    fish: [
      'k.kkkkkk.',
      'Skssssssk',
      'SSsssssek',
      'SSssssssk',
      'Skssssssk',
      'k.kkkkkk.'
    ],
    clam: [
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '...kkkkkkkkkkkk...',
      '..kaaaaaaaaaaaak..',
      '.kaaaaaaaaaaaaaak.',
      'kaaAaaAaaAaaAaaAak',
      'kaaaaaaaaaaaaaaaak',
      'kaaaaaaaaaaaaaaaak',
      '.kaAaaAaaAaaAaaAk.',
      '..kaaaaaaaaaaaak..',
      '...kkaaaaaaaakk...'
    ],
    clamOpen: [
      '...kkkkkkkkkkkk...',
      '..kaaaaaaaaaaaak..',
      '.kaAaaAaaAaaAaaAk.',
      'kaaaaaaaaaaaaaaaak',
      'kaaaaaaaaaaaaaaaak',
      '.kkkkkkkkkkkkkkkk.',
      '..................',
      '..................',
      '..kkkkkkkkkkkkkkk.',
      '.kpppppppppppppppk',
      'kapppppppppppppppk',
      'kaaaaaaaaaaaaaaaak',
      '.kaAaaAaaAaaAaaAk.',
      '..kkkaaaaaaaakkk..'
    ],
    clamPearl: [
      '...kkkkkkkkkkkk...',
      '..kaaaaaaaaaaaak..',
      '.kaAaaAaaAaaAaaAk.',
      'kaaaaaaaaaaaaaaaak',
      'kaaaaaaaaaaaaaaaak',
      '.kkkkkkkkkkkkkkkk.',
      '.......kPPk.......',
      '......kPwPPk......',
      '..kkkkkPPPPkkkkkk.',
      '.kppppppPPpppppppk',
      'kapppppppppppppppk',
      'kaaaaaaaaaaaaaaaak',
      '.kaAaaAaaAaaAaaAk.',
      '..kkkaaaaaaaakkk..'
    ],
    ledge: [
      '................kkkkkkkk......................',
      '..............kkGzZGGzZGkkk...................',
      '.............kGgggggGGGGGzZk..................',
      '.....kkkkkk.kzZggggggGGGGGGk.kkkkkkkk.........',
      '...kkzZGGzZkGgggggggggGGGGGGkzZGGzZGGkk.......',
      '..kGggggGGGGggggggggggGGGGGGgggggGGGGzZk......',
      '.kgggggggGGGGgggggggggGGGGgggggggggGGGGGk.....',
      'kzZgggggggGGGggggggggGGGGggggggggggGGGGGGkkk..',
      'GgggggggggGGGGGggggGGGGGGggggggggggGGGGGGzZGkk',
      'GGgggggggGGGGGGGGGGGGGGGGGggggggggGGGGgggggGGz',
      'GGGGgggGGGGGGGGGGGGGGGGGGGGGGgggGGGGGGgggggGGG',
      'GGGGGGGGGGGGGGKKGGGGGGGGGGGGGGGGGGGGGGgggggGGG',
      'kGGGGGGGGGGGGGGGGGGGGGGGGGGKKGGGGGGGGGGGGGGGGG',
      '.kGGGKKGGGGGGGGGGGGGGGKKGGGGGGGGGGGGGGKKGGGGGG',
      '..kGGGGGGGGGGkkkGGGGGGGGkkkGGGGGGGGGGGGGGGGGGG',
      '...kkGGGGGGkk...kkkkkkkk...kkGGGGGGGGkkkGGGGkk'
    ],
    chest: [
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '.........kkkkkkkkkkkk.........',
      '......kkkooooooooooookkk......',
      '....kkooooooouuuuoooooookk....',
      '..kkooooooooouuuuoooooooookk..',
      '.kOOOOOOOOOOOuuuuOOOOOOOOOOOk.',
      '.kOOOOOOOOOOOuuuuOOOOOOOOOOOk.',
      '.kOOOOOOOOOOOuuuuOOOOOOOOOOOk.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kuuOOuuuuuuuuKKuuuuuuuuOOuuk.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kooOOooooooooooooooooooOOook.'
    ],
    chestOpen: [
      '..kkOOOOOOOOOOOOOOOOOOOOOOkk..',
      '.kooooooooooooooooooooooooook.',
      '.kooooooooooooooooooooooooook.',
      '.kooooooooooooooooooooooooook.',
      '.kOOOOOOOOOOOOOOOOOOOOOOOOOOk.',
      '.kOOOOOOOOOOOOOOOOOOOOOOOOOOk.',
      '..kkkkkkkkkkkkkkkkkvvkkkkkkk..',
      '.......krrkkkkkkkkvvvvk.......',
      '......krrrryYyyyyyvvvvkk......',
      '....kkyrrrryyywyyyYvvyyykk....',
      '...kyyyYrryyyyyyyyyyyyyyyyk...',
      '..kyyyyyyyyyyyyyYyyyyyYyyyyk..',
      '..kyyyyyyyYyyyyyyyyyyyyyyyyk..',
      '.koyyyyyyyyyyyyyyyyyyyyyyyyok.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kuuOOuuuuuuuuKKuuuuuuuuOOuuk.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kooOOooooooouuuuoooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kooOOooooooooooooooooooOOook.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kuuOOuuuuuuuuuuuuuuuuuuOOuuk.',
      '.kooOOooooooooooooooooooOOook.'
    ],
    weedA: [
      '...KzzK...',
      '....KzZK..',
      '....KzZKK.',
      '.....KzZzK',
      '.....KzzK.',
      '.....KzZK.',
      '.....KzZK.',
      '....KzZK..',
      '....KzzK..',
      '...KzZzK..',
      '..KzZKK...',
      '..KzZK....',
      '.KzzK.....',
      '.KzZK.....',
      '.KzZK.....',
      '.KzZzK....',
      '..KzzK....',
      '..KzZK....',
      '...KzZK...',
      '....KzZK..',
      '....KzzKK.',
      '.....KzZzK',
      '.....KzZK.',
      '.....KzZK.',
      '.....KzzK.',
      '....KzZK..',
      '....KzZK..',
      '...KzZzK..',
      '..KzzKK...',
      '..KzZK....'
    ],
    weedB: [
      '.....KzzK.',
      '.....KzZK.',
      '.....KzZK.',
      '....KzZzK.',
      '...KzzKK..',
      '...KzZK...',
      '..KzZK....',
      '..KzZK....',
      '.KzzK.....',
      '.KzZzK....',
      '.KzZK.....',
      '.KzZK.....',
      '..KzzK....',
      '...KzZK...',
      '...KzZKK..',
      '....KzZzK.',
      '....KzzK..',
      '.....KzZK.',
      '.....KzZK.',
      '.....KzZK.',
      '.....KzzK.',
      '....KzZzK.',
      '...KzZKK..',
      '...KzZK...',
      '..KzzK....',
      '..KzZK....',
      '.KzZK.....',
      '.KzZzK....',
      '.KzzK.....',
      '.KzZK.....'
    ],
    wreck: [
      '................................................................................................',
      '..........................................................kkk...................................',
      '.........................................................knnnkk.................................',
      '........................................................knnnnnnk................................',
      '........................................................knnnnnnnk...............................',
      '.......................................................knnnkknnnkkkkkkkkk.......................',
      '.......................................................knnnkWWhhhhhhhhhhhk......................',
      '......................................................knnnkkhWWWhhhhhhhhhk......................',
      '......................................................knnnkkhhhhWWWhhhhhhk......................',
      '.....................................................knnnk.khhhhhhWWWhhhhk......................',
      '.....................................................knnnk.khhhhhhhhhWWWhk......................',
      '....................................................knnnk..khhhhhhhhhhhWWk......................',
      '....................................................knnnk...kkkkkkkkkkkkk.......................',
      '...................................................knnnk........................................',
      '...................................................knnnk........................................',
      '..................................................knnnk......................kkkkkkkkkkkkk......',
      '........................................kkkkkkkkkkknnnkkkkkkkkkkkkkkkkkkkkkkkOOOOOOOOOOOOOk.....',
      '.......................................kqqqqqqqqqqnnnqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqk.....',
      '...................................kkkkkqqqqqqqqqqnnnqqqqqqqqqqqqqqqqqqqqqqqqqqqqqnqqqqqqqk.....',
      '.....................kkkkkkkkkkkkkkOOOOOqqqqqqqqqqnnqqqqqqqqqqqqnqqqqqnqqqqqnqqqqqqqqqqqqqk.....',
      '......kkkkkkkkkkkkkkkOOOOOOOOOOOOOOooooooooooooooooonooooonoooooooooooooooooooooooooooooook.....',
      '.....kqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqnooooonooooooooooooooooooooooooooooooOOOOOOOOOOOOOk.....',
      '.....kqqqqqqqqqqqqqqqqnqqqqqnqqqqqnqqqqqqooooooooooooooooooooooOOOOOOOOOOOKKKKooooooooooook.....',
      '.....kqqqqnqqqqqnqqqqqqqqqqqqqqqqqqqqqqqqooooooooOOOOOOOOOOOOOOoooooooooooKGKKooooooooooook.....',
      '.....koooooooooooooooooooooooooooooOOOOOOOOOOOOOOoooooooooKKKKooooooooooooKKKKooooooooooook.....',
      '.....koooooooooooooooOOOOOOOOOOOOOOoooooooooooooooooooooooKGKKooooooooooooKKKKooooooooooook.....',
      '.....koOOOOOOOOOOOOOOoooooooooooooooooooooKKKKooooooooooooKKKKoooooooooooooooOOOOOOOOOOOOOk.....',
      '.....kOoooooooooooooooooooooooooooooooooooKGKKooooooooooooKKKKoOOOOOOOOOOOOOOoooooooooooook.....',
      '.....kooooooooooooooooooooKKKKooooooooooooKKKKoooOOOOOOOOOOOOOOoooooooooooooooooooooooooook.....',
      '.....kooooooooooooooooooooKGKKoooooOOOOOOOKKKKOOOoooooooooooooooooooooooooooooooooooooooook.....',
      '.....koooooooooooooooOOOOOKKKKOOOOOoooooooooooooooooooooooooooooooooooooooooooooooooooooook.....',
      '.....koOOOOOOOOOOOOOOoooooKKKKoooooooooooooooooooooooooooooooooKKooooooooooooOOOOOOOOOOOOOk.....',
      '.....kOoooooooooooooooooooooooooooooooooooooooooooooooooooooooKKKKOOOOOOOOOOOoooooooooooook.....',
      '.....koooooooooooooooooooooooooooooooooooooooooooOOOOOOOOOOOOOKKKKKoooooooooooooooooooooook.....',
      '.....koooooooooooooooooooooooooooooOOOOOOOOOOOOOOooooooooooooKKKKKKKooooooooooooooooooooook.....',
      '.....koooooooooooooooOOOOOOOOOOOOOOooooooooooooooooooooooooooKKKKKKKooooooooooooooooooooook.....',
      '......kkkkkkkOOOOOOOOoooooooooooooooooooooooooooooooooooooooKKKKKKKKKooooooooOOOOOOOkkkkkk......',
      '.............kkkkkkkoooooooooooooooooooooooooooooooooooooooKKKKKKKKKKKOOOOOOOkkkkkkk............',
      '.........k......k...kkkkkkkooooooooooooooooooooooOOOOOOOOOOKKKKKKKKKKKKkkkkkk..k......k.........',
      '........kzk....kzk....kzk..kkkzkkkoOOzOOOOOOzOOOOoozoooooozKKKKKKzKKKKKKzk....kzk....kzk........',
      '.......kZk....kZk....kZk....kZk...kkZkkkkooZooooooZoooookZkkkkkkZkkkkkkZk....kZk....kZk.........',
      '.......kzk....kzk....kzk....kzk....kzk...kkzkkkkokzkkkkkkzk....kzk....kzk....kzk....kzk.........',
      '........k......k......k......k......k......k....k.k......k......k......k......k......k..........',
      '................................................................................................',
      '................................................................................................',
      '................................................................................................'
    ],
    swordfish: [
      '......................kNNNk...............................',
      '.....................kNNNNNkk.............................',
      '....k...............kNNNNNNNNk............................',
      '...kNk.............kNNNNNNNNNNkk..........................',
      '...kNNk...........kNNNNNNNNNNNNNk.........................',
      '...kNNNk.......kkkNNNNNNNNNNNNNNNkkkk.....................',
      '...kNNNk....kkkNNNNNNNNNNNNNNNNNNNNNNkkk..................',
      '...kNNNNk.kkNNNNNNNNNNNNNNNNNNNNNNNNNNwNkk................',
      '...kNNNNNkNNNNNNNNNNNNNNNNNNNNNNNNNNNNeNNNkkkkkkkkkkkkkkkk',
      '...kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNGGGGGGGGGGGGGGGG',
      '...kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNGGGGGGGGGGGGGGGG',
      '...kNNNNNkNNNNllllllllllllllllllllllllllNNkkkkkkkkkkkkkkkk',
      '...kNNNNk.kkNNllllllllllllllllllllllllllkk................',
      '...kNNNk....kkkNNNllllllllllllllllllNkkk..................',
      '...kNNNk.......kkkkkkkkkkBBBBBkkkkkkk.....................',
      '...kNNk................kBBBBkk............................',
      '...kNk.................kBkkk..............................',
      '....k...................k.................................'
    ],
    angler: [
      '..................................',
      '....................KKKK..KKK.....',
      '...................KkkkkKKyyyK....',
      '..................KkKKKkkyywyyK...',
      '.................KkkK..KKyyyyyK...',
      '.................KkK.....KyyyK....',
      '................KkkK......KKK.....',
      '.............KKKKkKKK.............',
      '..........KKKAAAkAAAAKKK..........',
      '.........KAAAAAAAAAAAAAAK.........',
      '........KAAAAAAAAAAAAAAAAK........',
      'K......KAAAAAAAAAAAAAAAAAAK.......',
      'AK....KAAAAAAAAAAAAAAAAwAAAK......',
      'AAK..KAAAAAAAAAAAAAAAAAyyAAAK.....',
      'AAAKKAAAAAAAAAAAAAAAAAAAAAAAAK....',
      'AAAAKAAAAAAAAAAAAAAAAAAAAAAAAK....',
      'AAAAAAAAaaaaaaaaaaaaaaaaaaAAAK....',
      'AAAAAAAaaaaaaaaaaaaaaaaaaaaAAK....',
      'AAAAKAAaaaaaaaaaaaaaaaaaaaaAAK....',
      'AAAKKAAaaaaaaaaaaaaaKwKwKwKwKwK...',
      'AAK..KAaaaaaaaaaaaaaKKKKKKKKKKK...',
      'AK....KAaaaaaaaaaaaaKKKKKKKKKKK...',
      'K......KAaaaaaaaaaaaKKKKKKKKKKK...',
      '........KAaaaaaaaaaaKKwKwKwKwKwK..',
      '.........KAAAaaaaaaaaAAAK.K.K.K...',
      '..........KKKAAAAAAAAKKK..........',
      '.............KKKKKKKK.............',
      '..................................'
    ],
    clown: [
      '.....kkkkkk.....',
      '...kkwsssswkk...',
      'kkksswsssswssk..',
      'swssswsssswsssk.',
      'swssswsssswsesk.',
      'swssswsssswsssk.',
      'swssswsssswsssk.',
      'kkksswsssswssk..',
      '...kkwsssswkk...',
      '.....kkkkkk.....'
    ],
    anemone: [
      '..........................',
      '..........................',
      '..........................',
      '..J.J..J...J..J...J..J.J..',
      '.JjJjJJjJ.JjJJjJ.JjJJjJjJ.',
      '.JjJjJJjJ.JjJ.JjJJjJjJjJ..',
      'JiJJiJ.JiJ.JiJJiJiJiJJiJ..',
      'JjJ.JjJ.JjJJjJJjJjJjJJjJ..',
      'JjJ.JjJ.JjJJjJjJjJJjJ.JjJ.',
      '.JiJ.JiJJiJiJiJJiJ.JiJ.JiJ',
      '..JjJJjJjJjJJjJJjJ.JjJ.JjJ',
      '..JjJJjJjJjJJjJ.JjJ.JjJJjJ',
      '..JJJJJJJJJJJJJJJJJJJJJiJ.',
      '.JjJJJJJJJJJJJJJJJJJJJJjJ.',
      '..JJJJJJJJJJJJJJJJJJJJJJ..',
      '...JJJJJJJJJJJJJJJJJJJJ...'
    ],
    angel: [
      '............kk........',
      '...........kByk.......',
      '..........kBBByk......',
      '.........kBBBByk......',
      '.........kBBBBByk.....',
      '........kBBBBBByyk....',
      'k......kBBBBBBBByk....',
      'yk....kBBBvBBBBByyk...',
      'yk...kBBBvvvvvBBByk...',
      'yyk.kBBBBvvvvvvwBkyk..',
      'yyykkBBBvvvvvvveBkyk..',
      'yyyyBBBBvvvvvvvvBBkyk.',
      'yyyyBBBBvvvvvvvvBBkk..',
      'yyykkBBBvvvvvvvvBkkyk.',
      'yyk.kBBBBvvvvvvBBkyk..',
      'yk...kBBBBvvvvBBkkyk..',
      'yk....kBBBBBBBBBkyk...',
      'k......kBBBBBBBByyk...',
      '........kBBBBBBkyk....',
      '.........kBBBBByyk....',
      '..........kBBBkyk.....',
      '..........kBBByk......',
      '...........kBkyk......',
      '............kyk.......'
    ],
    crabA: [
      '.........k.....k........',
      '........kek...kek.......',
      '........krk...krk.......',
      '.kkkk...krk...krk..kkkk.',
      'krrrrk..krkkkkkrk.krrrrk',
      'rrrrrrkkkrrrrrrrkkrrrrrr',
      'rrrrrrkrrrrrrrrrrkrrrrrr',
      'krrrrkrrrrrrrrrrrrkrrrrk',
      '.kkkkrrrrrrrrrrrrrrkkkk.',
      '....krrrrrrrrrrrrrrk....',
      '.....kRRRRRRRRRRRRk.....',
      '.....kRrRRRRRRRRRkRk....',
      '....kRkRkrrrrrrkkRkRk...',
      '...kRRRRkkkkkkk.kRRRRk..'
    ],
    crabB: [
      '.........k.....k........',
      '........kek...kek.......',
      '........krk...krk....kk.',
      '...kk...krk...krk..kkrrk',
      'kkkrrk..krkkkkkrk.krrrkk',
      'rrrrrrkkkrrrrrrrkkrrrrrr',
      'rrrrrrkrrrrrrrrrrkrrrrrr',
      'krrrrkrrrrrrrrrrrrkrrrrk',
      '.kkkkrrrrrrrrrrrrrrkkkk.',
      '....krrrrrrrrrrrrrrk....',
      '.....kRRRRRRRRRRRRk.....',
      '.....kRrRRRRRRRRRkRk....',
      '....kRkRkrrrrrrkkRkRk...',
      '...kRRRRkkkkkkk.kRRRRk..'
    ],
    angelScar: [
      '............kk........',
      '...........kByk.......',
      '..........kBBByk......',
      '.........kBBBByk......',
      '.........kBBBBByk.....',
      '........kBBBBBByyk....',
      'k......kBBBBBBBByk....',
      'yk....kBBBhBBBBByyk...',
      'yk...kBBBhvhvvBBByk...',
      'yyk.kBBBBvhvhvvwBkyk..',
      'yyykkBBBvvvvhvveBkyk..',
      'yyyyBBBBvvvvvhvvBBkyk.',
      'yyyyBBBBvvvvvvhvBBkk..',
      'yyykkBBBvvvvvvvvBkkyk.',
      'yyk.kBBBBvvvvvvBBkyk..',
      'yk...kBBBBvvvvBBkkyk..',
      'yk....kBBBBBBBBBkyk...',
      'k......kBBBBBBBByyk...',
      '........kBBBBBBkyk....',
      '.........kBBBBByyk....',
      '..........kBBBkyk.....',
      '..........kBBByk......',
      '...........kBkyk......',
      '............kyk.......'
    ],
    hammer: [
      '.....................kggk.......................',
      '....................kgggk.......................',
      'k...................kggggk......................',
      'gk.................kgggggk...............kkk....',
      'gk.............kkkkgggggggkkk...........kgegk...',
      'ggk.......kkkkkggggggggggggggkkkkk......kgggk...',
      'gggk...kkkggggggggggggggggggggggggkkkkkkkgggk...',
      'gggk..kgggggggggggggggggggggggggggggggggggggk...',
      'ggggkkggggggggggggggggggggggggggggggggggggggk...',
      'ggggggggggggggggggggggggggggggGGGgggggggggggk...',
      'ggggggggggggggggggggggggggggggggggggggggggggk...',
      'ggggkkgggghhhhhhhhhhhhhhhhhhhhhhhhhhggggggggk...',
      'gggk..kggghhhhhhhhhhhhhhhhhhhhhhhhhhggggggggk...',
      'gggk...kkkggghhhhhhhhhhhhhhhhhhhhgkkkgggggggk...',
      'ggk.......kkkkkgggggGGGGGggggkkkkk...kkkkgggk...',
      'gk.............kkkkGGGGGkkkkk...........kgggk...',
      'gk................kGGGkk................kgegk...',
      'k.................kGGk...................kkk....',
      '.................kGkk...........................',
      '..................k.............................'
    ],
    whaleshark: [
      '...........................................KNNK...........................................',
      '..........................................KNNNNK..........................................',
      '.........................................KNNNNNK..........................................',
      'K.......................................KNNNNNNNK.........................................',
      'NK..............................KKKKKKKKNNNNNNNNNKKKKKKK..................................',
      'NNK.....................KKKKKKKKNNNNNNNNNNNNNNNNNNNNNNNNKKKKKKKK..........................',
      'NNK................KKKKKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNKKKKK.....................',
      'NNNK...........KKKKNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwKKKK.................',
      'NNNNK.......KKKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNKKK..............',
      'NNNNK.....KKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNKK............',
      'NNNNNK..KKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNKK..........',
      'NNNNNNKKNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNK.........',
      'NNNNNNKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNeNNK........',
      'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNK.......',
      'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNK.......',
      'NNNNNNNNNNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNNwNNNK.......',
      'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNK.......',
      'NNNNNNKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNKKKKKKKK......',
      'NNNNNNKKNNNNNNllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllKKKKKKKK......',
      'NNNNNK..KKNNNNllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllK...........',
      'NNNNK.....KKNNNllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllK............',
      'NNNNK.......KKKNNNllllllllllllllllllllllllllllllllllllllllllllllllllllllllKKK.............',
      'NNNK...........KKKKNNNNlllllllllllllllllllllBBBBBBBBBllllllllllllllllKKKKK................',
      'NNK................KKKKKNNNNNNNNlllllllllllBBBBBBBBlllllllllNNNNKKKKK.....................',
      'NNK.....................KKKKKKKKNNNNNNNNNNNBBBBBBNNNNNNNKKKKKKKK..........................',
      'NK..............................KKKKKKKKKKBBBBBKKKKKKKKK..................................',
      'K........................................KBBBBK...........................................',
      '........................................KBBBKK............................................',
      '........................................KBKK..............................................',
      '.........................................K................................................'
    ],
    orca: [
      '..............................eKe.................................',
      '.............................eKKe.................................',
      '.............................eKKKe................................',
      '............................eKKKKKe...............................',
      '............................eKKKKKe...............................',
      '.......................eeeeeeKKKKKKeeeeee.........................',
      'e...............eeeeeeeKKKKKKKKKKKKKKKKKKeeeeeee..................',
      'Ke..........eeeeKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKeeee..............',
      'KKe.......eeKKKKKKKKKKhhhhhhhhKKKKKKKKKKKKKKKKKKwwwwee............',
      'KKe.....eeKKKKKKKKKKKKhhhhhhhhKKKKKKKKKKKKKKKKwwwwwwwwee..........',
      'KKKe..eeKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKwwwwwwwwKKee........',
      'KKKKeeKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKwwwwKKKKKKe.......',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKe......',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKe......',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKe......',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKe......',
      'KKKKeeKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKe.......',
      'KKKe..eeKKKKwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwee........',
      'KKe.....eeKKwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwe.........',
      'KKe.......eeKKwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwee..........',
      'Ke..........eeeeKKKwwwwwwwwwwwwwKKKKKKKwwwwwwwwwweeeee............',
      'e...............eeeeeeeKKKKKKKKKKKKKKKKKKeeeeeeee.................',
      '.......................eeeeeeeKKKKKeeeeee.........................',
      '............................eKKKeee...............................',
      '............................eKee..................................',
      '.............................e....................................'
    ],
    sperm: [
      '........................................................................................',
      '........................................................................................',
      '........................................................................................',
      '........................................................................................',
      '........................................................................................',
      'K.............................KKKKKKKKKKKKKKKKKKKK..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK...',
      'gK.....................KKKKKKKggggggggggggggggggggKKgggggggggggggggggggggggggggggggggK..',
      'ggK................KKKKggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggK............KKKgGgggggGgggggGgggggGgggggGgggggGgggggGgggggGgggggGgggggGggggggggggK..',
      'ggggK.........KKgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggggK......KKgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'ggggggK....KgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggggggK..KgggggggggggGgggggGgggggGgggggGgggggGgggggGgggggGgggwgGgggggGgggggGggggggggK..',
      'ggggggggKKggggggggggggggggggggggggggggggggggggggggggggggggggggeggggggggggggggggggggggK..',
      'gggggggggKgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggggggggKgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'ggggggggKKgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggggggK..KggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'ggggggK....KgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggK..',
      'gggggK......KKgghhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggggK..',
      'ggggK.........KKhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggggK..',
      'gggK............KKhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggggggK..',
      'ggK...............KKKKhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggggggggggK..',
      'gK....................KKKKKKKhhhhhhhhhhhhhhhGGGGGGGhhhhgggGGGGGGGGGGGGGGGGGGGGGGGggggK..',
      'K............................KKKKKKKKKKKKKKGGGGGGKKKggggggGGGGGGGGGGGGGGGGGGGGGGGggggK..',
      '.........................................KGGGGGKK...KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK...',
      '.........................................KGGGGK.........................................',
      '........................................KGGGKK..........................................',
      '........................................KGKK............................................',
      '.........................................K..............................................'
    ],
    turtle: [
      '......................kktk........',
      '..k..................ktttk........',
      '.ktk...............kktttk.........',
      '..ktk.......kkkkkkktttttk.........',
      '..kttk....kkZZZZZZZttttk..........',
      '...kttk.kkZZZZZZZZZZZtkk..........',
      '...ktttkZZZzzzzzzzzzzZZZk..kkkk...',
      '....ktkZZZzzzzzzzzzzzzZZZkkttttk..',
      '.....kkZZzzzzzzzZZzzzzzZZkttttttk.',
      '.....kZZzzzzZZzzZZzzZZzzZtttttettk',
      '.....kZZzzzzZZzzzzzzZZzzZttttttttk',
      '.....kZZzzzzzzzzzzzzzzzzZZttttttk.',
      '.....kZZzzzzzzzzzzzzzzzzZZkttttk..',
      '.....kkZZzzzzzZZzzZZzzzZZk.kkkk...',
      '....ktkZZZzzzzZZzzZZzzZZZk........',
      '...ktttkZZZzzzzzzzzzzZZZk.........',
      '...kttk.kkZZZZZZZZZZZtkk..........',
      '..kttk....kkZZZZZZZttttk..........',
      '..ktk.......kkkkkkktttttk.........',
      '.ktk...............kkttttk........',
      '..k..................kkktk........',
      '........................k.........'
    ],
    octopus: [
      '............kkkkkk............',
      '..........kkJJJJJJkk..........',
      '........kkJJJJJJJJJJkk........',
      '.......kJJJJJJJJJJJJJJk.......',
      '.......kJJiiiiJJJJJJJJk.......',
      '......kJJiiiiiiJJJJJJJJk......',
      '.....kJJJiiiiiiJJJJJJJJJk.....',
      '.....kJJJJiiiiJJJJJJJJJJk.....',
      '.....kJJJJJJJJJJJJJJJJJJk.....',
      '.....kJJJJJwJJJJJJwJJJJJk.....',
      '.....kJJJJJeJJJJJJeJJJJJk.....',
      '.....kJJJJJJJJJJJJJJJJJJk.....',
      '......kJJJJJJJJJJJJJJJJk......',
      '.......kJJJJJJJJJJJJJJk.......',
      '.......kJJJJJJJJJJJJJJk.......',
      '.......kJJJJJJJJJJJJJJk.......',
      '.......kJjkJjJjJJjkkkJjk......',
      '.......kJjJjJjkkJjk..kJjk.....',
      '......kJJJJkJJk.kJJk..kJJk....',
      '.....kJjJjkkJjk..kJjk..kJjk...',
      '....kJjkJjk.kJjk..kJjk.kJjk...',
      '...kJJkkJJk..kJJk..kJJkkJJk...',
      '...kJjk.kJjk..kJjk.kJjkJjk....',
      '...kJjk..kJjk..kJjkkJjJjk.....',
      '....kJJk..kJJk.kJJkJJJJk......',
      '.....kJjk..kJjkkJjJjkJjk......',
      '......kJjk.kJjkJjJjkJjk.......',
      '.......kJJkkJJJJkJJkJJk.......',
      '.......kJjkJjJjkJjkkJjk.......',
      '........kk.kkkk.kk..kk........'
    ],
    seahorse: [
      '..............',
      '......kkkk....',
      '.....kyyyyk...',
      '....kyyyeyykkk',
      '....kyyyyyyyyy',
      '.....kyyyyyyyy',
      '......kyyyyykk',
      '......kyyyyYk.',
      '......kyyyyYk.',
      '.....kyyyyyk..',
      '....kyyyyYk...',
      '....kyyyyYk...',
      '....kyyyyyk...',
      '....kyyyyYk...',
      '....kyyyyYk...',
      '....kyyyyyk...',
      '....kyyyyYk...',
      '.....kyyyyYk..',
      '....kkYyyyyk..',
      '...kYkkYyyyYk.',
      '....k..kkYkk..',
      '...kYkkYkk....',
      '....kkYk......',
      '......k.......',
      '..............',
      '..............'
    ],
    manta: [
      '....................................................',
      '....................................................',
      '.........................kk.........................',
      '.......................kkNNkk.......................',
      '....................kkkNNNNNNkk.....................',
      '..................kkNNNNNNNNNNNkk...................',
      '................kkNNNNeNNNNNNNeNNkkk................',
      '..............kkNNNNNNNNNNNNNNNNNNNNkk..............',
      '............kkNNNNNNNNNNNNNNNNNNNNNNNNkk............',
      '.........kkkNNNNNNNNNNNNNNNNNNNNNNNNNNNNkk..........',
      '.......kkNNNNNNNNNNNNNNNBBBBNNNNNNNNNNNNNNkk........',
      '.....kkNNNNNNNNNNNNNNNBBBBBBBBNNNNNNNNNNNNNNkk......',
      '...kkNNNNNNNNNNNNNNNNNBBBBBBBBNNNNNNNNNNNNNNNNkk....',
      '.kkNNNNNNNNNNNNNNNNNNBBBBBBBBBBNNNNNNNNNNNNNNNNNkk..',
      'kNNNNNNNNNNNNNNNNNNNNBBBBBBBBBBNNNNNNNNNNNNNNNNNNNk.',
      'kNNNNNNNNNNNNNNNNNNNNBBBBBBBBBBNNNNNNNNNNNNNNNNNNNk.',
      '.kkkkNNNNNNNNNNNNNNNNBBBBBBBBBBNNNNNNNNNNNNNNNkkkk..',
      '.....kkkkNNNNNNNNNNNNNBBBBBBBBNNNNNNNNNNNNkkkk......',
      '.........kkkkNNNNNNNNNBBBBBBBBNNNNNNNNNkkk..........',
      '.............kkkkNNNNNNNBBBBNNNNNNNkkkk.............',
      '.................kkkNNNNNNNNNNNkkkk.................',
      '....................kkkkNNNNkkk.....................',
      '........................kNNk........................',
      '........................kNNk........................',
      '........................kNNk........................',
      '........................kNNk........................'
    ],
    eel: [
      '........................................',
      '............kkkk..............kkkk......',
      '.........kkkzzzzkk.........kkkzzzzkkk...',
      'kkk....kkzzzzzzzzzkkk....kkzzzzzzzzzzkk.',
      'zzzkkkkzzzzzzzZzzzzzzkkkkzzzzzZzzzzyezzk',
      'zzzzzzzzzzZzzzzzzzzzzzzzzzzzzzzzzzzzzzzk',
      'zzZzzzzzzzzzzzzzzzZzzzzzzzZzzzzzzzzzzzzk',
      'zzzzzzZzzzzzkkkkzzzzzzZzzzzzzzzzzzzZZwZZ',
      'zzzzzzzzzkkk....kkzzzzzzzzzkkkkzzzzZZZZZ',
      'kkkzzzzkk.........kkkzzzzkk....kkkkkkkkk',
      '...kkkk..............kkkk...............',
      '........................................'
    ],
    volleyball: [
      '........kkkkkk........',
      '......kkPPPWPPkk......',
      '....kkPPPPPWPPPPkk....',
      '...kPPPPPPPWPPPPPPk...',
      '..kPPPPPPPWWPPPPPPPk..',
      '..kPPPPPPPWPPPPPPPPkk.',
      '.kPPPPPPPPWPPPPPWWWWWk',
      '.kPPPPPWWWWWWWWWPPPPk.',
      'kPWWWWKKPPWPPPKKPPPPPk',
      'kPPPPPKKPPWPPPKKPPPPPk',
      'kPPPPPPPPPWPPPPPPPPPPk',
      'kPPPPPPPPWWPPPPPPPPPPk',
      'kPPPPPPPPWPPPPPPPPPPPk',
      'kPPPPPPPPWPPPPPPPPPPPk',
      '.kPPPPPKKWPPPPKKPPPPk.',
      '.kPWWWWWKKKWKKKPPPPPk.',
      '..kPPPPPPWKKKWWWWWWWk.',
      '..kPPPPPPWPPPPPPPPPk..',
      '...kPPPPWWPPPPPPPPk...',
      '....kkPPWPPPPPPPkk....',
      '......kkWPPPPPkk......',
      '.......kWkkkkk........'
    ],
    bottle: [
      '....ZOOOZ...',
      '....ZOOOZ...',
      '...ZzzzzzZ..',
      '...ZzzzzzZ..',
      '...ZzzzzzZ..',
      '...ZzzzzzZ..',
      '...ZzzzzzZ..',
      '...ZzzzzZ...',
      '..ZzzzzzzZ..',
      '..ZzzzzzzZ..',
      '.ZzziizzzzZ.',
      '.ZziiiizzzZ.',
      'ZzziqqqqqzzZ',
      'ZzziOOOOOzzZ',
      'ZzziqqqqqzzZ',
      'ZzziqqqqqzzZ',
      'ZzziOOOOOzzZ',
      'ZzzzqqqqqzzZ',
      'ZzzzqqqqqzzZ',
      'ZzzzqqqqqzzZ',
      '.ZzzzzzzzzZ.',
      '.ZzzzzzzzzZ.',
      '..ZzzzzzzZ..',
      '..ZzzzzzzZ..',
      '...ZzzzzZ...',
      '....ZZZZ....'
    ],
    necklace: [
      '........................',
      '..k...................k.',
      '.kuk.................kuk',
      '.kuk.................kuk',
      '..kk.................kk.',
      '..kuk...............kuk.',
      '..kuk...............kuk.',
      '...kk......kk.......kk..',
      '...kuk...kkuukk....kuk..',
      '....kukkkuvvvvukkkkuk...',
      '.....kkuuvvvvvvuuukk....',
      '.......kvvwGvvvvkk......',
      '......kuvvGGvvvvuk......',
      '......kuvvvvvvvvuk......',
      '.......kvvvvvvvvk.......',
      '.......kuvvvvvvuk.......',
      '........kuvvvvuk........',
      '.........kkuukk.........'
    ],
    barrels: [
      '..kYYYYYk.....kYYYYYk....kYYYYYk..',
      '.kkYYYYYkk...kkYYYYYkk..kkYYYYYkk.',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kYYYYYYYYYk.kYYYYYYYYYkkYYYYYYYYYk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kYYYYYYYYYk.kYYYYYYYYYkkYYYYYYYYYk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      'kyyyyyyyyyk.kyyyyyyyyykkyyyyyyyyyk',
      '.kkkkkkkkk...kkkkkkkkk..kkkkkkkkk.'
    ],
    compassA: [
      '......kkkkkk......',
      '....kkuuuuuukk....',
      '...kuuuuuuuuuuk...',
      '..kuuuPPPGPPuuuk..',
      '.kuuuPPPPPPPPuuuk.',
      '.kuuPPPPPPPPPPuuk.',
      'kuuPPrPPPPPPPPPuuk',
      'kuuPPPrrPPPPPPPuuk',
      'kuuPPPPrrPPPPPPuuk',
      'kuuGPPPPPGPPPPPGuk',
      'kuuPPPPPPPGPPPPuuk',
      'kuuPPPPPPPPGPPPuuk',
      '.kuuPPPPPPPPGPuuk.',
      '.kuuuPPPPPPPPuuuk.',
      '..kuuuPPPPPPuuuk..',
      '...kuuuuuGuuuuk...',
      '....kkuuuuuukk....',
      '......kkkkkk......'
    ],
    compassB: [
      '......kkkkkk......',
      '....kkuuuuuukk....',
      '...kuuuuuuuuuuk...',
      '..kuuuPPPGPPuuuk..',
      '.kuuuPPPPPPPPuuuk.',
      '.kuuPPPPPPPPPruuk.',
      'kuuPPPPPPPPPrPPuuk',
      'kuuPPPPPPPPrPPPuuk',
      'kuuPPPPPPPrPPPPuuk',
      'kuuGPPPPPGPPPPPGuk',
      'kuuPPPPPGPPPPPPuuk',
      'kuuPPPPGPPPPPPPuuk',
      '.kuuPPGPPPPPPPuuk.',
      '.kuuuPPPPPPPPuuuk.',
      '..kuuuPPPPPPuuuk..',
      '...kuuuuuGuuuuk...',
      '....kkuuuuuukk....',
      '......kkkkkk......'
    ],
    helmet: [
      '.......kkuYYYYukk.......',
      '.....kkuuuYYYYuuukk.....',
      '....kuuuuuuYYuuuuuuk....',
      '...kuuuuuuuuuuuuuuuuk...',
      '...kuuuyyyyuuuuuuuuuk...',
      '..kuuuyyyyyyuuuuuuuuuk..',
      '..kuuuyyyyKKKKuuuuuuuk..',
      '.kuuuuyyKKbbbbKKuuuuuuk.',
      '.kYYuuyyKbbbbbbKuuuuYYk.',
      'kYYYYuuKbbwbbbbbKuuYYYYk',
      'kYYYYuuKbbbbbbbbKuuYYYYk',
      '.kYYuuuKbbbbbbbbKuuuYYk.',
      '.kuuuuuKbbbbbbbbKuuuuuk.',
      '..kuuuuuKbbbbbbKuuuuuk..',
      '..kuuuuuKKbbbbKKuuuuuk..',
      '...kuuuuuuKKKKuuuuuuk...',
      '...kuuuuuuuuuuuuuuuuk...',
      '....kuuuuuuuuuuuuuuk....',
      '...kkkkuuuuuuuuuukkkkk..',
      '..kuuuuuuuuuuuuuuuuuuuk.',
      '..kYYYYYYYYYYYYYYYYYYYk.',
      '..kuuuuuuuuuuuuuuuuuuuk.',
      '..kuuuuuuuuuuuuuuuuuuuk.',
      '..kuuuuuuuuuuuuuuuuuuuk.'
    ],
    anchor: [
      '.........kGGGGk.........',
      '........kGGGGGGk........',
      '........kGGkkGGk........',
      '........kGGkkGGk........',
      '........kGGGGGGk........',
      '.........kGGGGk.........',
      '..........kGGGk.........',
      '..........kGGGk.........',
      '......kkkkkGGGkkkkk.....',
      '.....kGGGGGGGGGGGGGk....',
      '.....kGGGGGGGGGGGGGk....',
      '......kkkkkGGGkkkkk.....',
      '..........kGGGk.........',
      '..........kGGGk.........',
      '...k......kGGGk.....k...',
      '..kGk.....kGGGk....kGk..',
      '.kGGk.....kGGGk....kGGk.',
      'kGGGk.....kGGGk....kGGGk',
      'GGGGk.....kGGGk....kGGGG',
      'kGGGk.....kGGGk....kGGGk',
      '.kGGk.....kGGGk....kGkGk',
      '.kGk......kGGGk.....kkGk',
      '.kGGk.....kGGGk.....kGGk',
      '..kGGkk...kGGGk...kkGGk.',
      '...kGkGkk.kGGGk.kkGkGk..',
      '....kkGkGkkGGGkkGkGkk...',
      '......kkGkGGGGGkGkk.....',
      '........kkGkGkGkk.......',
      '..........k.k.k.........',
      '........................'
    ]
  };
  var SEA_PAL = { k: '#141820', K: '#0b0d12', d: '#c0b19a', m: '#816d52', c: '#422907', D: '#553f1f', b: '#6dc7de', w: '#ffffff', W: '#d9e2ea', x: '#1d2733', X: '#33465c', v: '#19a7c9', T: '#f2a516', U: '#b77408', F: '#ffd23f', Q: '#c99a1c', p: '#e88aa8', r: '#d8263a', R: '#9c1626', o: '#c8925a', O: '#9a6a3a', q: '#e2b27a', n: '#6e4421', g: '#8a96a8', G: '#5d6878', h: '#dfe6ee', e: '#141820', j: '#e7a6f2', J: '#b468d1', i: '#f7d6ff', B: '#3b6fb6', N: '#28508a', l: '#a9c8ee', s: '#f07a2e', S: '#c2531b', y: '#f6c94a', Y: '#d49a1c', t: '#e9ddb0', z: '#5b8f3a', Z: '#3e6b27', a: '#7c6a5a', A: '#57493c', P: '#f7f3ee', u: '#d6a62e', E: '#8f2a1f' };
  var FISH_COATS = [{ s: '#f07a2e', S: '#c2531b' }, { s: '#4fd1e8', S: '#1f8fb0' }, { s: '#f6c94a', S: '#c99a1c' }, { s: '#ef6aa8', S: '#b83b78' }];
  var seaCache = {};
  function seaUrl(name, coat) {
    var key = name + (coat || '');
    if (!seaCache[key]) {
      var pal = SEA_PAL;
      if (coat !== undefined) { pal = {}; for (var k in SEA_PAL) pal[k] = SEA_PAL[k]; for (var k2 in FISH_COATS[coat]) pal[k2] = FISH_COATS[coat][k2]; }
      seaCache[key] = pixelUrl(SEA_ART[name], pal);
    }
    return seaCache[key];
  }
  function seaSize(name, P) { return [SEA_ART[name][0].length * P, SEA_ART[name].length * P]; }
  // a sea thing: the outer box only moves; the picture inside can flip or turn
  function seaThing(name, P, cls, fixed) {
    var o = document.createElement('div');
    o.className = 'sea-thing ' + (cls || '') + (fixed ? ' is-fixed' : '');
    o.setAttribute('aria-hidden', 'true');
    var pic = document.createElement('div');
    pic.className = 'sea-pic';
    o.appendChild(pic);
    o.pic = pic;
    setSeaArt(o, name, P);
    return o;
  }
  function setSeaArt(o, name, P, coat) {
    var sz = seaSize(name, P);
    o.w = sz[0]; o.h = sz[1]; o.art = name;
    o.style.width = sz[0] + 'px'; o.style.height = sz[1] + 'px';
    o.pic.style.backgroundImage = 'url(' + seaUrl(name, coat) + ')';
  }
  function placeThing(o, x, y) { o.style.transform = 'translate(' + Math.round(x - o.w / 2) + 'px,' + Math.round(y - o.h / 2) + 'px)'; }
  var SEA_KINDS = { shark: 'shark', hammer: 'hammerhead', whaleshark: 'whale shark', sword: 'swordfish', dolphin: 'dolphins',
    whale: 'blue whale', orca: 'orca', sperm: 'sperm whale', turtle: 'sea turtle', manta: 'manta ray', jelly: 'jellyfish',
    puffer: 'pufferfish', angel: 'angelfish', clown: 'clownfish', angler: 'anglerfish', octopus: 'octopus', seahorse: 'seahorse',
    eel: 'moray eel', star: 'starfish', crab: 'crab', school: 'a school of fish', clam: 'clams', wreck: 'a shipwreck',
    volleyball: 'a lost volleyball', bottle: 'a message in a bottle', necklace: 'a blue gem necklace', barrels: 'yellow barrels',
    compass: 'a compass', helmet: 'a diving helmet', anchor: 'an anchor' };
  var diving = false;
  function scuba() {
    if (diving || !claimMookie('scuba')) return;
    if (boxEl && boxState !== 'filling') hideBox();                 // the cardboard box gets out of the way
    diving = true;
    var vw = window.innerWidth, vh = window.innerHeight;
    var P = artPx(), DP = P >= 6 ? 4 : 2;                             // the diver's a bit smaller, to fit in the boat
    var html = document.documentElement;
    var oldBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    var maxScroll = Math.max(0, html.scrollHeight - vh);
    var pageH = maxScroll + vh;
    html.classList.add('sea-ride');
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}
    var made = [];
    var add = function (n) { document.body.appendChild(n); made.push(n); return n; };
    var surfY = Math.round(vh * 0.42);
    var floorH = Math.round(Math.min(vh * 0.2, 160));
    var floorTop = pageH - floorH;

    // the water: a wavy surface line in the page, and a murk layer over the screen below it
    var surf = add(document.createElement('div'));
    surf.className = 'sea-surface';
    surf.style.top = (surfY - 6) + 'px';
    var murk = add(document.createElement('div'));
    murk.className = 'sea-murk';
    var floor = add(document.createElement('div'));
    floor.className = 'sea-floor';
    floor.style.top = floorTop + 'px';
    floor.style.height = floorH + 'px';

    // everything that lives down there (random every dive)
    var things = [], spotted = {}, pearls = 0;
    var span = floorTop - surfY - vh * 0.9;
    var at = function (a, b) { return surfY + vh * 0.6 + span * (a + Math.random() * (b - a)); };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var depthOf = function (y) { return Math.max(0, Math.min(1, (y - surfY) / (floorTop - surfY))); };
    var spawn = function (kind, name, x, y, extra) {
      var o = seaThing(name, P, 'sea-' + kind);
      var d = depthOf(y);
      if ((kind === 'jelly' && d > 0.5) || kind === 'angler') o.classList.add(kind === 'angler' ? 'is-lure' : 'is-glow');   // deep jellies glow, anglers' lures shine, over the murk
      else o.pic.style.filter = 'brightness(' + (1 - d * (/^(ledge|star|clam|crab|anemone|necklace|compass|helmet|anchor|weed|wreck|eel)$/.test(kind) ? 0.12 : 0.3)).toFixed(2) + ')';
      add(o);
      var t = { kind: kind, o: o, x: x, y: y, x0: x, y0: y, t0: Math.random() * 10, state: 'idle', dir: 1 };
      for (var k in extra || {}) t[k] = extra[k];
      placeThing(o, x, y);
      things.push(t);
      return t;
    };
    var count = function (p, a, b) { return Math.random() < p ? a + Math.floor(Math.random() * (b - a + 1)) : 0; };
    var i, n;
    var screens = Math.max(6, span / vh * 1.5);                       // how many screens' worth of sea life: longer dives get more (x1.5 keeps it as packed as it was on the old, twice-as-long page)
    var per = function (every) { return Math.max(1, Math.round(screens / every * rnd(0.8, 1.25))); };
    for (i = per(5); i > 0; i--) {                                    // schools of little fish
      var sx = rnd(vw * 0.2, vw * 0.8), syy = at(0, 0.8), coat = Math.floor(Math.random() * FISH_COATS.length);
      var dirS = Math.random() < 0.5 ? -1 : 1, fishes = [];
      for (n = 0; n < 10 + Math.floor(Math.random() * 8); n++) {
        var f = seaThing('fish', P, 'sea-fish');
        setSeaArt(f, 'fish', P, coat);
        if (dirS < 0) f.pic.classList.add('is-left');
        f.pic.style.filter = 'brightness(' + (1 - depthOf(syy) * 0.35).toFixed(2) + ')';
        add(f);
        fishes.push({ o: f, ox: rnd(-1, 1) * P * 22, oy: rnd(-1, 1) * P * 12, ph: Math.random() * 6, vx: 0, vy: 0 });
      }
      things.push({ kind: 'school', x: sx, y: syy, dir: dirS, fishes: fishes, state: 'idle', t0: 0 });
    }
    if (Math.random() < 0.75) for (i = per(14); i > 0; i--) spawn('shark', 'shark', -999, at(0.15, 0.8), { state: 'wait' });
    if (Math.random() < 0.65) for (i = per(16); i > 0; i--) spawn('sword', 'swordfish', -999, at(0.1, 0.7), { state: 'wait' });
    if (Math.random() < 0.7) {                                        // a pod of dolphins, up in the shallows
      var dy0 = at(0, 0.3), podDir = Math.random() < 0.5 ? -1 : 1;
      for (n = 0; n < 2 + Math.floor(Math.random() * 2); n++) spawn('dolphin', 'dolphin', -999, dy0 + rnd(-1, 1) * P * 14, { state: 'wait', dir: podDir, lag: n * 0.35 });
    }
    if (Math.random() < 0.55) spawn('whale', 'whale', -999, at(0.55, 0.85), { state: 'wait' });
    if (Math.random() < 0.5) spawn('orca', 'orca', -999, at(0.2, 0.6), { state: 'wait' });
    if (Math.random() < 0.45) spawn('sperm', 'sperm', -999, at(0.65, 0.95), { state: 'wait' });
    if (Math.random() < 0.5) spawn('hammer', 'hammer', -999, at(0.25, 0.75), { state: 'wait' });
    if (Math.random() < 0.4) spawn('whaleshark', 'whaleshark', -999, at(0.35, 0.8), { state: 'wait' });
    if (Math.random() < 0.65) for (i = per(18); i > 0; i--) spawn('turtle', 'turtle', -999, at(0, 0.55), { state: 'wait' });
    if (Math.random() < 0.55) spawn('manta', 'manta', -999, at(0.2, 0.7), { state: 'wait' });
    if (Math.random() < 0.6) for (i = per(20); i > 0; i--) spawn('octopus', 'octopus', rnd(vw * 0.15, vw * 0.85), at(0.2, 0.9));
    if (Math.random() < 0.6) for (i = per(20); i > 0; i--) spawn('seahorse', 'seahorse', rnd(vw * 0.1, vw * 0.9), at(0, 0.7));
    // things lost at sea
    if (Math.random() < 0.5) spawn('volleyball', 'volleyball', rnd(vw * 0.2, vw * 0.8), at(0, 0.35));
    if (Math.random() < 0.5) spawn('bottle', 'bottle', rnd(vw * 0.2, vw * 0.8), at(0.1, 0.7));
    if (Math.random() < 0.45) spawn('barrels', 'barrels', rnd(vw * 0.25, vw * 0.75), at(0, 0.25));
    if (Math.random() < 0.85) for (i = per(3.5); i > 0; i--) spawn('jelly', 'jellyA', rnd(vw * 0.1, vw * 0.9), at(0, 1));
    if (Math.random() < 0.85) for (i = per(7); i > 0; i--) spawn('puffer', 'puffer', rnd(vw * 0.15, vw * 0.85), at(0, 0.85));
    var scarLeft = Math.random() < 0.6;                               // at most one angelfish has a scar
    if (Math.random() < 0.85) for (i = per(7); i > 0; i--) { spawn('angel', scarLeft ? 'angelScar' : 'angel', rnd(vw * 0.15, vw * 0.85), at(0, 0.6), { dir: Math.random() < 0.5 ? -1 : 1 }); scarLeft = false; }
    if (Math.random() < 0.8) for (i = per(14); i > 0; i--) spawn('angler', 'angler', rnd(vw * 0.15, vw * 0.85), at(0.65, 1));
    // rocky ledges at the sides, dressed with starfish, clams, crabs, or an anemone with clownfish
    var ledges = Math.max(4, Math.round(screens / 3.5));
    for (i = 0; i < ledges; i++) {
      var left = Math.random() < 0.5, ly = at(i / ledges, (i + 0.8) / ledges);
      var lsz = seaSize('ledge', P), lx = left ? lsz[0] / 2 - P * 4 : vw - lsz[0] / 2 + P * 4;
      var lTop = ly - lsz[1] * 0.3, inward = left ? 1 : -1;
      spawn('ledge', 'ledge', lx, ly);
      var dress = Math.random();
      if (dress < 0.18) {                                             // a moray eel living in the rocks
        spawn('eel', 'eel', lx + inward * lsz[0] * 0.2, ly - P * 2, { inward: inward });
      } else if (dress < 0.25) {
        spawn('necklace', 'necklace', lx + inward * lsz[0] * 0.15, lTop - seaSize('necklace', P)[1] * 0.4);
      } else if (dress < 0.32) {
        spawn('compass', 'compassA', lx + inward * lsz[0] * 0.15, lTop - seaSize('compassA', P)[1] * 0.4);
      } else if (dress < 0.55) {
        var an = spawn('anemone', 'anemone', lx + inward * lsz[0] * 0.1, lTop - seaSize('anemone', P)[1] * 0.4);
        for (n = 0; n < 2; n++) spawn('clown', 'clown', an.x, an.y - P * 6, { cx: an.x, cy: an.y - P * 8, ph: n * Math.PI });
      } else {
        if (Math.random() < 0.55) spawn('star', 'starfish', lx + inward * lsz[0] * 0.25, lTop - seaSize('starfish', P)[1] * 0.35);
        if (Math.random() < 0.55) spawn('clam', 'clam', lx - inward * lsz[0] * 0.08, lTop - seaSize('clam', P)[1] * 0.35);
        if (Math.random() < 0.45) spawn('crab', 'crabA', lx + inward * lsz[0] * 0.05, lTop - seaSize('crabA', P)[1] * 0.4, { range: lsz[0] * 0.25 });
      }
    }
    // the sea floor: seaweed, a clam or two, a starfish, and the treasure chest
    var chestX = rnd(vw * 0.35, vw * 0.65);
    for (i = 0; i < Math.max(4, Math.round(vw / 140)); i++) {
      var wx = rnd(vw * 0.03, vw * 0.97);
      if (Math.abs(wx - chestX) < P * 22) continue;
      spawn('weed', 'weedA', wx, floorTop + P * 4 - seaSize('weedA', P)[1] / 2 + rnd(0, P * 6));
    }
    for (i = count(0.8, 1, 2); i > 0; i--) spawn('clam', 'clam', rnd(vw * 0.1, vw * 0.9), floorTop + P * 6);
    for (i = count(0.6, 1, 2); i > 0; i--) spawn('star', 'starfish', rnd(vw * 0.08, vw * 0.92), floorTop + P * 8);
    var wsz = seaSize('wreck', P), wreckX = chestX + (chestX < vw / 2 ? 1 : -1) * Math.min(vw * 0.3, wsz[0] * 0.55);
    spawn('wreck', 'wreck', wreckX, floorTop + P * 10 - wsz[1] / 2);
    for (i = count(0.85, 1, 2); i > 0; i--) spawn('crab', 'crabA', rnd(vw * 0.1, vw * 0.9), floorTop + P * 6, { range: P * 30 });
    if (Math.random() < 0.5) spawn('helmet', 'helmet', rnd(vw * 0.08, vw * 0.92), floorTop + P * 4 - seaSize('helmet', P)[1] * 0.3);
    if (Math.random() < 0.5) spawn('anchor', 'anchor', rnd(vw * 0.08, vw * 0.92), floorTop + P * 4 - seaSize('anchor', P)[1] * 0.35);
    if (Math.random() < 0.3) spawn('compass', 'compassA', rnd(vw * 0.08, vw * 0.92), floorTop + P * 6);
    var chest = spawn('chest', 'chest', chestX, floorTop + P * 6 - seaSize('chest', P)[1] / 2 + P * 4);

    // the boat, and Mookie aboard
    var boat = seaThing('boat', P, 'sea-boat');
    add(boat);
    var boatX = -boat.w, boatTo = vw * 0.5;
    var boatY = surfY - boat.h * 0.38;
    var diver = seaThing('diveA', DP, 'sea-diver', true);
    add(diver);
    var mx = 0, my = 0, rot = 0, tilt = 0, vxM = 0;                  // his centre on screen, his turn
    var py = 0;                                                       // ...and his depth in the page
    var target = pointerNowX, targetY = null;
    var sy = 0, phase = 'boat', t0 = performance.now(), last = t0, phaseAt = t0;
    var kickAt = 0, kick = 0, bubbleAt = 0, depthHud = null, hint = null, card = null;
    var base = Math.max(220, Math.min(1200, maxScroll / 24));         // the whole site in about 25-30 seconds
    var onMove = function (e) { target = e.clientX; targetY = e.clientY; };
    var onTouch = function (e) { if (e.touches.length) { target = e.touches[0].clientX; targetY = e.touches[0].clientY; } };
    var onEnd = function () { targetY = null; };
    var onKey = function (e) { if ((e.key === 'Escape' || e.key === 'Esc') && phase !== 'up' && phase !== 'gone') { phase = 'up'; phaseAt = performance.now(); } };
    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('touchmove', onTouch, { passive: true });
    document.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('keydown', onKey, true);
    sampleEl('applause');

    var bubble = function (x, y, big) {
      var b = document.createElement('div');
      b.className = 'sea-bubble';
      b.setAttribute('aria-hidden', 'true');
      var s = Math.round((big ? 2.5 : 1.4 + Math.random()) * P);
      b.style.width = b.style.height = s + 'px';
      b.style.left = Math.round(x - s / 2) + 'px';
      b.style.top = Math.round(y - s / 2) + 'px';
      b.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 30) + 'px');
      b.style.setProperty('--rise', Math.round(-(80 + Math.random() * 120)) + 'px');
      document.body.appendChild(b);
      setTimeout(function () { b.remove(); }, 1500);
    };
    var finish = function () {
      made.forEach(function (n) { n.remove(); });
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('touchstart', onTouch);
      document.removeEventListener('touchmove', onTouch);
      document.removeEventListener('touchend', onEnd);
      window.removeEventListener('keydown', onKey, true);
      html.classList.remove('sea-ride');
      html.style.scrollBehavior = oldBehavior;
      diving = false;
      releaseMookie('scuba');
    };
    var openChest = function () {
      setSeaArt(chest.o, 'chestOpen', P);
      var cx = chest.x, cy = chest.y - sy;
      for (var c = 0; c < 22; c++) {                                  // gold everywhere
        var coin = document.createElement('div');
        coin.className = 'sea-coin';
        coin.setAttribute('aria-hidden', 'true');
        coin.style.width = coin.style.height = (P * 2) + 'px';
        coin.style.left = Math.round(cx) + 'px';
        coin.style.top = Math.round(cy - chest.o.h * 0.2) + 'px';
        coin.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 260) + 'px');
        coin.style.setProperty('--dy', Math.round(-(90 + Math.random() * 180)) + 'px');
        coin.style.animationDelay = Math.round(c * 25) + 'ms';
        add(coin);
      }
      playSample('chirp', 0.8);
      playSample('applause', 0.25);
      popWord('TREASURE!', cx, cy - chest.o.h - 20);
      foundEgg('scuba');
      // what he saw on the way down
      var seen = Object.keys(SEA_KINDS).filter(function (k) { return spotted[k]; });
      card = add(document.createElement('div'));
      card.className = 'ski-result sea-result';
      card.setAttribute('role', 'status');
      card.innerHTML = '<div class="ski-result-score">DEEP DIVE: spotted ' + seen.length + ' of ' + Object.keys(SEA_KINDS).length + '</div>' +
        '<div class="sea-result-list">' + (seen.length ? seen.map(function (k) { return SEA_KINDS[k]; }).join(' · ') : 'just a lot of water') + '</div>' +
        '<div class="ski-result-medal">' + (pearls ? pearls + (pearls > 1 ? ' pearls' : ' pearl') + ' found' : 'no pearls this time') + ' · treasure found!</div>';
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var pt = (now - phaseAt) / 1000;
      if (phase === 'boat') {
        // the boat putters in and bobs; Mookie stands on the side, then tips backward into the water
        boatX += (boatTo - boatX) * Math.min(1, dt * 2.2);
        var bob = Math.sin(now / 380) * P * 1.2;
        placeThing(boat, boatX, boatY + bob);
        mx = boatX - boat.w * 0.36; my = boatY + bob - boat.h * 0.02 - diver.h / 2;
        rot = 0;
        if (pt > 1.4 && !boat.said) {                                  // his motto, in a speech bubble
          boat.said = true;
          var q = add(document.createElement('div'));
          q.className = 'beast-quip';
          q.textContent = 'If I can\u2019t scuba, then what\u2019s this all been about?';
          q.style.left = Math.round(Math.max(vw * 0.3, Math.min(vw * 0.7, mx + diver.w))) + 'px';
          q.style.top = Math.round(Math.max(8, my - diver.h * 1.25)) + 'px';
          setTimeout(function () { q.remove(); }, 3300);
        }
        if (pt > 5) { phase = 'roll'; phaseAt = now; diver.rx = mx; diver.ry = my; }
      } else if (phase === 'roll') {
        var u = Math.min(1, pt / 0.75);
        placeThing(boat, boatX, boatY + Math.sin(now / 380) * P * 1.2);
        rot = -200 * u;                                               // backward, backside first
        mx = diver.rx - u * boat.w * 0.22;
        my = diver.ry - Math.sin(u * Math.PI) * diver.h * 0.35 + u * u * (surfY + diver.h * 0.3 - diver.ry);
        if (u >= 1) {
          phase = 'dive'; phaseAt = now; py = my; target = mx;
          playCatSound(buildThud, 0.3);
          popWord('SPLASH!', mx, surfY - 40);
          for (var s2 = 0; s2 < 16; s2++) dustPuff(mx + (Math.random() - 0.5) * diver.w, surfY, (Math.random() - 0.5) * 200, -(80 + Math.random() * 160), 700, P * (3 + Math.random() * 3), true);
          for (var b2 = 0; b2 < 10; b2++) bubble(mx + (Math.random() - 0.5) * diver.w, surfY + diver.h * 0.4 + Math.random() * diver.h * 0.5, true);
          hint = add(document.createElement('div'));
          hint.className = 'moto-hint is-on sea-hint';
          hint.innerHTML = (window.matchMedia && matchMedia('(hover: none)').matches) ? 'DRAG TO STEER<br>LOWER = DIVE FASTER' : 'STEER WITH THE MOUSE<br>POINT LOWER TO DIVE FASTER';
          depthHud = add(document.createElement('div'));
          depthHud.className = 'ski-hud';
          depthHud.setAttribute('role', 'status');
        }
      } else if (phase === 'dive' || phase === 'chest') {
        if (hint && pt > 5) { hint.remove(); hint = null; }
        // he swims after the pointer (floaty, not snappy); lower pointer = faster
        var sxNow = mx;
        if (phase === 'chest') target = chestX - diver.w * 0.9;
        mx += (target - mx) * Math.min(1, dt * 3.5);
        mx = Math.max(diver.w * 0.5, Math.min(vw - diver.w * 0.5, mx));
        vxM += ((mx - sxNow) / Math.max(dt, 0.001) - vxM) * Math.min(1, dt * 8);
        tilt = Math.max(-25, Math.min(25, -vxM / 14));
        var screenY = py - sy;
        var mult = targetY === null || phase === 'chest' ? 1 : Math.max(0.3, Math.min(2.5, 1 + (targetY - screenY) / (vh * 0.3)));
        var floorY = floorTop - diver.h * 0.55;
        py = Math.min(floorY, py + base * mult * Math.min(1, pt / 1.5) * dt);
        sy = Math.max(0, Math.min(maxScroll, py - vh * 0.32));
        window.scrollTo(0, sy);
        my = py - sy;
        rot = phase === 'chest' ? rot + (0 - rot) * Math.min(1, dt * 3) : rot + (180 + tilt - rot) * Math.min(1, dt * 5);
        if (now - kickAt > 260 / Math.max(0.6, mult)) { kickAt = now; kick = 1 - kick; setSeaArt(diver, kick ? 'diveB' : 'diveA', DP); }
        if (now - bubbleAt > 420) { bubbleAt = now; bubble(mx + (phase === 'chest' ? 0 : 0), my + (phase === 'chest' ? -diver.h * 0.25 : diver.h * 0.25)); }
        var frac = depthOf(py);
        depthHud.textContent = 'DEPTH ' + Math.round(frac * 320) + ' m';
        if (phase === 'dive' && py >= floorY - 1 && sy >= maxScroll - 1) { phase = 'chest'; phaseAt = now; }
        if (phase === 'chest' && Math.abs(mx - (chestX - diver.w * 0.9)) < P * 3 && pt > 1.2 && !chest.open) { chest.open = true; openChest(); }
        if (chest.open && pt > 7.5) { phase = 'up'; phaseAt = now; if (card) card.classList.add('is-gone'); }
      } else if (phase === 'up') {
        // a thumbs-up kind of exit: he kicks off back up and out of sight
        my -= vh * 0.9 * dt;
        rot += (0 - rot) * Math.min(1, dt * 4);
        if (now - bubbleAt > 150) { bubbleAt = now; bubble(mx, my - diver.h * 0.3); }
        if (now - kickAt > 160) { kickAt = now; kick = 1 - kick; setSeaArt(diver, kick ? 'diveB' : 'diveA', DP); }
        if (my < -diver.h || pt > 3) { phase = 'gone'; murk.classList.add('is-fading'); setTimeout(finish, 700); }
      }
      // the murk: bluer and darker the deeper he is; deep down only a pool of light round him is clear
      var fr = depthOf(phase === 'boat' || phase === 'roll' ? surfY : py);
      var cr = Math.round(30 - 26 * fr), cg = Math.round(130 - 118 * fr), cb = Math.round(215 - 185 * fr), al = 0.34 + 0.56 * fr;
      var col = function (a) { return 'rgba(' + cr + ',' + cg + ',' + cb + ',' + a.toFixed(2) + ')'; };
      murk.style.top = Math.max(0, surfY - sy) + 'px';
      if (fr > 0.45) {
        var R = Math.max(vw, vh) * (0.75 - 0.4 * fr);
        murk.style.background = 'radial-gradient(circle at ' + Math.round(mx) + 'px ' + Math.round(my - Math.max(0, surfY - sy)) + 'px, ' + col(al * 0.15) + ' 0, ' + col(al * 0.35) + ' ' + Math.round(R * 0.45) + 'px, ' + col(al) + ' ' + Math.round(R) + 'px)';
      } else {
        murk.style.background = col(al);
      }
      // the sea life near the screen
      things.forEach(function (t) { seaLife(t, now, dt); });
      placeThing(diver, mx, my);
      diver.pic.style.transform = 'rotate(' + rot.toFixed(1) + 'deg)';
      if (phase !== 'gone') requestAnimationFrame(tick);
    };
    var near = function (t, r) { return Math.abs(t.x - mx) < r && Math.abs(t.y - sy - my) < r; };
    var onScreen = function (t) { return t.y - sy > -vh * 0.1 && t.y - sy < vh * 1.1; };
    var seaLife = function (t, now, dt) {
      var o = t.o;
      if (t.kind !== 'school' && !onScreen(t) && t.state !== 'go') return;
      if (onScreen(t) && t.y - sy > vh * 0.05 && t.y - sy < vh * 0.95 && SEA_KINDS[t.kind] && t.kind !== 'clam') spotted[t.kind] = true;
      var tt = now / 1000 + t.t0;
      if (t.kind === 'school') {
        if (!onScreen(t) && t.state === 'idle') return;
        if (onScreen(t)) spotted.school = true;
        if (t.state === 'idle') {
          t.x += t.dir * vw * 0.05 * dt;
          if (near(t, P * 34)) {                                      // too close: everyone scatters
            t.state = 'scatter';
            t.fishes.forEach(function (f) {
              var ax = t.x + f.ox - mx, ay = t.y + f.oy - sy - my, d = Math.max(1, Math.hypot(ax, ay));
              f.vx = ax / d * (300 + Math.random() * 200); f.vy = ay / d * (300 + Math.random() * 200);
              f.o.pic.classList.toggle('is-left', f.vx < 0);
            });
          }
        }
        t.fishes.forEach(function (f) {
          if (t.state === 'scatter') { f.ox += f.vx * dt; f.oy += f.vy * dt; f.vx *= 0.985; f.vy *= 0.985; }
          placeThing(f.o, t.x + f.ox + Math.sin(tt * 3 + f.ph) * P * 2, t.y + f.oy + Math.cos(tt * 2 + f.ph) * P * 1.5);
        });
        return;
      }
      if (/^(shark|sword|dolphin|whale|hammer|whaleshark|orca|sperm|turtle|manta)$/.test(t.kind)) {
        if (t.state === 'wait' && t.y - sy < vh * 0.9) {               // he's coming into view: in they swim
          t.state = 'go';
          if (t.kind !== 'dolphin') t.dir = Math.random() < 0.5 ? -1 : 1;
          t.x = t.dir > 0 ? -o.w : vw + o.w;
          t.x -= t.dir * (t.lag || 0) * vw * 0.3;
          o.pic.classList.toggle('is-left', t.dir < 0);
          if (t.kind === 'whale') popWord('~ mmmOOOOooo ~', vw / 2, t.y - sy - o.h * 0.6);
          if (t.kind === 'sperm') popWord('~ click click click ~', vw / 2, t.y - sy - o.h * 0.6);
          if (t.kind === 'orca') popWord('*squeak*', vw / 2, t.y - sy - o.h);
          if (t.kind === 'dolphin' && !t.lag) popWord('eee-eee!', vw / 2, t.y - sy - o.h);
        }
        if (t.state !== 'go') return;
        var sp = { shark: 0.3, sword: 0.75, dolphin: 0.55, whale: 0.1, hammer: 0.32, whaleshark: 0.07, orca: 0.45, sperm: 0.09, turtle: 0.12, manta: 0.2 }[t.kind];
        t.x += t.dir * vw * sp * dt;
        var yy = t.y + (t.kind === 'dolphin' ? Math.sin(tt * 4) * P * 6 : t.kind === 'manta' ? Math.sin(tt * 1.5) * P * 8 : Math.sin(tt) * P * 2);
        if (t.kind === 'turtle' && !t.said && near({ x: t.x, y: yy }, o.w * 1.2)) { t.said = true; popWord('dude.', t.x, yy - sy - o.h); }
        placeThing(o, t.x, yy);
        if (t.kind === 'shark' && !t.eep && near({ x: t.x, y: yy }, o.w * 0.7)) { t.eep = true; popWord('eep!', mx, my - diver.h * 0.7); }
        if (t.kind === 'sword' && !t.eep && near({ x: t.x, y: yy }, o.w * 0.6)) { t.eep = true; popWord('whoosh!', t.x, yy - sy - o.h); }
        if ((t.kind === 'whale' || t.kind === 'sperm' || t.kind === 'whaleshark') && Math.random() < dt * 2) bubble(t.x + t.dir * o.w * 0.2, yy - sy - o.h * 0.4, true);
        if (t.x < -o.w * 2 || t.x > vw + o.w * 2) { t.state = 'done'; o.style.display = 'none'; }
        return;
      }
      if (t.kind === 'jelly') {
        t.x = t.x0 + Math.sin(tt * 0.4) * P * 10;
        t.y = t.y0 + Math.sin(tt * 0.9) * P * 6;
        var jf = Math.floor(tt * 2) % 2 ? 'jellyB' : 'jellyA';
        if (o.art !== jf) setSeaArt(o, jf, P);
      } else if (t.kind === 'puffer') {
        t.x = t.x0 + Math.sin(tt * 0.6) * P * 8;
        t.y = t.y0 + Math.sin(tt * 1.4) * P * 3;
        o.pic.classList.toggle('is-left', Math.cos(tt * 0.6) < 0);
        if (t.state === 'idle' && near(t, P * 26)) {
          t.state = 'puffed'; t.until = now + 2600;
          setSeaArt(o, 'puffed', P);
          popWord('puff!', t.x, t.y - sy - o.h);
        } else if (t.state === 'puffed' && now > t.until) {
          t.state = 'idle'; setSeaArt(o, 'puffer', P);
        }
      } else if (t.kind === 'clam') {
        if (t.state === 'idle' && near(t, P * 24)) {
          t.state = 'open';
          spotted.clam = true;
          if (Math.random() < 0.35) {
            setSeaArt(o, 'clamPearl', P); pearls++;
            popWord('a pearl!', t.x, t.y - sy - o.h);
            playSample('chirp', 0.5);
          } else {
            setSeaArt(o, 'clamOpen', P);
            for (var bb = 0; bb < 7; bb++) bubble(t.x + (Math.random() - 0.5) * o.w * 0.6, t.y - sy - o.h * 0.2, Math.random() < 0.4);
            popWord('blub', t.x, t.y - sy - o.h);
          }
        }
      } else if (t.kind === 'angel') {                                 // drifts slowly back and forth
        t.x = t.x0 + Math.sin(tt * 0.35) * vw * 0.12;
        t.y = t.y0 + Math.sin(tt * 1.1) * P * 3;
        o.pic.classList.toggle('is-left', Math.cos(tt * 0.35) < 0);
      } else if (t.kind === 'angler') {                                // lurks in the dark, lure glowing
        t.x = t.x0 + Math.sin(tt * 0.25) * P * 14;
        t.y = t.y0 + Math.sin(tt * 0.7) * P * 4;
        o.pic.classList.toggle('is-left', Math.cos(tt * 0.25) < 0);
        if (!t.said && near(t, P * 40)) { t.said = true; popWord('...hello.', t.x, t.y - sy - o.h); }
      } else if (t.kind === 'clown') {                                 // darts in and out of the anemone
        t.x = t.cx + Math.sin(tt * 2.2 + t.ph) * P * 10;
        t.y = t.cy + Math.cos(tt * 3.1 + t.ph) * P * 4;
        o.pic.classList.toggle('is-left', Math.cos(tt * 2.2 + t.ph) < 0);
      } else if (t.kind === 'crab') {                                  // scuttles sideways, snaps when he's close
        t.x = t.x0 + Math.sin(tt * 1.3) * (t.range || P * 20);
        var cf = (t.state === 'snap' ? Math.floor(tt * 6) : Math.floor(tt * 3)) % 2 ? 'crabB' : 'crabA';
        if (o.art !== cf) setSeaArt(o, cf, P);
        if (t.state === 'idle' && near(t, P * 26)) { t.state = 'snap'; popWord('snip snip!', t.x, t.y - sy - o.h); }
      } else if (t.kind === 'octopus') {                               // squirts ink and jets off if he gets close
        if (t.state === 'idle') {
          t.x = t.x0 + Math.sin(tt * 0.5) * P * 8; t.y = t.y0 + Math.sin(tt * 1.2) * P * 4;
          if (near(t, P * 30)) {
            t.state = 'ink'; t.vy = -vh * 0.8;
            popWord('ink!', t.x, t.y - sy - o.h);
            for (var ik = 0; ik < 12; ik++) dustPuff(t.x + (Math.random() - 0.5) * o.w, t.y - sy + o.h * 0.2, (Math.random() - 0.5) * 120, Math.random() * 60, 1200, P * (5 + Math.random() * 4), true);
          }
        } else { t.y += t.vy * dt; t.vy *= 0.97; o.style.opacity = Math.max(0, (o.style.opacity || 1) - dt * 0.6); }
      } else if (t.kind === 'seahorse') {
        t.y = t.y0 + Math.sin(tt * 1.6) * P * 4;
        t.x = t.x0 + Math.sin(tt * 0.3) * P * 4;
      } else if (t.kind === 'eel') {                                   // pokes in and out of the rocks
        var out = t.state === 'hiss' ? 1 : 0.5 + 0.5 * Math.sin(tt * 0.8);
        t.x = t.x0 - t.inward * o.w * 0.6 * (1 - out);
        o.pic.classList.toggle('is-left', t.inward < 0);
        if (t.state === 'idle' && near(t, P * 34)) { t.state = 'hiss'; popWord('hssss!', t.x, t.y - sy - o.h); }
      } else if (t.kind === 'volleyball' || t.kind === 'barrels' || t.kind === 'bottle') {   // bobbing, drifting
        t.y = t.y0 + Math.sin(tt * 1.1) * P * 4;
        t.x = t.x0 + Math.sin(tt * 0.3) * P * 6;
        if (t.kind === 'bottle') o.pic.style.transform = 'rotate(' + Math.round(Math.sin(tt) * 20) + 'deg)';
        if (!t.said && near(t, P * 34)) {
          t.said = true;
          popWord({ volleyball: 'hey, buddy!', barrels: 'uh oh.', bottle: 'a message!' }[t.kind], t.x, t.y - sy - o.h);
          if (t.kind === 'volleyball') playSample('chirp', 0.5);
        }
      } else if (t.kind === 'compass') {                               // the needle never settles
        var cf2 = Math.floor(tt * 5) % 2 ? 'compassB' : 'compassA';
        if (o.art !== cf2) setSeaArt(o, cf2, P);
        if (!t.said && near(t, P * 30)) { t.said = true; popWord('which way is north?!', t.x, t.y - sy - o.h); }
      } else if (t.kind === 'necklace' || t.kind === 'helmet') {
        if (!t.said && near(t, P * 30)) { t.said = true; popWord(t.kind === 'necklace' ? 'ooh, shiny!' : 'anybody home?', t.x, t.y - sy - o.h); }
      } else if (t.kind === 'weed') {
        var wf = Math.floor(tt * 1.6) % 2 ? 'weedB' : 'weedA';
        if (o.art !== wf) setSeaArt(o, wf, P);
      }
      placeThing(o, t.x, t.y);
    };
    requestAnimationFrame(tick);
  }
  var scubaTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    scubaTyped = (scubaTyped + e.key.toLowerCase()).slice(-5);
    if (scubaTyped === 'scuba') { scubaTyped = ''; scuba(); }
  });
  // on a phone: press and hold the Swap colors button
  (function () {
    var btn = document.getElementById('color-swap');
    if (!btn) return;
    var holdTimer = null, swallow = false;
    btn.addEventListener('pointerdown', function () {
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () { swallow = true; scuba(); }, 900);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { btn.addEventListener(t, function () { clearTimeout(holdTimer); }); });
    btn.addEventListener('click', function (e) { if (swallow) { swallow = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  if (hashHas('scuba')) setTimeout(scuba, 1000);

  // ===== Movie nods =====
  var MOVIE_ART = {
    runA: [
      '............................',
      '.........kkkk..kkkk.........',
      '........kHHHHkkHHHHk........',
      '.......kHJJJHIIHHHHHk.......',
      '.......kHHHHHHHHHHHHk.......',
      '......kHHHHHHHHHHHHHHk......',
      '......kHIIIIIIIIIIIIHk......',
      '..kkkkHHIIIIIIIIIIIIHHkkkk..',
      '.kHHHHHHHHHHHHHHHHHHHHHHHHk.',
      '..kkHHHHHHHHHHHHHHHHHHHHkk..',
      '....kkkkddddddddddddkkkk....',
      '.......kdmmmmmmmmmmdk.......',
      '.......kdmwbmmmmmbwdk.......',
      '.......kdmBBmmmmmBBdk..kk...',
      '.......kdddmfeefmdddk.kcck..',
      '........kdmmffffmmdk.kccck..',
      '.........kmmmmmmmmk.kccck...',
      '.........kkmmmmmmkkkcccck...',
      '........kkddddddddkkccck....',
      '.......kccdddddddddccck.....',
      '......kcccdddddddddcck......',
      '.....kcccdddddddddddk.......',
      '.....kcccdddmmmmddddk.......',
      '....kcccdddmmmmmmdddk.......',
      '....kcccddmmmmmmmmddkkk.....',
      '...kccckddmmmmmmmmddOOOk....',
      '...kcck.kddmmmmmmddOkkkOk...',
      '....kk...kddmmmmddkOkkkOk...',
      '.........kcccdddcccOcckOk...',
      '.........kccckkkccckccck....',
      '.........kccck.kccckkccck...',
      '.........kccck.kccck.kccck..',
      '.........kccckkccccck.kccck.',
      '.........kccckkccccck..kccck',
      '.........kccck.kkkkk....kcck',
      '........kccccck..........kk.',
      '........kccccck.............',
      '.........kkkkk..............',
      '............................',
      '............................',
      '............................',
      '............................'
    ],
    runB: [
      '............................',
      '.........kkkk..kkkk.........',
      '........kHHHHkkHHHHk........',
      '.......kHJJJHIIHHHHHk.......',
      '.......kHHHHHHHHHHHHk.......',
      '......kHHHHHHHHHHHHHHk......',
      '......kHIIIIIIIIIIIIHk......',
      '..kkkkHHIIIIIIIIIIIIHHkkkk..',
      '.kHHHHHHHHHHHHHHHHHHHHHHHHk.',
      '..kkHHHHHHHHHHHHHHHHHHHHkk..',
      '....kkkkddddddddddddkkkk....',
      '.......kdmmmmmmmmmmdk.......',
      '.......kdmwbmmmmmbwdk.......',
      '....kk.kdmBBmmmmmBBdk.......',
      '...kcckkdddmfeefmdddk.......',
      '...kccckkdmmffffmmdk........',
      '....kccckkmmmmmmmmk.........',
      '....kcccckkmmmmmmkk.........',
      '.....kccckddddddddkkk.......',
      '......kcccdddddddddcck......',
      '.......kccdddddddddccck.....',
      '.......kddddddddddddccck....',
      '.......kddddmmmmddddccck....',
      '.......kdddmmmmmmdddkccck...',
      '.......kddmmmmmmmmddkccck...',
      '.......kddmmmmmmmmddOOOcck..',
      '........kddmmmmmmddOkkkOck..',
      '.........kddmmmmddkOkkkOk...',
      '.........kcccdddcccOcckOk...',
      '.........kccckkkccckccck....',
      '.........kccck.kccckkccck...',
      '.........kccck.kccck.kccck..',
      '........kccccckkccck..kccck.',
      '........kccccckkccck...kccck',
      '.........kkkkk.kccck....kcck',
      '..............kccccck....kk.',
      '..............kccccck.......',
      '...............kkkkk........',
      '............................',
      '............................',
      '............................',
      '............................'
    ],
    fedora: [
      '............................',
      '.........kkkk..kkkk.........',
      '........kHHHHkkHHHHk........',
      '.......kHJJJHIIHHHHHk.......',
      '.......kHHHHHHHHHHHHk.......',
      '......kHHHHHHHHHHHHHHk......',
      '......kHIIIIIIIIIIIIHk......',
      '..kkkkHHIIIIIIIIIIIIHHkkkk..',
      '.kHHHHHHHHHHHHHHHHHHHHHHHHk.',
      '..kkHHHHHHHHHHHHHHHHHHHHkk..',
      '....kkkkddddddddddddkkkk....'
    ],
    yarn: [
      '........................................',
      '..............kkkkkkkkkkkk..............',
      '............kkMMVVVMMMMMVMkk............',
      '..........kkMVMMMMVVMMMMMVMMkk..........',
      '.........kMMMMVMMMMVVVMMMMVMMMk.........',
      '.......kkVVMMMVVMMMMVVVMMMVVMMMkk.......',
      '......kMMVVVVMMVMMMMMVMVVMMVMMMMMk......',
      '.....kMMMMVMVVMMVMMMMMVMMVVMVMMMMMk.....',
      '.....kMMMMMVMMVVMVMMMMMVMMMVVVMMMMk.....',
      '....kVVMMMMppppMVVVMMMMVVMMMVVVMMMMk....',
      '...kMVVVMMppppppMMVVMMMMVVMMMMVVVMMMk...',
      '...kMMMVVppppppppMMVVVMMMVMMMMMVVVMMk...',
      '..kMMMMMVppppppppMMMVVVMMMVMMMMMVMVVMk..',
      '..kVMMMMVVppppppMMMMVVMVVMVVMMMMVVMMVk..',
      '.kMVVMMMMVVppppVVMMMMVVMMVVVVMMMMVVMMMk.',
      '.kVMVMMMMMVMMMVVVMMMMMVMMMMVVMMMMMVMMMk.',
      '.kMVVVMMMMMVMMMMVVMMMMMVMMMMVVVMMMMVMMk.',
      '.kMMMVVMMMMMVMMMMMVVMMMMVMMMMMVVVMMMVMk.',
      '.kMMMMVVVMMMVVMMMMVVVVMMVVMMMMVVVVMMVVk.',
      '.kMMMMMVVVVMMVMMMMMVMVVMMVMMMMMVMMVVMVk.',
      '.kVMMMMMVMVVVMVMMMMMVMMVVMVMMMMMVMMMVVk.',
      '.kMVMMMMMVMMVVMVMMMMMVMMMVVVMMMMMVMMMMk.',
      '.kVVVMMMMVVMMMVVVMMMMVVMMMMVVMMMMVVMMMk.',
      '.kMVVMMMMMVMMMMMVVMMMMVMMMMMVVVMMMVMMMk.',
      '.kMMMVVMMMMVMMMMMVVVMMMVMMMMMVVVVMMVMMk.',
      '.kMMMMVVVMMMVMMMMMVVVVMMVMMMMMVMVVMMVMk.',
      '..kMMMVVVVVMVVMMMMVVMVVMVVMMMMVVMMVVVk..',
      '..kMMMMVVMVVVVVMMMMVVMMVVVVMMMMVVMMMVk..',
      '...kMMMMVMMMVVVMMMMMVMMMMVVMMMMMVMMMk...',
      '...kMMMMMVMMMMVVMMMMMVMMMMMVVMMMMVMMk...',
      '....kMMMMVVMMMMVVVMMMVVMMMMVVVVMMVMk....',
      '.....kVMMMVVMMMMVVVVMMVVMMMMVVVVVMkMk...',
      '.....kMVVMMVMMMMMVMVVVMVMMMMMVMMVVkMk...',
      '......kMVVVMVMMMMMVMMVVMVMMMMMVMMk.kMk..',
      '.......kkMVVVVMMMMMVMMMVVVMMMMMkk..kMk..',
      '.........kMMVVVMMMMVVMMMMVVMMMk.....kMk.',
      '..........kkMMVVMMMMVMMMMMVVkk......kMk.',
      '............kkMVVVMMMVMMMMkk.........kMk',
      '..............kkkkkkkkkkkk...........kMk',
      '......................................kM'
    ],
    pedestal: [
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '.........kkkkkkkkkkkk.........',
      '......kkkrrrrrrrrrrrrkkk......',
      '.....krrrrrrrrrrrrrrrrrrk.....',
      '....krrrrrrrrrrrrrrrrrrrrk....',
      '....krrrrRRRRRRRRRRRRrrrrk....',
      '...kkkrrrrrrrrrrrrrrrrrrkkk...',
      '..khhhhhhrrrrrrrrrrrrhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '...kkgggGGggggggggggGGgggkk...',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '....kgggGGggggggggggGGgggk....',
      '...kkgggGGggggggggggGGgggkk...',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..',
      '..khhhhhhhhhhhhhhhhhhhhhhhhk..'
    ],
    goldfish: [
      'k........kkkk.....',
      'ykk...kkkyyyykkk..',
      'yyyk.kyyyyyyywyyk.',
      'yyyykyyyyyyyyyeyyk',
      'yyyyyyyyYyYyYyyyyy',
      'yyyykyyyyyyyyyyyyk',
      'yyyk.kyyyyyyyyyyk.',
      'ykk...kkkyyyykkk..',
      'k........kkkk.....'
    ]
  };
  var MOVIE_PAL = { k: '#141820', K: '#0b0d12', d: '#c0b19a', m: '#816d52', c: '#422907', D: '#553f1f', b: '#6dc7de', w: '#ffffff', W: '#d9e2ea', x: '#1d2733', X: '#33465c', v: '#19a7c9', T: '#f2a516', U: '#b77408', F: '#ffd23f', Q: '#c99a1c', p: '#e88aa8', r: '#d8263a', R: '#9c1626', o: '#c8925a', O: '#9a6a3a', q: '#e2b27a', n: '#6e4421', g: '#8a96a8', G: '#5d6878', h: '#dfe6ee', e: '#141820', j: '#e7a6f2', J: '#b468d1', i: '#f7d6ff', B: '#3b6fb6', N: '#28508a', l: '#a9c8ee', s: '#f07a2e', S: '#c2531b', y: '#f6c94a', Y: '#d49a1c', t: '#e9ddb0', z: '#5b8f3a', Z: '#3e6b27', a: '#7c6a5a', A: '#57493c', P: '#f7f3ee', u: '#d6a62e', E: '#8f2a1f', H: '#6b4a2b', I: '#3d2a16', M: '#e05a8a', V: '#a8365e', f: '#2c1b0e' };
  // runner Mookie in his fedora: his own colours (the face is his ski face), plus the hat's browns
  var RUN_PAL = { k: '#1b130c', c: '#422907', m: '#816d52', d: '#c0b19a', D: '#553f1f', b: '#6dc7de', B: '#4d9caf', e: '#1e120a', E: '#3a2303', w: '#ffffff', W: '#d9e2ea', r: '#d8263a', R: '#9c1626', o: '#c8925a', O: '#9a6a3a', q: '#e2b27a', g: '#f5f0e0', s: '#e0383e', S: '#a2202c', y: '#586070', Y: '#969eb0', G: '#a9e1f2', H: '#6b4a2b', I: '#3d2a16', J: '#8a6440', f: '#2c1b0e' };
  var HEIST_PAL = { k: '#141820', K: '#0b0d12', d: '#c0b19a', m: '#816d52', c: '#422907', D: '#553f1f', b: '#5cff7a', w: '#ffffff', W: '#d9e2ea', x: '#15161c', X: '#26283a', v: '#3a3c4c', T: '#26283a', U: '#15161c', F: '#26283a', Q: '#15161c', p: '#e88aa8', r: '#d8263a', R: '#9c1626', o: '#c8925a', O: '#9a6a3a', q: '#e2b27a', n: '#6e4421', g: '#8a96a8', G: '#5d6878', h: '#dfe6ee', e: '#141820', j: '#e7a6f2', J: '#b468d1', i: '#f7d6ff', B: '#3b6fb6', N: '#28508a', l: '#a9c8ee', s: '#f07a2e', S: '#c2531b', y: '#f6c94a', Y: '#d49a1c', t: '#e9ddb0', z: '#5b8f3a', Z: '#3e6b27', a: '#7c6a5a', A: '#57493c', P: '#f7f3ee', u: '#d6a62e', E: '#8f2a1f' };
  // a seamless patch of wound yarn: scrolled down the ball's face, so it rolls toward you
  MOVIE_ART.yarnTile = [
    'VMVMMMVMMMMMVMMMVMVMMMMMVMMMMpVM',
    'MVMMVMMVMMMMpVMMMMVVMMMMMVMMMMMV',
    'VMVMMMVMVMMMMMVMMMMMVMMMpMVMMMMM',
    'VVMVMMMpVVMMMMMVMMMMMVVMMMMVMMMM',
    'MMVMVMMMMMVMMMMMVMMpMMVMVMMMVMMM',
    'MMpVVVMMMMMVVMMMMVMMMMMVMMVMMVMp',
    'MMMMVMVMMMMMVMVMMMVMMMMMVMMMVMVM',
    'MMMMMVMVVMMMMVMMVMMVMMMMMVpMMMVV',
    'VMMMMMVMVpVMMMVMMMVMVMMMMMVMMMMM',
    'MVMMMMMVMVMMVMMVMMMMVVMMMMMVMMMM',
    'VMVMpMMMVMVMMMVMVMMMMMVMMMMMVMMM',
    'MMVVMMMMMVMVMMMMVVMMMMMVVMMMMVMM',
    'MMMMVMMMMMVMVMMMMMVMMMMMVMVMpMVM',
    'MMMMMVVMMMMVMVMMMMMVVMMMMVMMVMMV',
    'VMMMMMVMVMMMVMVMMMMMVMVpMMVMMMVM',
    'MVMMMMpVMMVMMVMVMMMMMVMMVMMVMMMM',
    'MMVMMMMMVMMMVMVMVMpMMMVMMMVMVMMM',
    'VpMVMMMMMVMMMMVVMVMMMMMVMMMMVVpM',
    'MMVMVMMMMMVMMpMMVMVMMMMMVMMMMMVM',
    'MMMMVVMMMMMVMMMMMVVVMMMMMVMMMMMV',
    'VMMMMMVMpMMMVMMMMMVMVMMMMMVMMMMM',
    'MVMMMMMVVMMMMVMMMMMVpVVMMMMVMMMM',
    'MMVpMMMMVMVMMMVMMMMMVMVMVMMMVMMM',
    'MMMVMMMMMVMMVMMVMMMMMVMVMMVMMVMM',
    'VMMMVMMMMMVMMMVMVMMMMMVMVMMpVMVM',
    'MMVMMVMMMMpVMMMMVVMMMMMVMVMMMMVV',
    'VMMMVMVMMMMMVMMMMMVMMMpMVMVMMMMM',
    'MVMMMpVVMMMMMVMMMMMVVMMMMVMVMMMM',
    'MMVMMMMMVMMMMMVMMpMMVMVMMMVMVMMM',
    'pMMVMMMMMVVMMMMVMMMMMVMMVMMVMVMM',
    'MMMMVMMMMMVMVMMMVMMMMMVMMMVMVMVM',
    'VMMMMVMMMMMVMMVMMVMMMMMVpMMMVVMV'
  ];
  // a poison dart (red fletching, wooden shaft, grey tip), flying right
  MOVIE_ART.dart = [
    'rr...............',
    '.rr..............',
    '..rOOOOOOOOOOOGGk',
    '.rr..............',
    'rr...............'
  ];
  var movieCache = {};
  function movieUrl(name, pal, rows) {
    var key = name + (pal === HEIST_PAL ? '#h' : '');
    return movieCache[key] || (movieCache[key] = pixelUrl(rows || MOVIE_ART[name], pal || MOVIE_PAL));
  }
  // a fixed sprite: the outer box moves, the picture inside can squash, spin or flip
  function movieSprite(name, P, cls, rows, pal) {
    var o = document.createElement('div');
    o.className = 'movie-sprite ' + (cls || '');
    o.setAttribute('aria-hidden', 'true');
    var pic = document.createElement('div');
    pic.className = 'movie-pic';
    o.appendChild(pic);
    o.pic = pic;
    setMovieArt(o, name, P, rows, pal);
    document.body.appendChild(o);
    return o;
  }
  function setMovieArt(o, name, P, rows, pal) {
    var r = rows || MOVIE_ART[name];
    o.w = r[0].length * P; o.h = r.length * P; o.art = name;
    o.style.width = o.w + 'px'; o.style.height = o.h + 'px';
    o.pic.style.backgroundImage = 'url(' + movieUrl(name, pal, rows) + ')';
  }
  function moveSprite(o, x, y) { o.style.transform = 'translate(' + Math.round(x - o.w / 2) + 'px,' + Math.round(y - o.h / 2) + 'px)'; }
  function movieCard(title, line, sub) {
    var c = document.createElement('div');
    c.className = 'ski-result';
    c.setAttribute('role', 'status');
    c.innerHTML = '<div class="ski-result-score">' + title + '</div>' + (line ? '<div class="sea-result-list">' + line + '</div>' : '') + (sub ? '<div class="ski-result-medal">' + sub + '</div>' : '');
    document.body.appendChild(c);
    return c;
  }

  // --- Yarn of Doom (a nod to a certain rolling-boulder escape): type "fedora", or on a phone tap
  // the footer's text 3 times. The page jumps to the top, a giant ball of yarn starts rolling, and
  // Mookie in a fedora (whip coiled at his hip) runs flat out down the site ahead of it while the
  // page scrolls. Mash (any key, or tap anywhere) to keep ahead: slack off and he's flattened like
  // a pancake (then peels himself back up). Make the bottom: he dives into the black footer, the ball
  // slams into it (thud, shake), and a paw reaches back out to grab his hat.
  var yarnOn = false;
  function yarnChase() {
    if (yarnOn || !claimMookie('yarn')) return;
    if (boxEl && boxState !== 'filling') hideBox();                 // the cardboard box gets out of the way
    yarnOn = true;
    var vw = window.innerWidth, vh = window.innerHeight, P = artPx();
    var html = document.documentElement;
    var oldBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    var maxScroll = Math.max(0, html.scrollHeight - vh);
    var footer = document.querySelector('.last-block');
    var footerTop = footer ? footer.getBoundingClientRect().top + window.pageYOffset : maxScroll + vh;
    html.classList.add('sea-ride');                                   // (the band pictures step aside, as on the ski run)
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}
    var made = [];
    var keep = function (n) { made.push(n); return n; };
    var cat = keep(movieSprite('runA', P, 'yarn-cat', null, RUN_PAL));
    var BP = Math.round(P * 1.6);
    var ball = keep(movieSprite('yarn', BP, 'yarn-ball'));
    var R = ball.w / 2, roll = 0;
    ball.pic.classList.add('is-rolling');
    ball.pic.style.backgroundImage = 'url(' + movieUrl('yarnTile') + ')';
    ball.pic.style.backgroundSize = (32 * BP) + 'px ' + (32 * BP) + 'px';
    ball.pic.style.borderWidth = Math.max(2, Math.round(BP / 1.5)) + 'px';
    var catcher = keep(document.createElement('div'));                // takes the taps, so they don't click the site
    catcher.className = 'yarn-catcher';
    document.body.appendChild(catcher);
    var hint = keep(document.createElement('div'));
    hint.className = 'moto-hint is-on';
    hint.innerHTML = (window.matchMedia && matchMedia('(hover: none)').matches) ? 'TAP TAP TAP TO RUN!' : 'MASH ANY KEY TO RUN!';
    document.body.appendChild(hint);
    var base = Math.max(300, Math.min(1300, maxScroll / 24));
    var my = vh * 0.62, by = my - vh * 0.75, ang = 0, sy = 0;        // his feet / the ball's centre, in the page
    var taps = [], tapsTotal = 0, phase = 'run', t0 = performance.now(), last = t0, at = t0, frameAt = 0, frame = 0, puffAt = 0;
    var tap = function () { if (phase !== 'run') return; var n = performance.now(); taps.push(n); tapsTotal++; };
    // poison darts from the temple walls: just for drama, they never hit him. Each one is aimed at a
    // height clear of him (now and then a close shave just over his hat or behind his tail)
    var darts = [], dartAt = 0;
    var fireDart = function (cx, feetY) {
      var fromLeft = Math.random() < 0.5, headY = feetY - cat.h, y;
      var r = Math.random();
      if (r < 0.2) y = headY - P * 5;                                // whizzes just over his hat
      else if (r < 0.6) y = vh * 0.08 + Math.random() * Math.max(10, headY - vh * 0.08 - P * 14);
      else y = feetY + P * 8 + Math.random() * Math.max(10, vh * 0.95 - feetY - P * 8);
      var d = keep(movieSprite('dart', Math.max(2, Math.round(P * 0.6)), 'yarn-dart'));
      if (!fromLeft) d.pic.classList.add('is-left');
      darts.push({ el: d, x: fromLeft ? -d.w : vw + d.w, y: y, v: (fromLeft ? 1 : -1) * vw * 1.7 });
      dustPuff(fromLeft ? 4 : vw - 4, y, (fromLeft ? 1 : -1) * 60, 0, 400, P * 4, true);   // a puff from the hole in the wall
      if (r < 0.2) setTimeout(function () { if (phase === 'run') popWord(pick(['whoa!', 'yikes!', '!!']), cx, headY - P * 10); }, 250);
    };
    var flyDarts = function (dt) {
      darts = darts.filter(function (d) {
        d.x += d.v * dt;
        if (d.x < -d.el.w * 2 || d.x > vw + d.el.w * 2) { d.el.remove(); return false; }
        moveSprite(d.el, d.x, d.y);
        return true;
      });
    };
    var onKey = function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' || e.key === 'Esc') { phase = 'squish'; at = performance.now(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) tap();
    };
    var onTap = function (e) { e.preventDefault(); e.stopPropagation(); if (e.type === 'pointerdown') tap(); };
    window.addEventListener('keydown', onKey, true);
    ['pointerdown', 'click'].forEach(function (t) { catcher.addEventListener(t, onTap); });
    popWord('RUN!', vw / 2, vh * 0.62 - cat.h - 20);
    // the hat's flight: up off his head, down onto the footer's edge, a little bounce, then still
    var hatArcY = function (pt) {
      var u = Math.min(1, pt / 0.5);
      if (u < 1) return cat.hatFrom + (cat.hatY - cat.hatFrom) * u - Math.sin(u * Math.PI) * cat.h * 0.6;
      var b = (pt - 0.5) / 0.18;
      return cat.hatY - (b < 1 ? Math.round(Math.sin(b * Math.PI) * 2) * P : 0);
    };
    var finish = function () {
      made.forEach(function (n) { n.remove(); });
      darts.forEach(function (d) { d.el.remove(); });
      window.removeEventListener('keydown', onKey, true);
      html.classList.remove('sea-ride', 'yarn-rumble');
      html.style.scrollBehavior = oldBehavior;
      yarnOn = false;
      releaseMookie('yarn');
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var t = (now - t0) / 1000, pt = (now - at) / 1000;
      var mx = vw / 2 + Math.sin(t * 6) * P * 2;
      flyDarts(dt);
      if (phase === 'run') {
        while (taps.length && now - taps[0] > 1000) taps.shift();
        var rate = t < 1.8 ? 4 : taps.length;                        // a head start while you find the keys
        var vm = base * (0.86 + 0.065 * Math.min(6, rate));
        var vb = base * Math.min(1.12, 0.6 + t * 0.4);                // the ball gathers speed
        my += vm * dt;
        by += vb * dt;
        if (my - by - R > vh * 0.55) by = my - R - vh * 0.55;         // it never falls too far behind
        sy = Math.max(0, Math.min(maxScroll, my - vh * 0.62));
        window.scrollTo(0, sy);
        if (hint && t > 4) { hint.remove(); hint = null; }
        if (now - frameAt > Math.max(60, 140 - rate * 14)) { frameAt = now; frame = 1 - frame; setMovieArt(cat, frame ? 'runB' : 'runA', P, null, RUN_PAL); }
        if (now - puffAt > 120) { puffAt = now; dustPuff(mx + (Math.random() - 0.5) * cat.w * 0.5, my - sy - P * 2, (Math.random() - 0.5) * 60, -30, 500, P * 4, false); }
        if (t > 2 && now > dartAt) { dartAt = now + 650 + Math.random() * 900; fireDart(mx, my - sy); }
        var gap = my - cat.h - (by + R);
        html.classList.toggle('yarn-rumble', by + R > sy);
        if (gap < vh * 0.12 && !cat.yelped) { cat.yelped = true; popWord(pick(['faster!', 'nope nope nope', 'eek!']), mx, my - sy - cat.h - 14); }
        if (gap > vh * 0.25) cat.yelped = false;
        if (gap <= 0) {                                               // caught: flattened
          phase = 'squish'; at = now;
          cat.pic.classList.add('is-flat');
          popWord('SPLAT!', mx, my - sy - cat.h * 0.3);
          playCatSound(buildThud, 0.5);
        } else if (my >= footerTop + P * 4) {                         // made it: dives into the footer
          phase = 'dive'; at = now;
          cat.pic.classList.add('is-dive');
          var hat = keep(movieSprite('fedora', P, 'yarn-hat', null, RUN_PAL));
          cat.hat = hat; cat.hatX = mx; cat.hatY = footerTop - sy - hat.h * 0.5;   // resting on the footer's edge
          cat.hatFrom = my - sy - cat.h - hat.h * 0.2;
          cat.hatLand = mx + (mx < vw / 2 ? 1 : -1) * (R + hat.w * 0.75);   // clear of the yarn ball
          moveSprite(hat, cat.hatX, cat.hatFrom);
        }
      } else if (phase === 'dive') {
        by += base * 1.1 * dt;
        var stopAt = footerTop - R;
        if (cat.hat) { var hu = Math.min(1, pt / 0.5); moveSprite(cat.hat, cat.hatX + (cat.hatLand - cat.hatX) * hu, hatArcY(pt)); }
        if (by >= stopAt) {
          by = stopAt; phase = 'slam'; at = now;
          playCatSound(buildThud, 0.7);
          html.classList.remove('yarn-rumble');
          html.classList.add('yarn-slam');
          setTimeout(function () { html.classList.remove('yarn-slam'); }, 500);
          for (var i = 0; i < 18; i++) dustPuff(mx + (Math.random() - 0.5) * R * 2, footerTop - sy, (Math.random() - 0.5) * 360, -(Math.random() * 160), 900, P * (5 + Math.random() * 4), true);
        }
      } else if (phase === 'slam') {
        if (cat.hat && !cat.grab) moveSprite(cat.hat, cat.hatLand, hatArcY(pt + 0.5));
        if (pt > 0.9 && !cat.grab) {
          // a little window just above the footer's edge: anything below the edge is hidden, so the paw
          // seems to come up out of the footer and the hat seems to go down into it
          var hatW = cat.hat.w, hatH = cat.hat.h, edge = Math.round(cat.hatY + hatH / 2);
          var box = keep(document.createElement('div'));
          box.className = 'yarn-grab';
          var bw = hatW * 2, bh = hatH * 3;
          box.style.left = Math.round(cat.hatLand - bw / 2) + 'px';
          box.style.top = (edge - bh) + 'px';
          box.style.width = bw + 'px'; box.style.height = bh + 'px';
          document.body.appendChild(box);
          cat.hat.remove();
          var hatIn = movieSprite('fedora', P, 'yarn-grab-hat', null, RUN_PAL);
          box.appendChild(hatIn);
          var arm = document.createElement('div');                    // paw with its arm, pointing up
          arm.className = 'yarn-arm';
          var pw = 13 * P;
          arm.style.width = pw + 'px'; arm.style.height = (pw + bh) + 'px';
          var pawPic = artDiv('paw', P, 'yarn-arm-paw');
          arm.appendChild(pawPic);
          box.appendChild(arm);
          cat.grab = { box: box, hat: hatIn, arm: arm, bh: bh, bw: bw, hatH: hatH, pw: pw, t0: now, said: false };
        }
        if (cat.grab) {
          var gb = cat.grab, gt = (now - gb.t0) / 1000;
          var snap = function (v) { return Math.round(v / P) * P; };
          var ease = function (u) { return 1 - (1 - u) * (1 - u); };
          var armTop, sink = 0, wig = 0;
          var reach = gb.bh - gb.hatH * 0.35 - gb.pw * 0.55;          // paw level with the brim
          if (gt < 0.35) armTop = gb.bh + (reach - gb.bh) * ease(gt / 0.35);
          else armTop = reach;
          if (gt >= 0.35 && gt < 0.65) wig = (Math.floor(gt * 20) % 2 ? 1 : -1) * P;   // a tug
          if (gt >= 0.65) sink = (gb.hatH + gb.pw) * Math.min(1, Math.pow((gt - 0.65) / 0.4, 2));
          var armX = gb.bw / 2 + gb.hat.w / 2 - gb.pw * 0.55;         // at the end of the brim, beside the hat
          gb.arm.style.transform = 'translate(' + Math.round(armX + wig) + 'px,' + snap(armTop + sink) + 'px)';
          gb.hat.style.transform = 'translate(' + Math.round(gb.bw / 2 - gb.hat.w / 2 + wig) + 'px,' + snap(gb.bh - gb.hatH + sink) + 'px)';
          if (gt >= 0.65 && !gb.said) {
            gb.said = true;
            popWord('phew!', cat.hatLand, cat.hatY - cat.h * 0.4);
            playSample('chirp', 0.7);
          }
          if (gt > 1.2 && !gb.done) {
            gb.done = true;
            gb.box.remove();
            foundEgg('yarn');
            keep(movieCard('ESCAPED!', 'the yarn of doom never stood a chance', tapsTotal + ' taps'));
            html.classList.remove('sea-ride');
          }
        }
        if (pt > 5.5) { finish(); return; }
      } else if (phase === 'squish') {
        by += base * 1.2 * dt;                                        // the ball rolls on over him and away
        if (pt > 1.4 && !cat.peeled) { cat.peeled = true; cat.pic.classList.remove('is-flat'); cat.pic.classList.add('is-peel'); popWord("...I'm ok", mx, my - sy - cat.h - 14); }
        if (pt > 2.2 && !cat.carded) { cat.carded = true; keep(movieCard('FLATTENED!', 'mash faster next time', tapsTotal + ' taps')); html.classList.remove('sea-ride', 'yarn-rumble'); }
        if (pt > 5.5) { finish(); return; }
      }
      // the yarn rolls toward you: its strands scroll down the face (in whole pixels), and it bobs
      if (phase !== 'slam') roll += base * 1.1 * dt * 0.8;
      ball.pic.style.backgroundPosition = (Math.round(Math.sin(t * 2) * 2) * BP) + 'px ' + (Math.round(roll / BP) * BP) + 'px';
      moveSprite(cat, mx, my - sy - cat.h / 2);
      moveSprite(ball, mx, by - sy + (phase === 'slam' ? 0 : Math.abs(Math.sin(t * 9)) * -BP));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  var yarnTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    yarnTyped = (yarnTyped + e.key.toLowerCase()).slice(-6);
    if (yarnTyped === 'fedora') { yarnTyped = ''; yarnChase(); }
  });
  (function () {                                                      // phones: tap the footer's text 3 times
    var ft = document.querySelector('.last-block p') || document.querySelector('.last-block');
    if (!ft) return;
    var taps = [];
    ft.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      var n = performance.now(); taps.push(n);
      while (taps.length && n - taps[0] > 1200) taps.shift();
      if (taps.length >= 3) { taps = []; yarnChase(); }
    });
  })();
  if (hashHas('fedora')) setTimeout(yarnChase, 1000);

  // --- Cat Burglar (a nod to a certain wire-dangling vault heist): type "heist", or on a phone tap
  // the four corners of the screen in order (top left, top right, bottom right, bottom left). The
  // screen goes dark; Mookie in a black catsuit and night-vision goggles hangs from a wire above red
  // laser beams (fixed with gaps, sweeping, sliding gaps, blinking, swinging). A golden fish sits on
  // a pedestal at the bottom. Steer left/right; hold (mouse, finger or space) to lower him, let go to
  // stop. Touch a beam: the alarm goes and he's yanked back up. Three alarms: BUSTED. Grab the fish:
  // the lasers die and he's winched out with it. A bead of sweat drips when he's cutting it close.
  var heistOn = false;
  function heist() {
    if (heistOn || !claimMookie('heist')) return;
    if (boxEl && boxState !== 'filling') hideBox();                 // the cardboard box gets out of the way
    heistOn = true;
    var vw = window.innerWidth, vh = window.innerHeight, P = artPx();
    var HP = 2;                                                       // small, so he fits between the beams
    var made = [];
    var keep = function (n) { made.push(n); return n; };
    try { if (document.fonts) document.fonts.load('20px "Press Start 2P"'); } catch (err) {}
    document.documentElement.classList.add('sea-ride');               // (the band pictures step aside)
    var room = keep(document.createElement('div'));
    room.className = 'heist-room';
    document.body.appendChild(room);
    var wire = keep(document.createElement('div'));
    wire.className = 'heist-wire';
    document.body.appendChild(wire);
    var ped = keep(movieSprite('pedestal', P >= 6 ? 3 : 2, 'heist-ped'));
    var pedX = vw / 2, pedY = vh - ped.h / 2 - 6;
    moveSprite(ped, pedX, pedY);
    var fish = keep(movieSprite('goldfish', P >= 6 ? 3 : 2, 'heist-fish'));
    var fishY = pedY - ped.h / 2 - fish.h * 0.15;
    var cat = keep(movieSprite('heistA', HP, 'heist-cat', SEA_ART.diveA, HEIST_PAL));
    cat.pic.style.transform = 'rotate(180deg)';                     // head down, reaching for it
    var cw = cat.w * 0.55, ch = cat.h * 0.9;                         // his hit box
    var mx = vw / 2, my = vh * 0.1, target = vw / 2, holding = false;
    var alarms = 0, phase = 'in', last = performance.now(), at = last, sweatAt = 0;
    var hint = keep(document.createElement('div'));
    hint.className = 'moto-hint is-on';
    hint.innerHTML = (window.matchMedia && matchMedia('(hover: none)').matches) ? 'DRAG TO STEER<br>HOLD TO LOWER' : 'STEER WITH THE MOUSE<br>HOLD THE BUTTON (OR SPACE) TO LOWER';
    document.body.appendChild(hint);
    var lives = keep(document.createElement('div'));
    lives.className = 'ski-hud';
    lives.setAttribute('role', 'status');
    document.body.appendChild(lives);
    var showLives = function () { lives.textContent = 'ALARMS ' + alarms + '/3'; };
    showLives();
    // the beams
    // fair by design: rows at least two of him apart, so there's always somewhere safe to wait
    // between them, and nothing that moves ever reaches into that space
    var top = vh * 0.2, bottom = fishY - fish.h - cat.h * 0.2;
    var rows = Math.max(2, Math.min(4, Math.floor((bottom - top) / (cat.h * 2))));
    var spacing = (bottom - top) / rows, freeH = spacing - cat.h;     // the free space between two rows
    var gapW = Math.max(cat.w * 1.7, 72), beams = [];
    var sweepAmp = Math.min(vh * 0.05, freeH * 0.2);
    var swingLen = vw * 0.72, swingAmp = Math.asin(Math.min(0.9, freeH * 0.3 / swingLen));
    var kinds = ['gap', 'sweep', 'slide', 'blink', 'swing'];
    for (var i = 0; i < rows; i++) {
      var k = i === 0 ? 'gap' : kinds[Math.floor(Math.random() * kinds.length)];
      beams.push({ k: k, y: top + spacing * (i + 0.5), gx: vw * (0.25 + Math.random() * 0.5), ph: Math.random() * 6, els: [] });
    }
    var beamEl = function () { var d = keep(document.createElement('div')); d.className = 'heist-beam'; document.body.appendChild(d); return d; };
    beams.forEach(function (b) { b.els = [beamEl(), beamEl()]; });
    var segsOf = function (b, t) {                                    // each beam as line segments, right now
      var y = b.y, gx = b.gx;
      if (b.k === 'sweep') y += Math.sin(t * 1.1 + b.ph) * sweepAmp;
      if (b.k === 'slide') gx = vw / 2 + Math.sin(t * 0.8 + b.ph) * vw * 0.3;
      if (b.k === 'blink' && (t + b.ph) % 2.6 > 1.4) return [];         // off for 1.2s: time to slip through
      if (b.k === 'swing') {                                          // a beam swinging from one wall
        var a = Math.sin(t * 0.9 + b.ph) * swingAmp, fromLeft = b.ph > 3;
        var x0 = fromLeft ? 0 : vw, len = swingLen;
        return [[x0, y, x0 + (fromLeft ? 1 : -1) * Math.cos(a) * len, y + Math.sin(a) * len]];
      }
      if (b.k === 'blink') return [[0, y, vw, y]];
      return [[0, y, gx - gapW / 2, y], [gx + gapW / 2, y, vw, y]];
    };
    // does this beam touch him? Checked against his actual pixels (head down, so the art is read
    // upside down and back to front), not a box: the old box missed his arms and tail and caught
    // empty air beside his ears.
    var artRows = SEA_ART.diveA, artW = artRows[0].length, artH = artRows.length;
    var solidAt = function (px, py) {
      var col = Math.floor((px - (mx - cat.w / 2)) / HP), row = Math.floor((py - (my - cat.h / 2)) / HP);
      if (col < 0 || row < 0 || col >= artW || row >= artH) return false;
      return artRows[artH - 1 - row].charAt(artW - 1 - col) !== '.';
    };
    var hits = function (s) {
      var x0 = mx - cat.w / 2 - 2, x1 = mx + cat.w / 2 + 2, y0 = my - cat.h / 2 - 2, y1 = my + cat.h / 2 + 2;
      if (Math.max(s[0], s[2]) < x0 || Math.min(s[0], s[2]) > x1 || Math.max(s[1], s[3]) < y0 || Math.min(s[1], s[3]) > y1) return false;
      var n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 1.5);
      for (var j = 0; j <= n; j++) {
        var px = s[0] + (s[2] - s[0]) * j / n, py = s[1] + (s[3] - s[1]) * j / n;
        if (px < x0 || px > x1 || py < y0 || py > y1) continue;
        if (solidAt(px, py - 1) || solidAt(px, py) || solidAt(px, py + 1)) return true;   // the beam is 3px thick
      }
      return false;
    };
    var closeTo = function (s) {
      var n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 8);
      for (var j = 0; j <= n; j++) {
        var px = s[0] + (s[2] - s[0]) * j / n, py = s[1] + (s[3] - s[1]) * j / n;
        if (Math.abs(px - mx) < cw / 2 + 16 && Math.abs(py - my) < ch / 2 + 16) return true;
      }
      return false;
    };
    // pointer events, not mouse ones: holding the button down to lower him used to stop the mouse
    // moves arriving, so you couldn't steer while lowering
    var onMove = function (e) { target = e.clientX; };
    var onTouch = function (e) { if (e.touches.length) target = e.touches[0].clientX; };
    var onDown = function (e) { e.preventDefault(); e.stopPropagation(); holding = true; if (e.clientX !== undefined) target = e.clientX; };
    var onUp = function (e) { holding = false; };
    var onKey = function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') { if (e.type === 'keydown') { phase = 'out'; at = performance.now(); } return; }
      if (e.key !== ' ' && e.key !== 'ArrowDown' && e.key !== 's' && e.key !== 'S') return;
      e.preventDefault(); e.stopImmediatePropagation();
      holding = e.type === 'keydown';
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('touchmove', onTouch, { passive: true });
    room.addEventListener('pointerdown', onDown);
    room.addEventListener('click', function (e) { e.stopPropagation(); });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    var siren = function () {
      playCatSound(function (ctx, out, t0) {                          // a quiet two-tone wail
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square';
        for (var w = 0; w < 4; w++) { o.frequency.setValueAtTime(760, t0 + w * 0.4); o.frequency.setValueAtTime(560, t0 + w * 0.4 + 0.2); }
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03);
        g.gain.setValueAtTime(0.25, t0 + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 1.65);
      }, 0.12);
    };
    var finish = function () {
      made.forEach(function (n) { n.remove(); });
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('touchmove', onTouch);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      document.documentElement.classList.remove('sea-ride');
      heistOn = false;
      releaseMookie('heist');
    };
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var t = now / 1000, pt = (now - at) / 1000;
      var live = phase === 'play';
      if (phase === 'in') {                                           // lowered in from the ceiling
        my = -cat.h + Math.min(1, pt / 0.8) * (vh * 0.1 + cat.h);
        if (pt > 0.8) { phase = 'play'; at = now; }
      } else if (phase === 'play') {
        if (hint && pt > 4) { hint.remove(); hint = null; }
        mx += (target - mx) * Math.min(1, dt * 6);
        mx = Math.max(cw, Math.min(vw - cw, mx));
        if (holding) my = Math.min(fishY, my + vh * 0.16 * dt);
        if (Math.abs(mx - pedX) < fish.w * 0.6 && my + ch / 2 >= fishY - fish.h * 0.3) {   // got it!
          phase = 'win'; at = now;
          popWord('got it!', mx, my - ch);
          playSample('chirp', 0.8);
          room.classList.add('is-clear');
        }
      } else if (phase === 'alarm') {
        my -= vh * 1.2 * dt;                                         // yanked back up
        if (my <= vh * 0.1) {
          my = vh * 0.1;
          room.classList.remove('is-alarm');
          if (alarms >= 3) {
            phase = 'busted'; at = now;
            room.classList.add('is-busted');
            keep(movieCard('BUSTED!', 'the cat burglar was caught red-pawed', '3 alarms'));
          } else { phase = 'play'; at = now; }
        }
      } else if (phase === 'win') {
        my -= vh * 0.9 * dt;                                         // winched out, fish and all
        if (my < -cat.h && !cat.done) {
          cat.done = true;
          foundEgg('heist');
          keep(movieCard('HEIST COMPLETE', 'one golden fish, liberated', alarms ? alarms + (alarms > 1 ? ' alarms' : ' alarm') + ' tripped' : 'not a single alarm. smooth.'));
        }
        if (pt > 5.5) { finish(); return; }
      } else if (phase === 'busted' || phase === 'out') {
        my -= vh * 0.9 * dt;
        if (pt > (phase === 'out' ? 1 : 4.5)) { finish(); return; }
      }
      // the beams: drawn each frame, checked while you're playing
      var close = false;
      beams.forEach(function (b) {
        var segs = phase === 'win' || phase === 'busted' || phase === 'out' ? [] : segsOf(b, t);
        b.els.forEach(function (el, j) {
          var s = segs[j];
          if (!s) { el.style.display = 'none'; return; }
          el.style.display = '';
          var len = Math.hypot(s[2] - s[0], s[3] - s[1]), a = Math.atan2(s[3] - s[1], s[2] - s[0]);
          el.style.width = Math.round(len) + 'px';
          el.style.transform = 'translate(' + Math.round(s[0]) + 'px,' + Math.round(s[1] - 1) + 'px) rotate(' + a.toFixed(3) + 'rad)';
        });
        if (live) segs.forEach(function (s) {
          if (phase === 'play' && hits(s)) {
            phase = 'alarm'; at = now; alarms++; showLives();
            room.classList.add('is-alarm');
            popWord(pick(['WEE-OO WEE-OO', 'ALARM!', 'abort! abort!']), vw / 2, vh * 0.2);
            siren();
          } else if (closeTo(s)) close = true;
        });
      });
      if (close && phase === 'play' && now - sweatAt > 2200) {        // a bead of cat sweat
        sweatAt = now;
        var d = keep(document.createElement('div'));
        d.className = 'heist-sweat';
        d.style.left = Math.round(mx - 2) + 'px';
        d.style.top = Math.round(my + ch * 0.3) + 'px';
        document.body.appendChild(d);
        setTimeout(function () { d.remove(); }, 900);
      }
      moveSprite(cat, mx, my);
      if (phase === 'win') moveSprite(fish, mx, my + ch * 0.55);
      else moveSprite(fish, pedX, fishY);
      wire.style.height = Math.max(0, Math.round(my - cat.h / 2 + 2)) + 'px';             // down to his feet
      wire.style.transform = 'translateX(' + Math.round(mx) + 'px)';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  var heistTyped = '';
  window.addEventListener('keydown', function (e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || inputish(e.target)) return;
    heistTyped = (heistTyped + e.key.toLowerCase()).slice(-5);
    if (heistTyped === 'heist') { heistTyped = ''; heist(); }
  });
  (function () {                                                      // phones: tap the four corners in order
    var seq = [], order = ['tl', 'tr', 'br', 'bl'];
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      // generous corners: on phones the browser's own bars cover the very edges
      var x = e.touches[0].clientX, y = e.touches[0].clientY, W = window.innerWidth, H = window.innerHeight, m = Math.min(140, W * 0.28);
      var c = (y < m ? 't' : y > H - m ? 'b' : '') + (x < m ? 'l' : x > W - m ? 'r' : '');
      var now = performance.now();
      if (c.length !== 2) return;
      if (seq.length && now - seq[seq.length - 1].t > 4000) seq = [];
      if (c !== order[seq.length]) seq = c === 'tl' ? [] : seq.slice(0, 0);
      if (c === order[seq.length]) seq.push({ c: c, t: now });
      if (seq.length === 4) { seq = []; heist(); }
    }, { passive: true });
  })();
  if (hashHas('heist')) setTimeout(heist, 1000);

  // Fun: when you switch to another tab, the tab's title tries to get you back.
  var homeTitle = document.title;
  var awayTitles = ['the cats miss you', 'come back... \uD83D\uDC08', 'Mookie is watching', 'psst. the cat is lonely'];
  document.addEventListener('visibilitychange', function () {
    document.title = document.hidden ? awayTitles[Math.floor(Math.random() * awayTitles.length)] : homeTitle;
  });

  // Fun: at the very end of the page a cat peeks up out of the black footer. It rises when the
  // footer comes into view and ducks back down when you leave, so it pops up again each time.
  var footerEl = document.querySelector('.last-block');
  if (footerEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      footerEl.classList.toggle('is-peeking', entries[0].isIntersecting);
    }, { threshold: 0.6 }).observe(footerEl);
  }

  // Tuck the swap button away while the black footer is on screen, so it never covers the
  // "scroll" link and the footer can stay short.
  var swapControls = document.getElementById('swap-controls');
  var footer = document.querySelector('.last-block');
  if (swapControls && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      swapControls.classList.toggle('is-tucked', entries[0].isIntersecting);
    }).observe(footer);
  }

  // 4. "scroll" link: glide to the top, then all the way back down
  var scrollRun = 0; // bumped to cancel a run in progress

  function glideTo(targetY, duration, run, done) {
    var startY = window.pageYOffset;
    var change = targetY - startY;
    var startTime = null;
    function step(now) {
      if (run !== scrollRun) return; // cancelled
      if (startTime === null) startTime = now;
      var progress = Math.min((now - startTime) / duration, 1);
      var eased = 0.5 - Math.cos(progress * Math.PI) / 2;
      window.scrollTo(0, startY + change * eased);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else if (done) {
        done();
      }
    }
    requestAnimationFrame(step);
  }

  // If the visitor scrolls or taps while it's gliding, let them take over
  ['wheel', 'touchstart', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, function () { scrollRun++; }, { passive: true });
  });

  Array.prototype.forEach.call(document.querySelectorAll('a[href="#top"]'), function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      scrollRun++;
      foundEgg('scrollmaster');
      if (reduceMotion) {
        window.scrollTo(0, 0);
        return;
      }
      var run = scrollRun;
      glideTo(0, 3000, run, function () {
        var bottom = document.documentElement.scrollHeight - window.innerHeight;
        glideTo(bottom, 6000, run);
      });
    });
  });
}());
