/* ==========================================================================
   MEDIA — the only file to edit when real footage arrives.
   --------------------------------------------------------------------------
   Drop the files into  assets/media/  and fill the paths below.

   reel.src      a video file (mp4, h264) or a YouTube / Vimeo embed URL
   reel.poster   a still shown before play (jpg, webp)
   work[].src    a video file or an image for the card
   work[].poster a still for the card (used when src is a video, or as the card image)

   Leave a value as "" and the slot renders as a designed empty frame.
   ========================================================================== */

window.SITE_MEDIA = {
  reel: {
    src: "",
    poster: "",
    duration: ""
  },

  work: [
    { category: "Wedding film",   year: "", title: "", src: "", poster: "" },
    { category: "Event film",     year: "", title: "", src: "", poster: "" },
    { category: "Live direction", year: "", title: "", src: "", poster: "" },
    { category: "Wedding film",   year: "", title: "", src: "", poster: "" },
    { category: "Event film",     year: "", title: "", src: "", poster: "" },
    { category: "Live direction", year: "", title: "", src: "", poster: "" }
  ]
};
