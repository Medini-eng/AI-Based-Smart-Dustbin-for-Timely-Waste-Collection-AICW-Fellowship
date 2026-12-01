# AI Dustbin Monitor

Camera + Teachable Machine model (Empty / Full dustbin) running fully in the browser.
Alerts the 4 apartments when the bin is full.

## Run locally
    python3 -m http.server 8000
Open http://localhost:8000 (camera works on localhost and HTTPS only).

## Deploy on GitHub Pages
    git init
    git add .
    git commit -m "AI dustbin monitor"
    git branch -M main
    git remote add origin https://github.com/<your-username>/ai-dustbin.git
    git push -u origin main
Then: repo → Settings → Pages → Source: "Deploy from a branch" → main / (root) → Save.
Site: https://<your-username>.github.io/ai-dustbin/

## Configure
Edit `config.js` (location, apartment names, threshold, ntfy topic).

## Phone alerts
Each resident installs the free **ntfy** app and subscribes to the topic in `config.js`.
Use a long random topic – anyone who knows it can read/post.

## Notes
- Keep the monitoring page open on one always-on device (old phone/tablet) pointed at the bin.
- Browser notifications only fire while that page is open.
