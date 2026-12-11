#!/usr/bin/env node
// reel-poster: turns reels pushed into queue/<id>/ into Instagram posts.
//
//   node scripts/reel.mjs queued            run on push: auto-post, or open an approval issue
//   node scripts/reel.mjs comment           run on an issue comment: /post or /skip
//
// Each reel lives in queue/<id>/ with:
//   reel.mp4      the video (9:16, H.264 + AAC)
//   caption.txt   caption + hashtags
//   state.json    written by this script: pending | posted | skipped | failed
//
// No dependencies; Node 20+.

import fs from "node:fs";
import path from "node:path";

const env = (k, d) => (process.env[k] ?? "").trim() || d;

const CFG = {
  graphHost: env("GRAPH_HOST", "https://graph.facebook.com"),
  uploadHost: env("UPLOAD_HOST", "https://rupload.facebook.com"),
  graphVersion: env("GRAPH_VERSION", "v25.0"),
  igUserId: env("IG_USER_ID"),
  token: env("IG_ACCESS_TOKEN"),
  mode: env("POST_MODE", "approval").toLowerCase(), // "approval" | "auto"
  aiLabel: env("AI_LABEL", "true").toLowerCase() === "true",
  shareToFeed: env("SHARE_TO_FEED", "true").toLowerCase() === "true",
  pollSeconds: Number(env("POLL_SECONDS", "20")),
  pollMaxMinutes: Number(env("POLL_MAX_MINUTES", "10")),
  ghApi: env("GITHUB_API_URL", "https://api.github.com"),
  ghToken: env("GITHUB_TOKEN"),
  repo: env("GITHUB_REPOSITORY"),
  owner: env("GITHUB_REPOSITORY_OWNER"),
  queueDir: path.resolve(env("QUEUE_DIR", "queue")),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log("[reel-poster]", ...a);

// ---------- state ----------

function listReels() {
  if (!fs.existsSync(CFG.queueDir)) return [];
  return fs
    .readdirSync(CFG.queueDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .map((id) => ({ id, dir: path.join(CFG.queueDir, id) }))
    .filter((r) => fs.existsSync(path.join(r.dir, "reel.mp4")));
}

const readState = (r) => {
  const f = path.join(r.dir, "state.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
};
const writeState = (r, s) =>
  fs.writeFileSync(
    path.join(r.dir, "state.json"),
    JSON.stringify({ ...s, updated_at: new Date().toISOString() }, null, 2) + "\n",
  );
const readCaption = (r) => {
  const f = path.join(r.dir, "caption.txt");
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "";
};

// ---------- Instagram Graph API ----------

async function graph(method, pathname, params = {}) {
  const url = new URL(`${CFG.graphHost}/${CFG.graphVersion}/${pathname}`);
  const init = { method, headers: { Authorization: `Bearer ${CFG.token}` } };
  if (method === "GET") {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  } else {
    init.body = new URLSearchParams(
      Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    );
  }
  const res = await fetch(url, init);
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok || body.error) {
    const e = body.error || {};
    throw new Error(
      `Graph ${method} ${pathname} failed (${res.status}): ${e.message || text}` +
        (e.error_subcode ? ` [subcode ${e.error_subcode}]` : ""),
    );
  }
  return body;
}

// Public URL of a file committed to this repo (works when the repo is public).
function publicVideoUrl(videoPath) {
  if (env("VIDEO_URL_FALLBACK", "true").toLowerCase() !== "true" || !CFG.repo) return "";
  const ref = env("GITHUB_SHA", env("GITHUB_REF_NAME", "main"));
  const rel = path.relative(process.cwd(), videoPath).split(path.sep).join("/");
  if (rel.startsWith("..")) return "";
  return `https://raw.githubusercontent.com/${CFG.repo}/${ref}/${rel}`;
}

async function publishReel(videoPath, caption) {
  if (!CFG.igUserId || !CFG.token) throw new Error("IG_USER_ID and IG_ACCESS_TOKEN secrets must be set.");
  const bytes = fs.readFileSync(videoPath);
  if (bytes.length === 0) throw new Error("reel.mp4 is empty.");
  if (bytes.length > 300 * 1024 * 1024) throw new Error("reel.mp4 is over 300 MB.");

  const base = { media_type: "REELS", share_to_feed: CFG.shareToFeed };
  if (caption) base.caption = caption.slice(0, 2200);
  if (CFG.aiLabel) base.is_ai_generated = true;

  // 1+2. resumable upload: create a container, then send the bytes (no public URL needed).
  // Meta only allows this for apps set up with Facebook Login for Business, so if the
  // byte upload is refused, fall back to letting Instagram fetch the committed file.
  let container;
  try {
    container = await graph("POST", `${CFG.igUserId}/media`, { ...base, upload_type: "resumable" });
    log("container", container.id);
    const uploadUrl = container.uri || `${CFG.uploadHost}/ig-api-upload/${CFG.graphVersion}/${container.id}`;
    const up = await fetch(uploadUrl, {
      method: "POST",
      headers: { Authorization: `OAuth ${CFG.token}`, offset: "0", file_size: String(bytes.length) },
      body: bytes,
    });
    const upText = await up.text();
    if (!up.ok) throw new Error(`Video upload failed (${up.status}): ${upText}`);
    log("uploaded", bytes.length, "bytes");
  } catch (e) {
    const url = publicVideoUrl(videoPath);
    if (!url) throw e;
    log("resumable upload failed, falling back to video_url:", e.message);
    container = await graph("POST", `${CFG.igUserId}/media`, { ...base, video_url: url });
    log("container (video_url)", container.id);
  }

  // 3. wait for Instagram to process it
  const deadline = Date.now() + CFG.pollMaxMinutes * 60_000;
  let status = "IN_PROGRESS";
  while (Date.now() < deadline) {
    const s = await graph("GET", container.id, { fields: "status_code,status" });
    status = s.status_code;
    log("status", status);
    if (status === "FINISHED") break;
    if (status === "ERROR" || status === "EXPIRED") throw new Error(`Instagram rejected the video: ${s.status || status}`);
    await sleep(CFG.pollSeconds * 1000);
  }
  if (status !== "FINISHED") throw new Error(`Video still processing after ${CFG.pollMaxMinutes} min.`);

  // 4. publish
  const pub = await graph("POST", `${CFG.igUserId}/media_publish`, { creation_id: container.id });
  let permalink = "";
  try {
    permalink = (await graph("GET", pub.id, { fields: "permalink" })).permalink || "";
  } catch (e) {
    log("could not read permalink:", e.message);
  }
  return { media_id: pub.id, permalink };
}

// ---------- GitHub issues ----------

async function gh(method, pathname, body) {
  const res = await fetch(`${CFG.ghApi}/repos/${CFG.repo}/${pathname}`, {
    method,
    headers: {
      Authorization: `Bearer ${CFG.ghToken}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GitHub ${method} ${pathname} failed (${res.status}): ${text}`);
  return text ? JSON.parse(text) : {};
}

const CAP_START = "<!-- caption-start -->";
const CAP_END = "<!-- caption-end -->";
const FOLDER_RE = /<!-- reel-folder: ([\w.\-]+) -->/;

function issueBody(reel, caption) {
  const server = env("GITHUB_SERVER_URL", "https://github.com");
  const branch = env("GITHUB_REF_NAME", "main");
  const videoLink = `${server}/${CFG.repo}/blob/${branch}/queue/${reel.id}/reel.mp4`;
  return [
    `@${CFG.owner} a new reel is ready: **${reel.id}**`,
    "",
    `Video: ${videoLink} (it was also sent to you in Claude)`,
    "",
    "**Caption** (edit this issue to change it before posting):",
    "",
    CAP_START,
    caption || "(no caption)",
    CAP_END,
    "",
    "Reply **`/post`** to publish it to Instagram, or **`/skip`** to drop it.",
    "",
    `<!-- reel-folder: ${reel.id} -->`,
  ].join("\n");
}

function captionFromIssue(body) {
  const a = body.indexOf(CAP_START);
  const b = body.indexOf(CAP_END);
  if (a === -1 || b === -1 || b < a) return null;
  const c = body.slice(a + CAP_START.length, b).trim();
  return c === "(no caption)" ? "" : c;
}

// ---------- commands ----------

async function cmdQueued() {
  const fresh = listReels().filter((r) => !readState(r));
  if (!fresh.length) return log("nothing new in queue/");
  for (const reel of fresh) {
    const caption = readCaption(reel);
    if (CFG.mode === "auto") {
      log("auto-posting", reel.id);
      try {
        const out = await publishReel(path.join(reel.dir, "reel.mp4"), caption);
        writeState(reel, { status: "posted", ...out });
        log("posted", out.permalink || out.media_id);
      } catch (e) {
        // Fall back to an issue so a retry is one /post away.
        const issue = await gh("POST", "issues", {
          title: `Reel ${reel.id} failed to post`,
          body: `${issueBody(reel, caption)}\n\n**Auto-post failed:**\n\`\`\`\n${e.message}\n\`\`\``,
          labels: ["reel-approval"],
        });
        writeState(reel, { status: "failed", error: e.message, issue: issue.number });
        throw e;
      }
    } else {
      const issue = await gh("POST", "issues", {
        title: `Post reel ${reel.id}?`,
        body: issueBody(reel, caption),
        labels: ["reel-approval"],
      });
      writeState(reel, { status: "pending", issue: issue.number });
      log("approval issue", `#${issue.number}`);
    }
  }
}

async function cmdComment() {
  const event = JSON.parse(fs.readFileSync(env("GITHUB_EVENT_PATH"), "utf8"));
  const { comment, issue } = event;
  const cmd = (comment.body || "").trim().split(/\s+/)[0].toLowerCase();
  if (cmd !== "/post" && cmd !== "/skip") return log("not a command, ignoring");
  if (comment.user.login !== CFG.owner) return log(`ignoring ${cmd} from ${comment.user.login}`);

  const m = (issue.body || "").match(FOLDER_RE);
  if (!m) return log("issue has no reel-folder marker");
  const reel = { id: m[1], dir: path.join(CFG.queueDir, m[1]) };
  const state = readState(reel) || {};
  if (state.status === "posted") {
    await gh("POST", `issues/${issue.number}/comments`, { body: `Already posted: ${state.permalink || state.media_id}` });
    return;
  }

  if (cmd === "/skip") {
    writeState(reel, { ...state, status: "skipped" });
    await gh("POST", `issues/${issue.number}/comments`, { body: "Skipped. Nothing was posted." });
    await gh("PATCH", `issues/${issue.number}`, { state: "closed", state_reason: "not_planned" });
    return;
  }

  const caption = captionFromIssue(issue.body || "") ?? readCaption(reel);
  await gh("POST", `issues/${issue.number}/comments`, { body: "Uploading to Instagram…" });
  try {
    const out = await publishReel(path.join(reel.dir, "reel.mp4"), caption);
    writeState(reel, { ...state, status: "posted", ...out });
    await gh("POST", `issues/${issue.number}/comments`, { body: `Posted ✅ ${out.permalink || `(media id ${out.media_id})`}` });
    await gh("PATCH", `issues/${issue.number}`, { state: "closed", state_reason: "completed" });
  } catch (e) {
    writeState(reel, { ...state, status: "failed", error: e.message });
    await gh("POST", `issues/${issue.number}/comments`, {
      body: `Posting failed ❌\n\n\`\`\`\n${e.message}\n\`\`\`\nFix the problem and comment \`/post\` again.`,
    });
    throw e;
  }
}

const commands = { queued: cmdQueued, comment: cmdComment };
const fn = commands[process.argv[2]];
if (!fn) {
  console.error("usage: node scripts/reel.mjs <queued|comment>");
  process.exit(2);
}
fn().catch((e) => {
  console.error("[reel-poster] ERROR:", e.message);
  process.exit(1);
});
