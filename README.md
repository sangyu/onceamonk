# 从前有座山 / Once there was a mountain

从前有座山，山上有座庙，庙里有个老和尚，老和尚对小和尚说：从前有座山……

The story that never ends, as an endless zoom through a Chinese landscape, painted twice: in ink wash (水墨) and in blue-green (青绿). The old monk holds a round silk fan. The picture on the fan is the mountain you started from.

- It plays by itself. Scroll, swipe or pinch to go faster, slower or backwards. Space pauses.
- Each button shows what it will do next. The language button goes from both languages to Chinese only, then English only, then back.
- The 青绿 / 水墨 button switches between the two paintings. It opens in ink. To link straight to one, add `?style=ink` or `?style=blue` to the address.
- The loudspeaker turns on the guqin. It starts silent, because browsers only allow sound after a tap.
- Red appears once in the whole world, on the old monk's robe. Look for the speck in the temple door.

## Put it on GitHub Pages

1. Create a public repository and add everything in this folder, with `index.html` at the top level.
2. In the repository, open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", then `main` and `/ (root)`, and save.
3. After a minute or so it is live at `https://<your-username>.github.io/<repository>/`.

There is no build step. To try it on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000 (opening the file directly will not load the pictures).

## How it works

`app.js` is plain JavaScript and WebGL 2, with no libraries. The world is about 50 painted layers at real depths. The camera halves its distance to the fan nine times; at that point the fan fills the screen, and the picture on it becomes the world again. Add `?at=5.3` to the address to open paused at any depth from 0 to 9. The two paintings share one layout, so they swap in place.

To change the captions, edit `LINES` in `app.js` (new Chinese characters also need adding to the font, see below). One telling takes 32 seconds: four lines of 8 seconds, each the length of one phrase of the music. The depths are in `STEPS`.

The pictures are painted by code too: ink in `art/ink/`, blue-green in `art/`. To repaint them:

```
cd tools
npm install
npm run paint
```

## Music

`guqin.js` computes the sound of the strings in the browser; there are no recordings. The phrase is in 2/2 at 30 half notes a minute, in standard tuning with 1 = F:

```
| 5. 6. 1 | -  - | 6. 1 5. | -  - |
```

The low 5 and 6 are the open sixth and seventh strings. To change the tune, edit `SCORE` and `NOTES`.

## Fonts

The Chinese lettering is Huihuan Stele, a small font carved for this project after the Shiping Gong inscription (始平公造像记, Longmen, 498 CE). It holds only a few dozen characters. To add one, describe its strokes in `tools/font/carve.py`, then run `pip install fonttools shapely brotli` and `python3 tools/font/carve.py`. English is set in IM Fell English. Both are under the SIL Open Font License 1.1.
