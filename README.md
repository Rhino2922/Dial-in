# Dial In

An online party game for 3–8 players. Each turn one player secretly sees where a hidden station
sits on a half-wheel dial between two ideas and gives a one-line clue. Everyone else swings a
needle to where they think it is and locks in. 4 points for the bullseye, 3 or 2 to either side.
In each round everyone gives one clue; a game is 4–7 rounds depending on player count.

## Put it online with Render (free)

1. Put this folder in a GitHub repository (github.com → New repository → "uploading an existing
   file", drag in everything except `node_modules`).
2. On render.com: New → Blueprint → connect GitHub → pick the repository → Apply.
   The included `render.yaml` fills in every setting.
3. Share the `https://dial-in-….onrender.com` address Render gives you. Inside a room, the
   "Copy invite link" button gives a link that opens straight into that room.

Free Render servers sleep after about 15 minutes without visitors; the first visit after that
takes about a minute to wake it up.

## Run it on a Windows PC instead

Install Node.js LTS from nodejs.org, then double-click `host-from-this-pc.bat`. It starts the game
and prints a temporary public `https://….trycloudflare.com` link. It stops when you close the
windows or the PC sleeps.

## Run it locally

    npm install
    npm start            # http://localhost:3000

## How it works

`server.js` only serves the page and passes each player's state to the others in the same room.
All game rules run in the page (`public/index.html`). Nothing is stored: when the server restarts,
games in progress end. Players are trusted the way friends at a table are.
