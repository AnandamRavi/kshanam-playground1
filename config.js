/* ==========================================================
   SITE CONFIG — this is the only file most people will ever
   need to touch by hand, and even this is just a handful of
   links, pasted in once.

   How to get these URLs:
   1. Open your Google Sheet.
   2. File > Share > Publish to web.
   3. Under "Link", choose the specific tab (e.g. "Guests"),
      set the format to "Comma-separated values (.csv)",
      and click Publish.
   4. Copy the link it gives you and paste it below.
   5. Repeat for every tab.
   6. Tick "Automatically republish when I make changes" if
      offered, so edits show up on the site without redoing
      this step.

   Full walkthrough: see README.md
   ========================================================== */

const CONFIG = {
  // Editable playground content is loaded from DEMO_BACKEND_URL (data.js).
  // These original-sheet feeds are deliberately read-only reference content.
  PARTY_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQvYno1_k7IISr9-ll810t6YdVxP8YSg94XOaQsqVR2lrktv6_K12ilDuYpaqMF6-c-2pPgCZGRaOtd/pub?gid=1044096524&single=true&output=csv",
  FAQ_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQvYno1_k7IISr9-ll810t6YdVxP8YSg94XOaQsqVR2lrktv6_K12ilDuYpaqMF6-c-2pPgCZGRaOtd/pub?gid=1088904958&single=true&output=csv",
  RSVP_QUESTIONS_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQvYno1_k7IISr9-ll810t6YdVxP8YSg94XOaQsqVR2lrktv6_K12ilDuYpaqMF6-c-2pPgCZGRaOtd/pub?gid=984748066&single=true&output=csv",
  TRAVEL_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQvYno1_k7IISr9-ll810t6YdVxP8YSg94XOaQsqVR2lrktv6_K12ilDuYpaqMF6-c-2pPgCZGRaOtd/pub?gid=188996936&single=true&output=csv",

  // Demo-only data and activity endpoints. Neither writes to the real wedding sheet.
  DEMO_BACKEND_URL: "https://script.google.com/macros/s/AKfycbwCLrb4A3YfVx7qcrNAJj6HMQ1TYNdEfLN-__tR4NI6Up-M5gWzDwYKPO7IBYlHrlpa/exec",
  PLAYGROUND_TRACKER_URL: "https://script.google.com/macros/s/AKfycbzNhMFpPrYFBsrqo3VM7VMiBAkk3S-WfuXu54c0LT7YsBuX3ZqncnHucLHmpyc6qSWA/exec",
};

/* ==========================================================
   Everything else — cover image, countdown date/time, page
   banners, and site text — lives in your Settings tab in
   Google Sheets, not here. See README.md for the full
   walkthrough.
   ========================================================== */
