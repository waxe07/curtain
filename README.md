# Curtain: read a chat when somebody sits next to you

Pull the name in the title bar down, and frosted glass covers the conversation. Hold a finger on the glass, and only the message
under it can be read.

[![The curtain is pulled down, one message is read through it, the photo is opened](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

On a train or in a queue the whole chat is open to everybody around, and people either put the phone away or read with a hand over
the screen. Shades for the whole phone exist (BlackBerry had one in 2017), but they know nothing about the chat: they leave a slit that
you have to move and resize. Here the chat knows where every message is, so one touch opens exactly one message.

* **Pull the name down.** Its glass stretches to the full width and goes after the finger. Let go half way, and the curtain stays there.
* **Hold a message** to read it. The window takes the shape of the bubble. Slide the finger, and it flows to the next one.
* **A long message** opens three lines at a time. A tap opens a message for a moment.
* **A quick swipe** still scrolls. If the finger that reads comes to the end of the glass, the history moves by itself.
* **Push the lower edge up**, and the chat is open again.

The name and the photo in the title bar are covered too. "Back" and the input field work as usual.

## Try it

Download [prototype.html](prototype.html) and open it in Chrome or Edge, on a computer or on Android. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/curtain.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| The gesture | `ChatTitleView` listens only to a tap and a long press, so a pull down is free. Two fingers on the history are not: they select messages (`ChatHistoryListSelectionRecognizer`) |
| The glass over the history | `ChatControllerNode.updateIsBlurred` already puts a blurred picture above the history. The curtain needs a live blur there, with a mask |
| Which message is under the finger | `ChatHistoryListNode.forEachVisibleMessageItemNode` and `ChatMessageItemView.contentFrame()`: for a bubble it is the frame of its background |
| The lower edge | The glass of the title itself, `GlassBackgroundComponent` |

**What is open.** Somebody who looks straight at the screen still sees the message you are reading, and for a moment its neighbours when
the window moves. The input field is not covered. The menu of a message does not open while the curtain is down.

## Repository

| Path | What |
|---|---|
| `src/curtain.ts` | The cloth, its lower edge, the window and how it flows from message to message |
| `src/main.ts` | Gestures |
| `src/feed.ts` | Chat history: bubbles, a photo, dates |
| `src/screen.ts` | Title bar, input field |
| `src/liquid.ts`, `src/glass.ts` | Glass: outline, distance field, refraction map, rim |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* The cloth is a plain backdrop blur with a clip, so its height costs nothing. Only the edge and the rim of the window refract.
* Refraction needs Chromium. Safari and Firefox show the same glass with blur only.
* The conversation and the people are made up. Photo authors are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
