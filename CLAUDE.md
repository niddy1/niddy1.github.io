# Ian Andreu portfolio: notes for Claude

Static GitHub Pages site (ianandreu.com), vanilla HTML/CSS/JS, no build step. Push to `master` to deploy.
Ian is not a web developer anymore and isn't looking for work. The site is for fun: playful, a bit silly.

## Working with Ian
- Plain-language reports. Explain hidden features and how to trigger them.
- I can't hear audio. Say so honestly and let him judge sounds.
- Client project links stay exactly as they are. Nothing is saved between visits: a refresh resets all state.
- Check in a browser (Playwright is installed) before saying something works. Test at desktop and ~390px wide.
- Commit and push when a piece is done. Commit messages end with the attribution trailers from the session reminder.

## Layout
- `index.html`: the page. Bands (`.blocks`) repeat down the page; `#loop` holds them. Hidden elements for effects:
  `#mookie` (blessing), `#runner`, `#bird`, `#laser`, `#chaser`, `#commando`. Project hover text is in `.description` (`#desc-N`).
- `css/styles.css`: all styles. Fonts: Righteous (site), Caveat (easter-egg notepad), from Google Fonts.
- `javascripts/scripts.js`: one IIFE with everything (bands/colours, easter eggs, notepad).
- `css/images/`: band cat frames (`1-16.webp`), `mookie.webp`, sprite sheets `runner.png`, `bird.png`, `chaser.png`, `commando.png`.
- `sounds/`: Mookie's real recordings (`mookie-meow.mp3`, `mookie-purr.mp3`, `mookie-chirp.mp3`). The hiss is synthesized. `applause.mp3` (Pixabay "applause cheer" by driken5482, trimmed to 5s, mono 96k) plays when the plane lands; it loads only at takeoff. Ian found synthesized claps sounded like static: use real recordings for things like that.
- `blackjack2/`: separate page, "Blackjack 2" (a polished rebuild of Ian's 2015 game, with roast notes). Has its own `js/engine.js` (rules), `js/app.js`, `js/roasts.js`.
- Ian's original blackjack lives in a different repo (`niddy1/Blackjack`, branch `gh-pages`, served at /blackjack). It is a relic: only change is one fancy "the REAL one" chip linking to /blackjack2/. Leave the rest alone.

## Easter eggs (the notepad lists 25; names are the visitor-facing list, triggers are secret)
| Name on the list | How it's triggered |
|---|---|
| Konami Code | up up down down left right left right B A: Commando Mookie runs across the bottom firing a 5-way spread |
| Fly By | a bird flies across: press and hold anywhere 2 seconds, or a random fly-by 60-150s after load (40% chance) |
| You chirping at me?? | bird nearby while the running cat is out: he stops and chirps |
| Marathon Man | running cat crosses the screen 3 times in one run (hold the right arrow) |
| The Blessing | click empty space 10 times: Mookie blesses you. Ignores clicks for the first 1.5s |
| Purr Factory | pet the footer cat 10 times: rain of cat faces |
| Fricken Laser Beams | Shift + hold the mouse (or finger held 4s): red laser dot, top-down Mookie chases it |
| Taste the Rainbow | change colours 10 times (button or space; the Konami party's automatic swaps don't count): pixel rainbow, then candy rain. Notepad waits until it's gone |
| Kraven the Hunter | Commando pellets hit the bird: he caws, freezes, falls |
| Hissy Fit | the footer cat hisses (running cat meets him) |
| Bop | running cat jumps over the footer cat (up arrow). Any jump within ~1.3 cat-lengths of the footer cat counts; on the ground he only does the startled hop + hiss when right up close (0.3 cat-lengths) |
| Scroll Master | click the "scroll" link in the footer |
| Gravity Check | rest the mouse on a band's words 3s (or tap them 4 times): a pixel paw pokes them twice, swats them off; they bounce along the bottom, then pop back |
| Cat Nap | no input for 60s: Mookie walks in bottom-left, curls up, Zs float. Crossed off when any input wakes him (chirp, trots off) |
| If I Fits, I Sits | a cardboard box slides up bottom-left (first 25-50s after load, then every 90-180s, stays 30s). Click it: Mookie runs in, hops inside, box wiggles |
| Keyboard Cat | mash 10+ keys (4+ different) within ~1.2s: Mookie strolls along the bottom with gibberish typing out behind him, sits on the keys halfway, letters fall off after |
| Surf's Up | wave the mouse quickly back and forth (6 direction changes in ~1.6s), swipe back and forth on a phone (4), or type "surf": pixel sea rises (canvas `.sea`), a breaking wave rolls across, Mookie rides its face on a board (`ART.board` + runner standing frame), aerial 360 halfway ("cowabunga!"), tide goes out. `#surf` to test |
| Roomba Rider | double-click the "floor" (bottom fifth of the screen; then a minute's rest), or a random visit (40% chance, first 2-4 min in, then every 5-8 min): a pixel robot vacuum with an unimpressed loafing Mookie bumbles along the bottom, bonks the right edge, turns, leaves. The outer `.roomba` only moves; `.roomba-pic` inside does the flip and bonk wobble. `#roomba` |
| Hide and Seek | always on: Mookie's ears and eyes peek over the line between two bands somewhere from band 6 down (sits at the bottom of the band above, because phones clip anything poking out of a band). Click him: he pops out ("mrrp! found me") and runs off, then hides somewhere new 25-45s later. Ducks while Mookie is busy elsewhere |
| Treat Yo Self | shake the phone, or type "treat(s)": pixel treats rain and scatter, Mookie eats them left to right ("crunch", "nom"), chirps, leaves. iPhones need motion permission, asked on the first pet of the footer cat. `#treats` |
| Nose Print | mouse resting 4s in the middle of the screen (not on band words: that's Gravity Check), or a two-finger tap: a giant pixel Mookie face rises and presses on the glass (`squish`: nose flattened wide, eyes squeezed to ^ ^), dithered pixel fog from his breath, one big lick (wide flat tongue pressed up the glass, no flicking: Ian found a flick/blep weird), then he sinks away; the fog and a little pixel smudge fade after. Art: `ART.face/squish/tongue/fog/smudge`; whiskers are drawn after the outline so they stay thin. `#face` |
| Stop, Thief! | mouse devices only, first try 50-100s after load then every 2.5-4 min, once the pointer has rested 1s: Mookie grabs the pointer in his mouth (real cursor hidden via `html.cursor-stolen`) and runs off. A faint ghost of the real pointer shows, tied to his mouth by a line. Click him, or win the tug of war (pull away ~7 times: he leans back, shakes, growls "grrr") to get it back. Gives it back by himself after 12s (doesn't count). `#thief` |
| Born to Be Wild | type "vroom" (extra o's = faster, up to 2x), or on a phone hold a finger still ~0.5s then drag sideways 110px (the throttle; direction = drag direction), or press V while the running cat is out (he hops on mid-run via `runnerGoToBox(go, 'moto')`): Mookie in goggles on a pixel motorbike (`ART.motoA/motoB` wheel-spin frames), exhaust puffs, speed lines, a wheelie ("VROOM VROOM!"), a ramp jump (`ART.ramp`), a landing with a skid mark, synthesized engine. Three layers: `.moto` moves, `.moto-flip` faces, `.moto-pic` tilts around the back wheel. `#vroom` |
| Loop-de-Loop | type "fly", or on a phone draw a quick circle with one finger: Mookie in a red biplane (leather cap, goggles, flapping scarf; `ART.planeA/planeB` propeller frames) that YOU fly. Up/down arrows or W/S are a pilot's stick (nose toward his head = up; hold up for a loop); on a phone he steers toward a held finger. Smoke trail shows the loops; auto-rolls upright when flying left; bonks off the ground ("bonk!") but not the top: fly off the top and he curves back into view on a gentle glide; arrows don't scroll the page while flying. Says "loop-de-loop!" on the first loop only, then "wheee!"/"again!"/"meow!" with chirps and meows. Landing: click/tap the plane (Esc also works quietly where the browser lets it through, but isn't advertised: Ian's browser keeps Esc): "coming in to land!", he rolls upright, glides down (steep enough to land on screen; wraps round the edges while approaching), flares level, touches down (a soft thud, dust, and real applause: `sounds/applause.mp3`), then taxis off the side, slowing. Also lands by himself after 45s or 9s untouched. Crossed off only after a full 360 loop. Three layers: `.plane` moves, `.plane-rot` heading, `.plane-pic` roll. `#fly` |
| Black Diamond | type "ski", or tap/click the "Ian Andreu" name at the top 3 times quickly (the visible skis were removed: Ian found them stray-looking): the whole site is the mountain. Page jumps to the top, Mookie (beanie, goggles up, blue jacket, orange skis; `ART.skiL/skiS/skiR`) skis down while the page scrolls under him (~25s; slower while carving). Steers toward the mouse x (finger x on phones) with no momentum: he follows the pointer directly with light smoothing (~0.2s to catch up); the old velocity-based steering carried him the wrong way first, which Ian felt as being "pulled off". A slalom of `SKI_GATES` = 20 gates (pairs of red/blue flags, `.ski-flag`, absolute in the page, evenly spaced, zig-zagged far enough out that going straight scores 0): through a gate = +1 (ding, "+1", tally top-left `.ski-hud`). Tracks on one canvas (`.ski-tracks`, points kept in page terms, fade after 4s). Only an occasional "pow pow!" (no "carve"/"shred"). Bottom: run-out, hockey stop, then the result card (`.ski-result`) and a medal hung on him: `SKI_MEDALS` gold 18+, silver 14-17, bronze 10-13 (gold also gets quiet applause). Crossed off for reaching the bottom. Snow falls while skiing (`startSnow()` returns a stop function). Esc bails where allowed. `#ski` |
- Finale (not on the list): once all 25 are crossed off, the notepad closes, the screen darkens into pixel space (dithered canvas + twinkling stars, `.space`), a pixel rocket launches with Mookie in the porthole, then "Houston, we have a Mookie" flashes in Press Start 2P, then a capsule parachutes down, lands, and Mookie hops out ("I'm home!"). Open the page with `#liftoff` to see it without finding everything. Once it has played, pressing `r` replays it (one at a time; refresh resets this). Art is drawn from strings in `scripts.js` (`ROCKET_ROWS`, `FLAME_FRAMES`).
- 3am zoomies (not on the list): visiting 2-4am local time, Mookie tears back and forth at random heights, 7 passes, once per load. Skipped for reduced-motion.
- Christmas (not on the list): all December, Santa hats on every pixel Mookie (runner sheet re-drawn at load and set as `--runner-sheet`; nap loaf and box cat via `HAT_SPOTS`) and on the blessing nun, plus pixel snow (skipped for reduced-motion).
- Test links, combinable with `+`: `#liftoff`, `#ski`, `#fly`, `#vroom`, `#surf`, `#roomba`, `#treats`, `#face`, `#thief`, `#nap` (4s idle), `#box` (box right away), `#zoomies`, `#xmas`. New art is strings in the "More Mookie" section of `scripts.js` (`ART`, `MOOKIE_PAL`); walkers reuse the runner frames via `.walker`.
- One Mookie at a time: `mookieAct` / `claimMookie(name)` / `releaseMookie(name)` near the top of `scripts.js`. Every trick that shows Mookie (runner, commando, laser chaser, blessing, nap, box, zoomies, keyboard cat, surf, roomba, hide-and-seek pop-out, treats, nose print, thief, moto, plane, ski, finale) claims him first and releases once he's off screen; others can't start meanwhile (blessing fires on the next click once he's free; zoomies retry). Hand-offs: the laser takes over the runner; clicking the box takes over the runner (`runnerGoToBox`: he ignores the arrows and heads for it) or the napper (`nap.divert`). The finale waits for him to be free before it starts. The box shrugs (`.is-nope`) if he's busy with anything else.
- Also: typing "cat" rains cats (doesn't count for Purr Factory); 3 right-arrow taps summon the running cat; tab-title mischief; the footer cat peeks up at the end of the page.
- Notepad: `EGGS` / `EGG_ORDER` / `foundEgg(id)` near the top of `scripts.js`. Add a new egg by adding a name, appending to `EGG_ORDER`, and calling `foundEgg('id')` where it triggers. Crossings queue so they animate one after another.

## Analytics
Google Analytics tag in `index.html` (G-8XMXV3M277). `foundEgg` sends an `easter_egg_found` event with `egg_id`, `egg_name`, `eggs_found` (count so far this visit) and `eggs_total`.
Needs event-scoped custom dimensions (`egg_name`, `eggs_found`) in GA Admin to report on.

## Gotchas learned the hard way
- Individual CSS properties (`translate`, `rotate`, `scale`) apply *outside* `transform`. The bird is positioned with `translate` so `rotate` spins it in place. Never flip/rotate an element that's positioned with `transform: translate(...)` using `scale`/`rotate`: it mirrors/swings its position too (the Roomba vanished and jumped because of this). Put the flip on an inner element.
- Reduced-motion: effects the visitor triggers on purpose still run; only ambient ones (random bird, palette flow) respect it.
- The desc panel opens on hover and on keyboard focus only (`:focus-visible`); a mouse click leaves focus on the link and used to leave the panel stuck.
- Page scrolls horizontally slightly on the original blackjack; not ours to fix.
- GitHub Pages can take a minute or two to update, and browsers cache: hard refresh to see changes.
