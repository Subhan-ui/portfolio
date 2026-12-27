# Subhan Shoukat, portfolio

The site is one page in Next.js 16 and TypeScript, with two playgrounds and a small real back end.

## Start

```sh
npm install
npm run dev            # http://localhost:3000, the town runs in the browser only
```

With the real back end (needs Docker):

```sh
docker compose up -d   # MongoDB
npm run dev:backend    # the site, plus a stand-in for Vercel Queues
```

## Where things are

| What | Where |
| --- | --- |
| All words, projects, jobs and skills | `lib/content.ts` |
| Colors, type and spacing | `app/globals.css`; the 3D town by day and by night: `components/town/colors.ts` |
| The first screen's journey through the town | `components/Journey.tsx` (camera, timing), `lib/town/journey.ts` (the parcel's path) |
| Projects that stack as you scroll | `components/Sheets.tsx`, `components/Work.tsx` |
| The CV behind every "Download CV" | `public/Subhan-Shoukat-CV.pdf` |
| Icons for skills and WhatsApp | `public/skills.svg`, one symbol for each |
| The WhatsApp number, and the words that show a message comes from the site | `profile` in `lib/content.ts` |
| What search engines and AI assistants read | `lib/search.ts`, and `description` in `lib/content.ts` |
| The five product screens | `components/models/` |
| System design playground | `lib/design/` (words, model, search), `components/design/` |
| 3D town | `lib/town/` (words, simulation), `components/town/` (Three.js, controls) |
| Real back end | `server/`, `app/api/`, `vercel.json` |

## Motion

GSAP with ScrollTrigger ties the first screen to the scroll, and moves the parcel in Experience. Lenis smooths the mouse wheel only:
touch, the keyboard and the scrollbar stay the browser's own. For visitors who ask their device for less motion, `lib/motion.ts` and
the CSS leave all of it out, and the town is a still picture.

The first screen opens with a picture of the town, `public/town-wide.webp` or `public/town-narrow.webp`, so that the page is ready at
once. The live town starts at the visitor's first scroll, tap or mouse move, and fades in over the picture. Without WebGL the picture
stays, and without scripts it is `public/town-day.webp`. After a change to the town or to `start` in `components/Journey.tsx`, take new
pictures of the live town: 2400 by 900 for wide, 930 by 1200 for narrow, with the highest roof at the top edge.

## The real back end

A visitor's order in the town also goes through a real queue and database:

1. `POST /api/orders` checks the message and puts one job in the queue. The order is safe from that moment.
2. `/api/worker` is called by the queue, once for each service: Intake, Orders, Stock, Payments, Messages, Delivery, Reports.
   Each job writes its step to MongoDB, then queues the next services.
3. The page asks `GET /api/orders/[id]` until all seven steps are there.

- **An order survives a crash.** The queue delivers a job again until it is finished, also when the server dies in the middle. It
  keeps a job for one hour, so an outage longer than that would lose the orders in it.
- **Nothing is counted twice.** Every write happens only if it hasn't happened yet. A second copy of an order stops at Intake.
- **Switching a service off** makes its jobs fail for that visitor only. The queue tries again, for at most 30 seconds.
- **Limits** keep it inside the free plans: 10,000 orders a month. One address gets 100 orders a day, 30 messages a
  minute and 120 status checks a minute (`.env.example`).
- **Privacy:** orders are invented and deleted after a day. Addresses are stored only as marks that change every minute or day.

Without `MONGODB_URI` the town runs in the browser only, and the page doesn't mention a back end.

## Tests

```sh
npm run typecheck
npm test               # the two playgrounds' models, search and messages
docker compose up -d && npm run test:backend   # crashes, repeats, outages, limits, against a real MongoDB
```

GitHub runs all of them for every pull request and on `main` (`.github/workflows/tests.yml`).

## Put it online on Vercel's free plan

1. Import this repository at vercel.com. No settings are needed: the site works at once, with the town in the browser.
2. For the real back end, make a free MongoDB database (Atlas, "Free" cluster) and allow access from any address, because
   Vercel's free plan has no fixed one.
3. Add `MONGODB_URI` to the project's environment variables, with a database name at the end, such as `/portfolio`. Deploy again.
4. The site takes its address from Vercel, also after you add a domain of your own. Deploy again after adding one, then open
   `/robots.txt`: its last line must show the new address. If it shows the old one, turn on "Enable access to System Environment
   Variables" under Environment Variables, and deploy again.

Vercel Queues is a beta feature. If it is ever unavailable, the page says so for that order and the browser version continues.

The old address, subhan-portfolio-1908.web.app, can forward to the new one. Put this in a `firebase.json` and run
`firebase deploy --only hosting`:

```json
{
  "hosting": {
    "public": "public",
    "redirects": [{ "source": "/:path*", "destination": "https://NEW-ADDRESS/:path*", "type": 301 }]
  }
}
```

## Get found

The page describes Subhan in its title, its description and its structured data (schema.org `ProfilePage` and `Person`).
`/sitemap.xml`, `/robots.txt` and `/llms.txt` are made from the same words. Every crawler may read the site. Google says it ignores
`llms.txt`; it is there for other AI tools that look for it.

Once the site is online:

1. Forward the old address, as above, so that there is only one portfolio to find.
2. Add the site at [Google Search Console](https://search.google.com/search-console). With a domain of your own, choose "Domain" and
   follow its DNS step. With a vercel.app address, choose "URL prefix", then "HTML tag", put the tag's `content` value in
   `GOOGLE_SITE_VERIFICATION` on Vercel and deploy again.
3. There, send in `sitemap.xml`, then paste the home page into "URL inspection" and press "Request indexing".
4. Import the site from Search Console into [Bing Webmaster Tools](https://www.bing.com/webmasters).
5. Put the site's address on the LinkedIn and GitHub profiles, with the same name and role as here.
