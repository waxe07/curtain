/**
 * Telegram for iOS with a curtain: pull the name in the title bar down, and frosted glass covers the conversation.
 * Hold a finger on the glass, and only the message under it can be read.
 *
 * Two fingers on the history already select messages (ChatHistoryListSelectionRecognizer), so the curtain hangs on the title:
 * ChatTitleView has only a tap and a long press.
 */
import { CHAT } from './chat';
import { Curtain } from './curtain';
import { FLOOR, H, W, type Feed } from './feed';
import { settled } from './glass';
import { ICONS } from './icons';
import { clamp, Tracker } from './motion';
import { backButton, chatScreen, el, title } from './screen';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!;
const HOLD = 0.1;                // a finger that stays this long reads, a finger that leaves sooner scrolls
const ABOVE = 26;                // the window aims a little higher than the finger, otherwise the finger covers the text
const PEEK = 1.3;                // a tap opens the message for a moment

let clock = 0, feed: Feed, curtain: Curtain, peek = 0;

async function start() {
  await document.fonts?.ready;
  feed = chatScreen(phone);
  const name = title(phone);
  curtain = new Curtain(phone, name.node, name.wide, feed);
  backButton(phone);
  el('island', phone); el('clock', phone, '9:41'); el('system', phone, ICONS.system);
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __scene: { feed, curtain, chat: CHAT, get running() { return running; } }, __ready: true });
}

function frame(dt: number) {
  clock += dt;
  if (grab?.kind === 'wait' && clock - grab.since >= HOLD) { grab.kind = 'read'; curtain.look(grab.at[0], grab.at[1] - ABOVE); navigator.vibrate?.(6); }
  if (grab?.kind === 'read') follow(grab, dt);
  if (peek && clock > peek) { peek = 0; curtain.shut(); }
  feed.scroll.step(dt);
  if (curtain.step(dt) && grab?.kind === 'read') navigator.vibrate?.(4);
  feed.draw(); curtain.draw();
}
/** A finger that reads near the end of the glass moves the history, so a long conversation can be read in one touch. */
function follow(g: Grab, dt: number) {
  const y = g.at[1], low = curtain.bottom - 84;
  const push = y < 178 && y < g.y - 12 ? y - 178 : y > low && y > g.y + 12 ? y - low : 0;
  if (push) feed.scroll.place(clamp(feed.scroll.value + push * 7 * dt, 0, feed.scroll.max));
}

// ---------- gestures ----------
type Grab = { kind: 'edge' | 'wait' | 'read' | 'scroll' | 'idle'; x: number; y: number; at: [number, number]; since: number; base: number; track: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e), low = curtain.bottom;
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'idle', x, y, at: [x, y], since: clock, base: curtain.drop.value, track: new Tracker() };
    grab.track.reset(y, performance.now());
    if (curtain.covers ? y > low - 46 && y < low + 12 : y > 56 && y < 116 && x > 74 && x < W - 74) { grab.kind = 'edge'; curtain.press.to(1); }
    else if (y > 112 && y < Math.max(FLOOR + 6, low)) {
      grab.kind = 'wait';
      if (y > low || !curtain.covers) { grab.kind = 'scroll'; feed.scroll.grab(); }
    }
    if (peek && grab.kind !== 'idle') { peek = 0; if (grab.kind !== 'wait') curtain.shut(); }
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const g = grab, [x, y] = local(e);
    g.track.push(y, performance.now());
    if (g.kind === 'wait' && Math.hypot(x - g.x, y - g.y) > 8) { g.kind = 'scroll'; curtain.shut(); feed.scroll.grab(); }
    if (g.kind === 'edge') curtain.drag(g.base + y - g.y);
    else if (g.kind === 'scroll') feed.scroll.drag(g.at[1] - y);
    else if (g.kind === 'read') curtain.look(x, y - ABOVE);
    g.at = [x, y];
    wake();
  });
  const finish = () => {
    if (!grab) return;
    const g = grab, speed = g.track.velocity(performance.now());
    grab = undefined;
    curtain.press.to(0);
    if (g.kind === 'edge') curtain.release(speed);
    if (g.kind === 'scroll') feed.scroll.release(-speed);
    if (g.kind === 'read') curtain.shut();
    if (g.kind === 'wait') { curtain.look(g.x, g.y - ABOVE); peek = clock + PEEK; }
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !curtain) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || peek || !curtain.resting || !feed.scroll.resting) requestAnimationFrame(loop); else running = false;
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, bare = new URLSearchParams(location.search).has('bare');
  const wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
