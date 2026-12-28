# For Sipoo — A Romantic Three-Page Interactive Video Experience

A lightweight, cinematic, mobile-first three-page static website built with HTML5, CSS3, and Vanilla JavaScript. All videos are pre-bundled inside `assets/videos/` and render in real time as a dot/star/ASCII matrix—ready for GitHub Pages with no backend or build step required.

## Structure

```text
romantic-website/
├── index.html          # Page 1 — Romantic Landing Page (A Quiet Prelude)
├── page2.html          # Page 2 — Star & Dot Matrix Video Experience (The Film)
├── page3.html          # Page 3 — Romantic Final Surprise (The Letter)
├── css/
│   └── style.css       # Shared dark obsidian & champagne design system
├── js/
│   └── main.js         # Starfield canvas, transitions, matrix video engine & song sync
├── assets/
│   ├── videos/
│   │   ├── video09.mp4 # Chapter I (feature video, audio)
│   │   └── video07.mp4 # Chapter II (audio)
│   ├── images/
│   └── audio/
│       └── birthday.mp3 # Background song synced across all 3 pages
├── .nojekyll
└── README.md
```

## Audio & Video Behavior

- The background song (`assets/audio/birthday.mp3`) attempts to autoplay when visiting the site and saves its playback position across pages. If a browser blocks unmuted autoplay on initial load, it starts on the first tap/click/key anywhere on the page.
- On **Page 2**, the background song automatically **pauses** when a video plays and **resumes** automatically whenever the video is paused, ends, or when navigating back to Page 1 or Page 3.
- Use the **Music On / Off** button in the top bar anytime to manually mute or unmute the song.

## Run Locally

```bash
cd ~/Downloads/romantic-website && python3 -m http.server 8000
```

Then open `http://localhost:8000`.
