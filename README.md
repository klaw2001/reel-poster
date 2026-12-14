# reel-poster

The reel-making pipeline (research, script, voice, render, caption) lives in `ai-explainer-reels/`; see its README and `skill/ai-explainer-reel/SKILL.md`. It doesn't touch the workflows below.

Posts the daily reel from Claude to Instagram, either after you approve it or automatically.

```
Claude scheduled task ──git push──▶ queue/<date>/reel.mp4 + caption.txt
                                        │
                          GitHub Action "Reel queued"
                     ┌──────────────────┴──────────────────┐
              POST_MODE=approval                     POST_MODE=auto
     opens issue "Post reel <date>?"            uploads + publishes now
     you reply /post  or  /skip
              │
     GitHub Action "Reel approve" ──▶ Instagram (resumable upload → publish)
     comments the permalink, closes the issue
```

The video goes to Meta's upload endpoint first. If Instagram refuses that upload, Instagram fetches the video from this repo's public raw URL instead, so keep this repo public. Each reel's result is saved in `queue/<date>/state.json`.

## One-time setup (about 15 minutes)

### 1. Instagram account
- Make the account **Professional** (Creator or Business).
- **Link it to a Facebook Page** (Instagram → Settings → Accounts Centre, or from the Page's settings). A new empty Page is fine.

### 2. Meta app
1. Go to <https://developers.facebook.com/apps> → **Create app** → type **Business**.
2. Add the **Instagram** product and choose **API setup with Facebook login**.
3. Keep the app in **Development** mode. You're the app admin, so it can post to your own account without App Review.
4. Copy the **App ID** and **App Secret** (App settings → Basic).

### 3. Get a token that doesn't expire
1. Open **Graph API Explorer** (<https://developers.facebook.com/tools/explorer>), select your app, and click **Generate Access Token** with these permissions:
   `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`
   (also add `business_management` if your Page is in Business Manager).
2. On your computer:
   ```bash
   APP_ID=xxx APP_SECRET=xxx USER_TOKEN=xxx node scripts/get-token.mjs
   ```
   It prints `IG_USER_ID` and `IG_ACCESS_TOKEN`. A Page token made this way doesn't expire. It only stops working if you change your Facebook password or remove the app.

### 4. GitHub repo settings
- **Settings → Secrets and variables → Actions → Secrets:** add `IG_USER_ID` and `IG_ACCESS_TOKEN`.
- **Variables** (optional):
  | Variable | Values | Default |
  |---|---|---|
  | `POST_MODE` | `approval` / `auto` | `approval` |
  | `AI_LABEL` | `true` / `false`: adds Instagram's "AI info" label (the voice is AI) | `true` |
- **Settings → Actions → General → Workflow permissions:** choose **Read and write**.
- Install the **GitHub mobile app** so approval issues show up as push notifications.

### 5. Test it
**Actions → Check Instagram connection → Run workflow.** It should print your username and today's posting quota. It doesn't post anything.

## Daily use
- **Approval mode:** you get the MP4 in Claude and a GitHub issue. If you want a different caption, edit the caption in the issue first. Then comment `/post` or `/skip`. Only comments from you are acted on.
- **Auto mode:** set `POST_MODE=auto`. If a post fails, an issue is opened with the error, and commenting `/post` retries it.
- **Manual queue:** drop `queue/<anything>/reel.mp4` + `caption.txt`, push, and it goes through the same flow.
