# Saran S. | Data Platform Engineer

**Live:** [saran-cloud-portfolio.vercel.app](https://saran-cloud-portfolio.vercel.app/)

My portfolio: a fast, conventional professional page with a case study for each project, plus an optional
game version of the same work.

| URL | What it is |
| --- | --- |
| `/` | The professional page: the metrics pipeline, case studies, experience, skills, about, credentials, contact |
| `/work/<slug>` | One page per case study: problem, my role, architecture, challenges, outcomes |
| `/universe` | **Saran Universe**, the optional game: Pipeline Defense, plus a city of districts and missions |

All nine case studies are also told as a pop-up book at `/book`, linked from the home page. A cloth-bound hardcover opens as you scroll, and each case study has its own scene of realistic buildings that rises out of the pages. Three.js draws it live from
[src/book](src/book); the buildings are made with Blender by [tools/buildings](tools/buildings/README.md). It needs WebGL;
without it, or if the buildings cannot be downloaded, the page shows the pictures in [src/assets/book](src/assets/book).

Older links keep working: `/?mode=recruiter` opens the professional page, and `/?mission=<id>` and `/?tour=1`
forward to the same place under `/universe`. Both versions read the same content. Moving from the game to the
professional page and back keeps your place in the game.

The build writes a real HTML file for each URL ([build/static-pages.ts](build/static-pages.ts), listed in
[page-meta.ts](src/lib/page-meta.ts)), so deep links work on any static host, link previews show the right
title, and unknown URLs return a 404. Adding a project to `portfolio.ts` with a `slug` is enough to publish its page.

---

## A quick tour of the game

**Pipeline Defense** is the main game. Rows travel along a pipeline towards a dashboard, and some of them are bad. Place the
tools of a data platform beside it (quality gate, Delta MERGE, Spark pool, watermark, Azure Monitor, CI/CD), upgrade them
between waves, and keep people's trust in the data. Each of the six districts is one part of the job and one level, and ends
with the lesson and the case study behind it. `/universe?play=data-docks` opens a level directly. The rules are in
[engine.ts](src/city/defense/engine.ts) and [levels.ts](src/city/defense/levels.ts), apart from the drawing, so the tests can
play whole levels. The models are made with Blender by [tools/defense](tools/defense/README.md). The idea of teaching a
platform through play owes a debt to [Server Survival](https://github.com/pshenok/server-survival); no code or art is shared.
Without WebGL the same game runs on a flat board.

The map can also be a city you drive through in 3D, with the realistic buildings of the book, traffic, things to knock over and 28
data packets to find. Drive with the keyboard or, on a phone, the on-screen stick, and stop in a lit bay to enter that
district. The code is in [src/city/world](src/city/world); the truck is made with Blender by [tools/truck](tools/truck/README.md).
It is a choice on the map page. The flat map is the default, and the list of districts below works for everyone.

1. **The opening.** A short cinematic, then a menu: *Start your journey*, *Enter Saran
   Universe*, *Recruiter Mode*, *Download resume*. Skip it any time. Replay it if you liked it.
   From any in-game screen, use **Home** to return to the title menu without replaying the
   cinematic or resetting saved progress. **Map** still returns straight to the district map.
2. **The player profile.** Meet the protagonist (that's me, illustrated).
3. **The map.** Six districts, each home to real portfolio projects:
   - **Data Docks:** *Where data comes ashore.*
   - **Cloud Heights:** *The platform above the platform.*
   - **Automation Works:** *If it repeats, it ships itself.*
   - **Neon AI Labs:** *Intelligence, with a human in the loop.*
   - **Operations HQ:** *See the platform. Then ask why.*
   - **Saran's Headquarters:** *The engineer behind the universe.* The dossier, resume and contact.
4. **The missions.** Fourteen browser-only engineering simulations, plus the HQ dossier.
   The **3-minute tour** (`/universe?tour=1`) offers
   three case study stops, links to the resume and Recruiter Mode, and a board for the eight
   expansion missions. Start with **Harbor Dispatch** (`/universe?mission=harbor-dispatch`), then try
   **Backfill Planner**, **Least-Privilege Lab**, **Terraform Plan Review**, **Runbook Builder**,
   **KQL Detective**, **Agent Review**, or the cross-district **Platform Day** capstone.
   All evidence is fictional. Plans and KQL results are simulated; no cloud service or AI model
   is contacted. The seven missions after Harbor Dispatch alternate between two scenarios at
   midnight UTC. The debrief lets you practice the other scenario without earning XP twice.
5. **Case studies.** Every project opens a write-up of what the work was and what I did.

XP and badges only measure how much of the site you've explored. They are not a skill rating.
(Please don't read "Level 7" as an assessment of my Spark.)

---

## The honesty clause

Portfolios tend to inflate. This one has rules:

- Case studies say what the work was and what **I** did. Outcomes appear only where my resume
  supports them.
- No invented screenshots, metrics, savings or production claims.
- Internal names, identifiers, tenants, endpoints and financial data are left out.
- Open questions live in [docs/content-todo.md](docs/content-todo.md) (not shown on the site).
- The site shows no phone number.

Content lives in [src/data/portfolio.ts](src/data/portfolio.ts). Project diagrams are native HTML
and CSS in [ProjectVisual.tsx](src/components/ProjectVisual.tsx), so they stay readable on a
phone.

---

## The look

**Professional pages:** deep navy, light text and one gold accent, which fills the contact band.
Everything is set in Supreme, a free font loaded from [Fontshare](https://www.fontshare.com/fonts/supreme), with DM Sans as the fallback.
The hero is a moving picture of the metrics platform ([Pipeline.tsx](src/components/Pipeline.tsx)): rows pass through Bronze, Silver and Gold,
with the real figure for each stage underneath. The rows are drawn by code and are not live data. The other moving part is
the tool blocks beside the skills. Both can be paused, and both hold still with reduced motion. Styles are in [site.css](src/styles/site.css), scoped to `html.site`.
The About photo is `public/saran.webp` (4:5). To change it, replace the file, or point `profilePhoto` in `portfolio.ts` to another one.

**Saran Universe:** deep navy sky, sunset magenta and orange, electric cyan, Oswald headlines. Styles are in
[city.css](src/city/city.css).

Everything is original art direction in code. The skyline is SVG, the sun is CSS, and the map is
a flat, hand-drawn city plan. It is deliberately not a photorealistic coastline (see
[docs/saran-city-asset-requirements.md](docs/saran-city-asset-requirements.md) for what would
take it there).

### The protagonist

The stylized character in [src/assets/saran-character.png](src/assets/saran-character.png) was
supplied by me and is used unmodified. It appears on the opening screen, player profile, map
marker and district dossier, all through one module,
[character.ts](src/city/character.ts). Crops are tuned separately for big portraits and small
circular avatars.

The original photo, [profilepic.jpeg](src/assets/profilepic.jpeg), is never touched and acts as
the fallback: delete the character file and every screen quietly falls back to the photo.

Honest caveat: the source image is 768px square, so large hero portraits are upscaled. A ~1600px
export would look sharper.

### Motion (all code, no fake video)

**Saran Universe**

- Character entrance, slow idle float, faint breathing, an occasional rim-light sheen, and a brief
  HUD lock-on frame during the opening.
- The sun and skyline drift against your pointer
  ([use-sky-parallax.ts](src/city/hooks/use-sky-parallax.ts)), and skyline windows twinkle.
- **Replay intro** re-runs the entrance on demand (the video clip when allowed, otherwise the code
  intro). It never replays by itself.

**Retired from the professional page.** The scroll-driven sky, film card, technology ribbon and network
backdrop (`ScrollSky`, `ScrollFilm`, `TechMarquee`, `NetworkBackdrop`) are no longer mounted anywhere. The
components and their tests are kept, with their styles in the unimported [recruiter.css](src/city/recruiter.css).

**Everywhere:** `prefers-reduced-motion` turns the idle, twinkle, parallax, cinematic and all scroll
effects off. Touch devices
and screens under 768px skip the pointer effects too.

### Intro videos

**Saran Universe opening (included).** [public/videos/saran-universe-intro.mp4](public/videos/saran-universe-intro.mp4)
is a character entrance clip I generated externally with the owner-supplied character art as the
reference (1280x720, about 8 s, silent use only). It plays as a full-bleed layer *behind* the game
interface, cropped with `object-fit: cover` so there are no black side areas, then dissolves into the
title and menu. Its poster, `saran-universe-intro-poster.jpg`, is simply the clip's first frame.

- Muted, `playsInline`, `autoplay`, never with sound. It is requested only when the game opening
  mounts, so the professional pages never download it (the file is in `public/`, never bundled).
- **Skip intro** (button, or any key) and **Replay intro** (on the menu). It plays once on a first
  visit and is remembered as seen once playback actually starts, so reloads and later navigation do
  not replay it.
- **Fallback is the existing code-based intro** (sunset sky, skyline and the animated character art)
  whenever the clip is not wanted or cannot play: `prefers-reduced-motion` (fully static, no Skip or
  Replay), Save-Data, screens under 768px, a missing or broken file, a browser that refuses
  autoplay, or playback that has not started after 5 s.
- Reserves its space (`width`/`height` plus an absolutely positioned layer), so it causes no layout
  shift.

**Home screen.** On screens 901px and wider, the intro does not cut to a different picture. The clip's own
final frame (`public/videos/saran-universe-home.jpg`, a still extracted from the clip) is the home screen: the
title and menu fade in over it behind a left-hand scrim, and the clip dissolves into the identical still (mean
pixel difference about 2 to 4 out of 255 in a real-browser handoff test). The sunset sky, black bar and the
second portrait card are not used there. The same home is shown to returning visitors, with reduced motion and
with Save-Data, using only the 150 KB still and no video download. The clip and the still share one crop
(`--sc-film-x` in [city.css](src/city/city.css)) so the face stays clear of the title on 4:3 and 16:10 screens as
well as 16:9. Under 901px, or if the still fails to load, the original sunset and portrait-card layout is used.
If the clip is ever replaced, re-extract `saran-universe-home.jpg` from its exact last frame.

---

## Run it yourself

```sh
npm ci
npm run dev        # http://localhost:5173
npm run test
npx tsc --noEmit -p tsconfig.app.json
npm run lint
npm run build
```

Stack: React, TypeScript, Vite, Tailwind CSS, deployed as a static site on Vercel.

The test suite covers the simulation rules, replay and saved progress, tour navigation, and
the explorer summary. The full lint command has two known pre-existing errors in
unused shadcn files ([command.tsx](src/components/ui/command.tsx),
[textarea.tsx](src/components/ui/textarea.tsx)) that I left alone. What is verified versus what
still needs configuration is tracked in [docs/remediation-status.md](docs/remediation-status.md).

Accessibility basics: keyboard operable, Escape goes back, a district list replaces the map on
narrow screens, tap targets are at least 44px, and nothing hides behind floating buttons on
phones.

Progress is saved in your browser's `localStorage` (`saran-city:progress:v1`; the key keeps its
original name so earlier progress is not lost). You can reset it from the progress panel.

### SaranAI

The SaranAI button is a local, rule-based guide. It is **not** a generative AI service, makes no
network requests, and answers only from the public data on the site.

---

## Contact form setup

The form sends through [EmailJS](https://www.emailjs.com/) straight from the browser. All three
values are **public identifiers** and are visible in the shipped JavaScript by design. Never put
an EmailJS private key or access token in this project.

| Variable | Where to find it in EmailJS |
| --- | --- |
| `VITE_EMAILJS_SERVICE_ID` | Email Services, "Service ID" (`service_xxxxxxx`) |
| `VITE_EMAILJS_TEMPLATE_ID` | Email Templates, "Template ID" (`template_xxxxxxx`) |
| `VITE_EMAILJS_PUBLIC_KEY` | Account, General, "Public Key" (about 16 characters) |

**Locally:** copy `.env.example` to `.env`, fill in your own values, restart `npm run dev`
(Vite only reads `.env` at start-up). `.env` is git-ignored.

**On Vercel:**
1. Project, **Settings, Environment Variables**.
2. Add the three variables with exactly those names for **Production** (and Preview if wanted).
3. **Redeploy.** Vite inlines them at build time, so existing deployments don't change.
4. In EmailJS, **Account, Security**: add `saran-cloud-portfolio.vercel.app` to allowed origins if
   domain restriction is on.

**Template:** suggested variables are `from_name`, `from_email`, `reply_to`, `to_email`,
`message` and `page_url`. Set "To email" to your inbox and "Reply-To" to `{{reply_to}}`.

### How the form behaves

- **Not configured** (a variable is missing or still a `your_...` placeholder): the button says
  "Write in my email app" and opens a pre-filled `mailto:`. It never pretends to have sent.
- **Sending:** button shows "Sending...", fields lock, the form is `aria-busy`, and extra clicks
  are ignored. A request over 15 seconds counts as failed.
- **Success:** confirmation and a cleared form, only after EmailJS confirms.
- **Failure:** a clear message (a specific one for rate limits), your text is kept, and a "send it
  from your email app" link carries the message as a `mailto:`.

### Is it verified? Not yet.

Delivery is **not verified end to end, and the form is not configured with real credentials.**
In testing, the local `.env` still held `.env.example` placeholders, and EmailJS rejected the
request with HTTP 400 ("The Public Key is invalid"), so nothing was delivered. That says nothing
about a real account. To close it out: set real values locally and on Vercel, redeploy, submit
the live form once, and confirm the email lands in the inbox. Until then, treat delivery as
unverified.

---

## Analytics

[Vercel Web Analytics](https://vercel.com/docs/analytics) is mounted once in
[App.tsx](src/App.tsx). Custom events come from [analytics.ts](src/lib/analytics.ts) and use
**fixed labels only**, never anything a visitor typed:

- `resume_download` with `source`: `recruiter_hero`, `about`, `contact`, `assistant`, `game_hud`,
  `game_intro`, `game_hq`, `game_dossier` or `game_tour`.
- `recruiter_mode_open` with `source`: `direct_link` (landing on `?mode=recruiter`) or `game`
  (switching from the game, with `from` set to the scene name).
- `mission_complete` with the fixed mission ID on first completion for the current browser
  progress. Opening saved progress and replaying without resetting do not emit the event.

The progress dialog's **Copy explorer summary** button copies only counts and badge names.
It does not publish a profile or create a leaderboard.

Event ingestion in the Vercel dashboard is not yet confirmed.

---

## Known limits

- No sound, on purpose.
- The player is a portrait, not a full-body avatar.
- Missions simulate the *kind* of work I do; they are not client systems.
- The mini-map only appears on screens 1600px or wider.
- The world map is a stylized plan, not a realistic coastal city.

## Map of the repo

| Where | What |
| --- | --- |
| [src/city](src/city) | The whole game layer: scenes, map, missions, state, character, videos |
| [src/pages/Index.tsx](src/pages/Index.tsx) | The professional page |
| [src/data/portfolio.ts](src/data/portfolio.ts) | All portfolio content |
| [docs](docs) | Asset requirements, design reference, remediation status, content to-dos, screenshots |
| [index.html](index.html) | Canonical URL, Open Graph, Twitter tags and Person structured data |

Built by Saran S. If something here sparks a conversation, the contact form (or the mailto
fallback) is the easiest way in.
