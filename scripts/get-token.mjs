#!/usr/bin/env node
// One-time setup helper. Run on your own computer, NOT in CI:
//
//   APP_ID=... APP_SECRET=... USER_TOKEN=... node scripts/get-token.mjs
//
// USER_TOKEN is the short-lived token from Graph API Explorer with:
//   instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement
//
// Prints the Page access token (never expires when made from a long-lived user token)
// and the Instagram account id: paste them into the repo secrets
// IG_ACCESS_TOKEN and IG_USER_ID.

const V = process.env.GRAPH_VERSION || "v25.0";
const { APP_ID, APP_SECRET, USER_TOKEN } = process.env;
if (!APP_ID || !APP_SECRET || !USER_TOKEN) {
  console.error("Set APP_ID, APP_SECRET and USER_TOKEN.");
  process.exit(2);
}

async function get(path, params) {
  const url = new URL(`https://graph.facebook.com/${V}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const body = await (await fetch(url)).json();
  if (body.error) throw new Error(`${path}: ${body.error.message}`);
  return body;
}

const long = await get("oauth/access_token", {
  grant_type: "fb_exchange_token",
  client_id: APP_ID,
  client_secret: APP_SECRET,
  fb_exchange_token: USER_TOKEN,
});

const pages = await get("me/accounts", {
  fields: "id,name,access_token,instagram_business_account{id,username}",
  access_token: long.access_token,
});

const linked = (pages.data || []).filter((p) => p.instagram_business_account);
if (!linked.length) {
  console.error(
    "None of your Facebook Pages has an Instagram professional account linked.\n" +
      "Link one in Instagram: Settings > Account type and tools / Accounts Centre > connect a Facebook Page.",
  );
  process.exit(1);
}

for (const p of linked) {
  const ig = p.instagram_business_account;
  console.log(`\nPage: ${p.name}  ->  Instagram @${ig.username}`);
  console.log(`IG_USER_ID      = ${ig.id}`);
  console.log(`IG_ACCESS_TOKEN = ${p.access_token}`);
}
console.log("\nPaste both into GitHub: repo Settings > Secrets and variables > Actions > New repository secret.");
