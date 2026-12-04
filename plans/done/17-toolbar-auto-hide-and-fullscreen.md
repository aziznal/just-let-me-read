# Toolbar auto-hide and fullscreen

## Why

The toolbar takes a band of the screen for the whole time a reader reads. Hiding the toolbar while reading, and a fullscreen mode, give the page that band back. Moved from card 05 item W29, together with the auto-hide item from card 07.

## Checklist

- [x] A1. Agree with the owner what auto-hide and fullscreen mean on each platform.
- [x] A2. Web auto-hide.
- [x] A3. Web fullscreen.
- [x] A4. Android auto-hide. Card 07 noted the constraints: a single tap on the page toggles the toolbar, the open page must not shift when the toolbar shows or hides, and a tap must not fire at the start of a pan or pinch. The likely approach is a toolbar that floats over the pages, so the page area height never changes.

## Notes

- 2026-11-24: Card created from card 05 item W29 and the auto-hide item of card 07, and moved to `doing/` (owner).
- 2026-11-27: Built the toolbar lab for A1. The page `/lab/toolbar` links to the reader with a `?toolbar=` setting, one link per behaviour: scroll direction, idle timer, top-edge hover, click to toggle, pull tab, and always shown. In every hiding behaviour the toolbar floats over the pages and slides up out of view. The behaviours live in `modules/reader/components/ReaderFrame.tsx`. Typecheck and lint pass. The lab is not yet tried in a browser, because the dev server was stopped for low memory.
- 2026-11-27: The owner tried the six variants and liked none of them. The owner asked for a seventh variant modelled on Moon+ Reader: a click in the middle of the screen shows or hides the toolbar, and on the web the pointer near the top also shows the toolbar, with a hover area reaching 100 px below the toolbar. Built as `center-hover`, first in the lab list. The book opens with the toolbar hidden. Typecheck and lint pass.
- 2026-12-02: The owner picked the seventh variant, with hover reveal as a setting that is off by default. The lab page, the `?toolbar=` setting and the other six variants are deleted. The web reader opens with the toolbar hidden, and only a click in the middle of the screen shows or hides it. Settings › "Show toolbar on hover" adds the hover reveal. Typecheck and lint pass.
- 2026-12-02: A3 done. The web toolbar has a Fullscreen button, built on the browser's Fullscreen API. Escape also leaves fullscreen, and the button label follows. Typecheck and lint pass. Not tried in a browser, because headless Chrome cannot show fullscreen.
- 2026-12-02: A4 done. The Android toolbar floats over the pages, opens hidden, and slides up out of view. A tap in the middle third of the pages shows or hides it. The tap fails once the finger moves 10 dp, so a pan or a pinch never toggles the toolbar. The stack header is hidden, and the toolbar gained a Library button and the book title. Checked on the emulator: the book opens with the toolbar hidden, a center tap shows the toolbar without moving the page, a second center tap hides it, a swipe and an edge tap leave it hidden, and Library goes back to the library. Typecheck and lint pass.
- 2026-12-02: The owner plans to deploy the app once card 17 is done, to read with it daily and improve it from there. The owner will choose the kind of deployment.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| TAD1 | 2026-11-27 | The owner picks the auto-hide behaviour by trying six variants on a lab page in the real web app. The lab page and the losing variants go once the owner picks. | The owner asked to compare the behaviours by using them, with no artifacts. |
| TAD2 | 2026-11-27 | A hiding toolbar floats over the pages and slides out of view. | The page area keeps its height, so the open page does not move when the toolbar shows or hides (card 07). |
| TAD3 | 2026-12-02 | The toolbar opens hidden. A click in the middle third of the screen shows or hides the toolbar, as in Moon+ Reader. Hover reveal, the pointer within 100 px below the toolbar, is a web setting that is off by default. | The owner liked none of the six lab variants and asked for the Moon+ Reader behaviour. The owner wants the center click alone for now. Hover reveal is web-only, because a tablet has no hover. |
| TAD4 | 2026-12-02 | On Android, the stack header is hidden for the reader. The floating toolbar holds the Library button and the book title. | A header that hides with the toolbar would change the page area height and move the page. A header that stays would keep a bar on screen while reading. |
