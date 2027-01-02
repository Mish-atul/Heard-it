# Deploy to the Sprite

Organization: `atul-mishra`. Sprite: `heard-it`.

## 1. Connectors (a person does this, in the dashboard)

Fly.io dashboard → `atul-mishra` → Sprites → Connectors → Add connector.

1. **Pinecone:** paste the Pinecone API key.
2. **Google Gemini:** paste the Gemini API key.
3. On each one, open the access settings, turn off **Allow all sprites**, set **Name Prefix** to `heard-it`, and save. A connector with no policy refuses every Sprite.

Paste keys only in the dashboard. Never in a chat, a file or the Sprite.

## 2. Check the Sprite can use them

```bash
fly sprites exec -o atul-mishra -s heard-it -- sprite-env connectors find pinecone
fly sprites exec -o atul-mishra -s heard-it -- sprite-env connectors find gemini
```

Both must say `"match": "connected"`. Read `usage_snippet` for Gemini. If its path has no `/v1beta`, the service needs `GEMINI_PREFIX` set to match.

## 3. Copy the app

From this folder:

```bash
npm test
tar --exclude=node_modules --exclude=data --exclude=.git --exclude=app.tar -cf app.tar .
fly sprites file push -o atul-mishra -s heard-it ./app.tar /tmp/app.tar
fly sprites exec -o atul-mishra -s heard-it -- sh -lc 'mkdir -p /home/sprite/heard-it && tar -xf /tmp/app.tar -C /home/sprite/heard-it && node --version'
```

Node must be 20 or later.

## 4. Make the index, then test the real models

```bash
fly sprites exec -o atul-mishra -s heard-it -- sh -lc 'cd /home/sprite/heard-it && node setup.mjs'
fly sprites exec -o atul-mishra -s heard-it --timeout 10m -- sh -lc 'cd /home/sprite/heard-it && node check.mjs'
```

The aim is 17 or more of 20, with **0 or 1 wrong accusations**. Being accused wrongly is worse than a miss.

- Too many misses and "looked at 0": lower `MATCH_FLOOR` (default 0.35).
- Wrong accusations: tighten the "same event" rule in `lib/brain.mjs`. Don't edit the test pairs.

## 5. Go live

```bash
fly sprites services register -o atul-mishra -s heard-it http --port 8080 --cwd /home/sprite/heard-it -- sh -lc 'exec node server.mjs'
fly sprites info -o atul-mishra heard-it
```

Open the URL while signed in to Fly and try it. Then make it public:

```bash
fly sprites config update -o atul-mishra heard-it --url-auth public
```

Open it in a private window and on a phone. Tell one story, wait for the Sprite to sleep, and check Gill still remembers it.

## 6. The night shift

```bash
fly sprites automations create -o atul-mishra -s heard-it gill-night --cron '30 23 * * *' --timezone Asia/Kolkata --paused --after sleep_if_woken --timeout 5m --exec -- sh -lc 'cd /home/sprite/heard-it && node night.mjs'
fly sprites automations run -o atul-mishra -s heard-it gill-night
fly sprites automations get -o atul-mishra -s heard-it gill-night
fly sprites automations resume -o atul-mishra -s heard-it gill-night
```

Run it once by hand, check that it worked and that "While you were out" shows on the page, then resume it.

## 7. Keep it alive until 7 January

Judges look between 4 and 7 January. Without a card you get $1 of credit for 7 days, and then the Sprite stops. Check the balance every day. Record the video early, so there's proof even if the site goes down.

## The family's Sprite

The gossip game needs a second Sprite, with the same files in `/home/sprite/heard-it-next`.

```bash
fly sprites create -o atul-mishra the-family --skip-console --idle-timeout 10m
fly sprites services register -o atul-mishra -s the-family http --port 8080 --cwd /home/sprite/heard-it-next -- sh -lc 'exec node family/server.mjs'
fly sprites services register -o atul-mishra -s the-family evidence --port 8081
fly sprites config update -o atul-mishra the-family --url-auth public
fly sprites grants create gill-reads-evidence -o atul-mishra --source heard-it --target the-family/evidence
```

Gill's server needs `FAMILY_URL`, the family's public address. He reaches the evidence at `http://evidence--the-family.sprite.internal`, which works only because of the grant.
