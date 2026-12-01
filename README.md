# Tamasha Club

Cartoon party games for one shared screen and everyone's phones. Open the host screen on a laptop connected to a projector or TV; players scan its QR code or enter the four-letter room code. No app download or accounts.

Choose **Ek Jaisa!** (find the one common symbol), **Duck Pop** (tilt/touch aiming), **Gully Grand Prix** (three-lane racing), **Kaun Feku?** (spoken bluffing), or **Same Soch** (clues and spectrum guessing). Individual play is the default. Same Soch also has optional pair scoring. [Party rules](docs/PARTY_GAMES.md) · [Shooting, racing, motion controls and tournaments](docs/MOTION_AND_TOURNAMENTS.md) · [Ek Jaisa! rules and five tabletop adaptation candidates](docs/OFFLINE_TO_ONLINE.md).

Select **Tournament** in the lobby to choose a playlist and repeat count. Games award cup points by finishing place, with an overall winner after the playlist. Matching/shooting/racing need 2–8 players; spoken party games need 4–8.

The earlier Terrace Tamasha, Rang Rumble and Auto Duo prototypes remain under **Earlier prototypes**. Demo players preview screens and scoring; they cannot replace real people speaking and interpreting clues. Optional tilt uses browser motion sensors over HTTPS, with a permission button where required and touch fallback. Actual gyro feel and haptics still need testing on physical iPhone/Android devices.

## Poora Scene!

[Open the photo desk](https://tamasha-club.netlify.app/poora-scene) from the club entrance or host lobby. One player creates a newsroom and shares the six-character invitation or QR code. Three to six players use their own phones. A TV or projector can open the spectator link without taking a seat. The warm-up at `/poora-scene/try` is playable alone or by passing one screen to a friend.

Each of two editions deals a different illustrated assignment to every photographer. Scrub the six-second clip and crop a frame in 30 seconds. Read two anonymous prints, with 12 seconds each to pick a headline and the edge hiding the giveaway. A missed headline scores zero for both people. A correct headline with a missed edge awards two each. Getting both awards three to the reader and one to the photographer. Timed-out photographs use a preset and award zero photographer points. The full-room reveal plays automatically. Tied winners share the front page.

The 24 assignments cover 12 settings. A full six-person rematch can use 12 fresh scenes. Invitations, deadlines, seat-specific views, replay protection and scoring share one implementation on Netlify Blobs and the standalone Node server. The Node storage path defaults to `data/poora.sqlite` and can be set with `POORA_DB_PATH`. Use the same room link and browser to resume a seat. Rooms expire after 24 hours without a saved change.

## Fine, Keep the Moon

![The lamplit lost-property counter and illustrated objects in Fine, Keep the Moon](docs/moon-preview.webp)

Open **Fine, Keep the Moon** from the entrance or the host lobby, or visit `/moon` directly. This two-clerk game runs on two phones or laptops. One clerk quotes 0–5 buttons for a lost object and the other chooses who buys. After eight sales, stamps, family pairs, private orders and button tabs determine the winner. Practice against Mira at `/moon/practice`, or use **Play a friend** to share a private room link. An optional interactive handbook explains both buyer choices.

[Play Fine, Keep the Moon](https://tamasha-club.netlify.app/moon). On Netlify, the included edge function serves private rooms at the same origin and stores versioned moves in Netlify Blobs. Clients poll for the other clerk’s decision. On the standalone Node server, the same rules run with WebSocket updates, an HTTP fallback and SQLite. Set `MOON_DB_PATH` to a writable persistent file to retain Node rooms after a redeploy. The default is `data/moon.sqlite`. Both hosts send each clerk only their own order until closing. An idle live shift expires after 20 minutes and an unused invitation after 24 hours. Use the same browser and invitation to resume a seat. Practice is saved on the device.

## Hosting the whole game (fewest steps)

Import this repository as a Node web service on Render. The included `render.yaml` also supports Blueprint setup.

- Node: **24**
- Build: `npm ci && npm run build`
- Start: `npm start`
- Health check: `/health`

Open the service's HTTPS URL on the projector laptop. That same URL serves the screens and the live room server; leave `VITE_API_BASE_URL` and `PUBLIC_ORIGINS` unset. Phones can join over the internet.

## Netlify screens + Node game server

Netlify hosts the screens and both the complete Poora Scene! and Fine, Keep the Moon games. The projector party games also need a running Node web service for their rooms and moves.

1. Create the Node service above and copy its HTTPS URL.
2. Import this repository into Netlify. Build/publish settings are in `netlify.toml`.
3. Add Netlify environment variable `VITE_API_BASE_URL` = your Node service URL (no trailing slash), then deploy.
4. Add Node service environment variable `PUBLIC_ORIGINS` = your Netlify HTTPS URL. For multiple frontend domains, separate them with commas. Restart the Node service.
5. Open the Netlify URL on the projector laptop. Its QR codes point players to the same Netlify domain.

Set the Node service's `PUBLIC_ORIGINS` again if you change the Netlify/custom domain. Redeploy Netlify if the server URL changes. Do not put secrets in `VITE_` variables: they are public build settings.

**Projector party games use in-memory rooms.** Their active choices and scores live in server memory. Run one server instance; restarts, deployments or host sleep clear rooms. Free hosting can sleep when idle, so open the game before guests join. This is a prototype for small private groups, without production abuse controls or persistent history.

## Run locally

Use Node 24. Run `npm ci`, then `npm run dev`. For the production server, run `npm run build` followed by `npm start`.

`npm test` checks game rules, full simulated sessions, private choices, HTTP room joining and cross-domain access. Physical iPhone/Android controls, haptics, projector readability and online multi-device play still need playtesting.

Artwork is included under `public/assets`; font licenses are alongside their font files.
