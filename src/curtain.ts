/**
 * The curtain: frosted glass that unrolls from the title bar over the conversation.
 *
 * Three layers. The cloth is a plain backdrop blur with a clip, so it costs the same at any height. The edge is the glass of the title itself:
 * it stretches to the full width and goes down with the finger. The window is a hole in the cloth with a rim of clear glass around it.
 */
import { H, W, type Feed, type Item } from './feed';
import { Glass } from './glass';
import { roundLoop, toPath, type Shape } from './liquid';
import { clamp, lerp, part, rubber, smooth, Spring } from './motion';
import { el, move, PANEL } from './screen';

const TITLE = { y: 64, h: 44 };
const FULL = 690;                                 // how far the edge goes: from the title to the input field
const OVER = 30;                                         // the edge runs off the sides of the screen
const EDGE_GLASS = { bezel: 18, thickness: 26 };
const FROST = 16;
const TRACK = { stiffness: 6168, damping: 133 };         // follows the finger
const FALL = { stiffness: 95, damping: 17.6 }, ROLL = { stiffness: 150, damping: 23 };
const LINES = 82;                                        // a long message opens three lines at a time
const PAD = { x: 6, y: 4 };                              // clear glass around the bubble

/** Sides of the window. The side that has to reach further goes first, the opposite one catches up: the drop stretches and gathers. */
const REACH = { stiffness: 460, damping: 37 }, GATHER = { stiffness: 190, damping: 25.5 }, CLOSE = { stiffness: 420, damping: 41 };
type Side = 'l' | 'r' | 't' | 'b';

export class Curtain {
  /** How far the edge is from the title, px. */
  readonly drop = new Spring(0, FALL);
  private readonly wide = new Spring(0, { stiffness: 330, damping: 29 });
  readonly press = new Spring(0, { stiffness: 620, damping: 34 });
  /** 0 - the window is closed. */
  readonly open = new Spring(0, REACH);
  private sides: Record<Side, Spring> = { l: new Spring(0), r: new Spring(0), t: new Spring(0), b: new Spring(0) };
  private at = { x: 0, y: 0 };
  item?: Item;

  private cloth: HTMLElement; private seam: SVGPathElement; private edge: Glass; private lens: Glass; private grip: HTMLElement;

  constructor(parent: Element, private name: HTMLElement, private width: number, private feed: Feed) {
    this.drop.unit = 100;
    for (const s of Object.values(this.sides)) s.unit = 100;
    this.cloth = el('cloth', parent);
    const art = el('seam', parent, `<svg width="${W}" height="${H}"><path fill="none" stroke="#fff" stroke-opacity=".16"/></svg>`);
    this.seam = art.querySelector('path')!;
    this.lens = new Glass(parent, { bezel: 8, thickness: 8, detail: 2, saturate: 1.05, shadow: 0.34, rim: 1.35, side: 0.4, ring: true });
    this.edge = new Glass(parent, { ...PANEL, peak: EDGE_GLASS });
    this.grip = el('grip', parent);
    parent.append(name);
  }

  /** The lower edge on the screen. */
  get bottom() { return TITLE.y + TITLE.h + this.drop.value; }
  get covers() { return this.drop.value > 30; }
  get resting() { return [this.drop, this.wide, this.press, this.open, ...Object.values(this.sides)].every((s) => s.resting); }

  // ---------- the edge ----------
  drag(way: number) { this.drop.to(way < 0 ? rubber(way, 60) : way > FULL ? FULL + rubber(way - FULL, 90) : way, TRACK); }
  release(velocity: number) {
    const at = this.drop.value, down = velocity > 260 || (velocity > -260 && at > FULL * 0.8), up = velocity < -260 || at < 90;
    this.drop.velocity = velocity;
    if (down) this.drop.to(FULL, FALL); else if (up) this.drop.to(0, ROLL); else this.drop.to(at, FALL);   // anywhere else it stays where it was left
  }

  // ---------- the window ----------
  /** Opens at the finger, or moves there if it is already open. */
  look(x: number, y: number) {
    this.at = { x, y };
    if (this.open.target !== 1) {
      if (this.open.value < 0.02) { const s = this.sides; s.l.set(x - 15); s.r.set(x + 15); s.t.set(y - 15); s.b.set(y + 15); this.open.set(0); }
      this.open.to(1, REACH);
      this.item = undefined;
    }
  }
  shut() { this.open.to(0, CLOSE); this.item = undefined; }
  /** The message moves under a finger that stands still, so the target is found again in every frame. */
  private aim() {
    const { x, y } = this.at, s = this.sides, go = (k: Side, to: number, out: number) => s[k].to(to, !this.open.target ? CLOSE : (to - s[k].value) * out > 0 ? REACH : GATHER);
    if (!this.open.target) { go('l', x - 9, -1); go('r', x + 9, 1); go('t', y - 9, -1); go('b', y + 9, 1); return false; }
    const it = this.feed.at(y), last = this.item, top = this.feed.screenY(it.y);
    let a = top, b = top + it.h;
    if (!it.m.photo && it.h > LINES + 20) { a = clamp(y - LINES / 2, a, b - LINES); b = a + LINES; }
    this.item = it;
    go('l', it.x - PAD.x, -1); go('r', it.x + it.w + PAD.x, 1);
    go('t', Math.max(a - PAD.y, 100), -1); go('b', Math.min(b + PAD.y, this.bottom - 44), 1);
    return !!last && last !== it;
  }

  /** Returns true when the window has moved to another message. */
  step(dt: number) {
    this.drop.step(dt);
    this.wide.to(smooth(part(this.drop.value, 4, 118))); this.wide.step(dt);
    this.press.step(dt); this.open.step(dt);
    if (this.open.target && this.bottom < 180) this.shut();
    const moved = this.open.value > 0.001 || this.open.target ? this.aim() : false;
    for (const s of Object.values(this.sides)) s.step(dt);
    this.feed.lift = 42 * smooth(part(this.drop.value, FULL - 120, FULL));
    return moved;
  }

  draw() {
    const d = this.drop.value, k = clamp(this.wide.value, 0, 1.2), on = clamp(d / 26), h = TITLE.h - 4 * k + 3 * this.press.value;
    const w = lerp(this.width, W + 2 * OVER, k), x = (W - w) / 2, y = this.bottom - TITLE.h / 2 - 2 * k;
    this.edge.turn(lerp(PANEL.blur, 0.9, clamp(k)), `rgb(${lerp(72, 150, clamp(k)).toFixed(0)} ${lerp(72, 150, clamp(k)).toFixed(0)} ${lerp(72, 156, clamp(k)).toFixed(0)} / ${lerp(0.5, 0.1, clamp(k)).toFixed(3)})`,
      { bezel: lerp(PANEL.bezel, EDGE_GLASS.bezel, clamp(k)), thickness: lerp(PANEL.thickness, EDGE_GLASS.thickness, clamp(k)) });
    this.edge.setShape({ x, y: y - h / 2, w, h, r: h / 2 });

    const hole = this.window();
    this.cloth.style.visibility = on > 0 ? '' : 'hidden';
    if (on > 0) {
      const top = lerp(TITLE.y, -OVER, k), r = Math.min(lerp(22, 40, k), Math.max(0, y - top)), f = (n: number) => n.toFixed(2);
      // At first the cloth hides its end behind the round glass, later it ends exactly where the glass begins.
      const x = (W - w) / 2, right = x + w, end = lerp(y, y - h / 2 + 0.7, smooth(k)), outline = `M${f(x)} ${f(end)}V${f(top + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(top)}H${f(right - r)}A${f(r)} ${f(r)} 0 0 1 ${f(right)} ${f(top + r)}V${f(end)}Z`;
      this.cloth.style.clipPath = `path(evenodd,"${outline}${hole ? toPath(roundLoop(hole)) : ''}")`;
      const blur = `blur(${lerp(5, FROST, part(d, 0, 110)).toFixed(2)}px) saturate(1.5) brightness(1.04)`;
      this.cloth.style.backdropFilter = blur; this.cloth.style.setProperty('-webkit-backdrop-filter', blur);
      this.cloth.style.opacity = on.toFixed(3);
      this.seam.setAttribute('d', outline); this.seam.style.opacity = (on * (1 - clamp(k))).toFixed(3);
    } else this.seam.style.opacity = '0';
    if (hole) this.lens.setShape(hole);
    this.lens.fade(hole ? part(this.open.value, 0, 0.3) : 0);

    const hidden = part(d, 6, 70);
    this.name.style.filter = hidden > 0.01 ? `blur(${(9 * hidden).toFixed(2)}px)` : '';
    this.name.style.opacity = (1 - 0.45 * hidden).toFixed(3);
    move(this.grip, W / 2 - 18, y - 2.5);
    this.grip.style.opacity = (0.6 * part(d, 30, 90)).toFixed(3);
  }
  private window(): Shape | undefined {
    if (this.open.value < 0.004) return;
    const { l, r, t, b } = this.sides, w = Math.max(6, r.value - l.value), h = Math.max(6, b.value - t.value);
    return { x: (l.value + r.value - w) / 2, y: (t.value + b.value - h) / 2, w, h, r: Math.min(20, h / 2, w / 2) };
  }
}
