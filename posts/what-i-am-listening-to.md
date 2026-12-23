---
title: The record on this page is real
date: 2026-12-23
link: How this gets here
near: listening
---

The record spins when I am playing something. When it is still, I am not, and it shows the last song instead. If you have come here at the wrong moment, you may learn how often I repeat a song.

## Where it comes from

What I play is logged to [ListenBrainz](https://listenbrainz.org), an open, non-profit home for listening history. It has a public API, and reading somebody's public listens needs no key and no account. That makes it a good match for a site with no server: your browser can ask directly.

This is nearly all of it:

```js
const user = 'sandy_vinci01'
const url = `https://api.listenbrainz.org/1/user/${user}/playing-now`
const { payload } = await (await fetch(url)).json()

payload.listens[0]?.track_metadata.track_name // undefined when it is quiet
```

A second request, to `/listens`, brings the last few songs for the list underneath.

## The little squares

Under the list is a square for each day, darker when I played more. Counting a year of songs in your browser would be a lot of downloading, so an hourly job on GitHub does the counting and saves only the numbers. The page then adds anything newer, so today's square keeps up.

## The parts that took longer

**Asking politely.** The page asks every 45 seconds, and stops while the tab is in the background. Nobody needs to know what I am listening to in a tab they are not looking at.

**The cover.** Past songs come with a pointer to their artwork at the [Cover Art Archive](https://coverartarchive.org). The song playing right now does not. So the page looks through the recent songs for one from the same album and borrows its cover. If there is none, you get the plain yellow label.

**Not lying.** Connections drop. The page tries three times, and if it still cannot find out, it keeps the last songs but stops the record. A spinning record that is guessing would be worse than a still one.

## Do it yourself

Make a ListenBrainz account, connect whatever you play music with, and put your own name in the code above. There is nothing else to set up.

I built this with Claude. The [whole file is here](https://github.com/santhosh-vinci/hola/blob/HEAD/src/records.ts).
