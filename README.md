# Saran S. | Data Platform Engineer

**Live:** [saran-cloud-portfolio.vercel.app](https://saran-cloud-portfolio.vercel.app/)

My portfolio: a fast, conventional professional page with a case study for each project, plus an optional
pair of games about the same work.

| URL | What it is |
| --- | --- |
| `/` | The professional page: the metrics pipeline, case studies, experience, skills, about, credentials, contact |
| `/work/<slug>` | One page per case study: problem, my role, architecture, challenges, outcomes |
| `/universe` | Two optional games, **Pipeline Defense** and **City Drive** |

All nine case studies are also told as a pop-up book at `/book`, linked from the home page. A cloth-bound hardcover opens as you scroll, and each case study has its own scene of realistic buildings that rises out of the pages. Three.js draws it live from
[src/book](src/book); the buildings are made with Blender by [tools/buildings](tools/buildings/README.md). It needs WebGL;
without it, or if the buildings cannot be downloaded, the page shows the pictures in [src/assets/book](src/assets/book).

Older links keep working: `/?mode=recruiter` opens the professional page, and links to the earlier game (`/?mission=<id>`,
`/?tour=1`) open the games page.

The build writes a real HTML file for each URL ([build/static-pages.ts](build/static-pages.ts), listed in
[page-meta.ts](src/lib/page-meta.ts)), so deep links work on any static host, link previews show the right
title, and unknown URLs return a 404. Adding a project to `portfolio.ts` with a `slug` is enough to publish its page.

---

## The games

**Pipeline Defense.** Rows travel along a pipeline towards a dashboard, and some of them are bad. Place the tools of a data
platform beside it (quality gate, Delta MERGE, Spark pool, watermark, Azure Monitor, CI/CD), upgrade them between waves, and
keep people's trust in the data. There are six levels, each about one part of the job, and each ends with a lesson and the
case study behind it. `/universe?play=intake` opens a level directly; the names are in [levels.ts](src/game/levels.ts).

- The rules are in [engine.ts](src/game/engine.ts), apart from the drawing, so the tests can play whole levels.
- [board.ts](src/game/board.ts) draws the game in 3D. Without WebGL, [flat.ts](src/game/flat.ts) draws the same game from above.
- The models are made with Blender by [tools/game](tools/game/README.md).
- Stars are saved in the browser's `localStorage` (`pipeline-defense:stars:v1`). Sound is off until it is switched on.

**City Drive.** Drive a truck through the city of the pop-up book. Stopping in the ring in front of a
building opens the demo of that case study, and the drive waits meanwhile. The goal is to collect all 28 data packets against the clock. `/universe?play=drive` opens it.

- [drive.ts](src/drive/drive.ts) moves the truck, [layout.ts](src/drive/layout.ts) is the plan of the city, [stops.ts](src/drive/stops.ts)
  links the buildings to the case studies and [scene.ts](src/drive/scene.ts) draws it. It needs WebGL and downloads about 9 MB.
- The truck is made with Blender by [tools/truck](tools/truck/README.md).
- The fastest run is saved in `localStorage` (`city-drive:best:v1`).

**The demos.** Eight of the nine case studies have a short playable demo, at the top of the case study page and in City
Drive. The visitor meets the problem, makes a decision and sees what it does. All eight
are real-time games. The rules of each sit in a file without any drawing code, such as [stream.ts](src/demos/stream.ts) or
[floor.ts](src/demos/floor.ts), so the tests can play whole games. Their text is in [demos.ts](src/demos/demos.ts),
and all data in them is made up. GymFlow AI has none yet; a screen recording of the app would suit it better.

The idea of teaching a platform through play owes a debt to [Server Survival](https://github.com/pshenok/server-survival); no
code or art is shared.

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

**The games** use the same colours and font. Their styles are in [game.css](src/game/game.css) and [drive.css](src/drive/drive.css).

**Kept but not used on any page.** The scroll-driven sky, film card, technology ribbon and network backdrop (`ScrollSky`,
`ScrollFilm`, `TechMarquee`, `NetworkBackdrop`), what they need in [src/city](src/city), and the art of the earlier game: the
opening clip in `public/videos` and the character in `src/assets/saran-character.png`.

**Everywhere:** `prefers-reduced-motion` turns decorative motion off.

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

The test suite plays every level of Pipeline Defense and covers the driving, the pages, the contact form and saved stars. The full lint command has two known pre-existing errors in
unused shadcn files ([command.tsx](src/components/ui/command.tsx),
[textarea.tsx](src/components/ui/textarea.tsx)) that I left alone. What is verified versus what
still needs configuration is tracked in [docs/remediation-status.md](docs/remediation-status.md).

Accessibility basics: everything works with a keyboard, including the games, and tap targets are at least 44px.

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

- `resume_download` with `source`: `recruiter_hero`, `about`, `contact`, `assistant`, `book_header`, `book_hero` or `book_footer`.
- `recruiter_mode_open` with `source`: `direct_link` (landing on `?mode=recruiter`).
- `level_complete` with the level's fixed ID and the stars earned.
- `demo_complete` with the slug of the case study.
- `drive_complete` when a full run of City Drive ends. It carries no details.

Event ingestion in the Vercel dashboard is not yet confirmed.

---

## Map of the repo

| Where | What |
| --- | --- |
| [src/game](src/game) | The games page and Pipeline Defense: rules, levels, drawing, screens |
| [src/demos](src/demos) | The playable demos of the case studies |
| [src/drive](src/drive) | City Drive: driving, city plan, drawing, screen |
| [src/pages/Index.tsx](src/pages/Index.tsx) | The professional page |
| [src/data/portfolio.ts](src/data/portfolio.ts) | All portfolio content |
| [docs](docs) | Asset requirements, design reference, remediation status, content to-dos, screenshots |
| [index.html](index.html) | Canonical URL, Open Graph, Twitter tags and Person structured data |

Built by Saran S. If something here sparks a conversation, the contact form (or the mailto
fallback) is the easiest way in.
