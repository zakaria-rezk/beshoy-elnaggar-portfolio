# Beshoy Elnaggar — portfolio

Static site: one HTML file, one CSS file, one JS file. No build step. Push to `master` and Vercel deploys it.

Live: https://beshoy-elnaggar-portfolio.vercel.app

## Adding real footage

Everything the site shows lives in `assets/js/media.js`.

1. Put the files in `assets/media/` (mp4 for video, jpg/webp for stills; keep video under ~8 MB and add a poster frame).
2. Fill in the paths in `media.js`:

```js
window.SITE_MEDIA = {
  reel: { src: "assets/media/showreel-2026.mp4", poster: "assets/media/reel-poster.jpg", duration: "1:12" },
  work: [
    { category: "Wedding film", year: "2026", title: "", src: "", poster: "assets/media/wedding-01.jpg" }
  ]
};
```

Leave a value empty and the slot renders as a designed empty frame.

- `reel.src` also accepts a YouTube or Vimeo URL (it becomes an embed on play).
- `work[].src` with an `.mp4` plays muted on hover on desktop.

## Notes

- Type: Instrument Serif (display) + Inter Tight (UI), self-hosted in `assets/fonts`.
- The hero background is a small WebGL shader, no libraries. It falls back to a CSS gradient when WebGL is unavailable, and it does not animate under `prefers-reduced-motion`.
- Contact routes to Instagram only: no published email or phone.
