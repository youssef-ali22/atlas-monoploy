# Atlas Barons

A multiplayer property-trading board game, for 2 to 8 players and bots, with four maps (Desert Kings, Crown Cities, Neon Lanterns, Wild Horizon) and optional teams.

## Put it online with Vercel (free)

1. Put everything inside this folder in a GitHub repository, including `api`, `public` and `vercel.json`.
2. On vercel.com choose Add New, Project, and import the repository. Leave every setting as it is and press Deploy.
3. In the project open Storage, choose Redis (or Upstash for Redis), pick the Free plan and a region in Europe, and connect it to the project.
4. Open Deployments and redeploy the newest one, so it can see the database.
5. Open your address. You should see "Create a room".

Rooms are kept for a day. With Upstash, the free plan's 500,000 requests a month are roughly 30 hours of play for four people.

## Or put it on Render

1. Unzip this folder.
2. Make a free account at github.com. Create a new repository, choose "uploading an existing file", and drag in everything from inside this folder, including the `public` and `tools` folders. Press "Commit changes".
3. Make a free account at render.com by signing in with GitHub.
4. In Render, choose New, then Web Service, and pick your repository.
5. Use these settings, then create the service:
   - Build command: `npm install --omit=dev`
   - Start command: `npm start`
   - Instance type: Free
6. When it says Live, open the address Render shows. Create a room, copy the link and send it to your friends.

A free Render site goes to sleep after 15 minutes with nobody on it. The next visit takes about a minute to wake it. Open rooms and running games are lost when it sleeps or restarts, but an open game page keeps it awake.

## On an iPad, phone or laptop

Open your address in any browser. On an iPad or iPhone you can press Share, then Add to Home Screen, and it opens full screen like an app.

## Play at home without a website

Install Node.js from nodejs.org, then double-click `start-windows.bat` (on Mac or Linux run `npm install --omit=dev && npm start`). The window shows an address that friends on the same Wi-Fi can open.

## Change things

- Name: search for "Atlas Barons" in `public/index.html`.
- Cities, countries and prices: edit `tools/build-board.js`, then run `npm install && npm run build-board`.
- The look of each map: edit `public/themes.js`.
- Rules, cards, events and bots: `public/engine.js`. Run `npm run simulate` afterwards to play test games.

## Credits

Flags: circle-flags (MIT). Fonts: Lilita One, Nunito and Barlow Condensed (SIL Open Font License).
