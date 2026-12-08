// rikkikimacovich.ca Worker.
// - Serves the site's files (from dist/, see deploy.sh).
// - On the home page, fills in "Recent thoughts" with tweets saved in KV.
// - Once a day, reads @rikkikimo's latest tweets from the X API and saves the ones that pass worker/rules.json.
//
// Needs the secret X_BEARER_TOKEN (set with `npx wrangler secret put X_BEARER_TOKEN`).
// Until it's set, nothing is fetched and the section stays hidden.

import rules from "./rules.json";

const USERNAME = "rikkikimo";
const POOL = "pool";   // tweets that passed the basic rules, newest first
const POOL_SIZE = 10;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Run the tweet check now instead of waiting for 6am: `curl -X POST https://rikkikimacovich.ca/__refresh`.
    // At most once every 10 minutes, and it only pays for tweets that are new, so it can't run up the X bill.
    if (url.pathname === "/__refresh" && request.method === "POST") {
      const last = Number(await env.THOUGHTS.get("lastManual")) || 0;
      if (Date.now() - last < 10 * 60 * 1000) return new Response("too soon, try again in a few minutes\n", { status: 429 });
      await env.THOUGHTS.put("lastManual", String(Date.now()));
      const log = await refresh(env);
      return new Response(log + "\n");
    }

    const res = await env.ASSETS.fetch(request);
    if (url.pathname !== "/" || !(res.headers.get("content-type") || "").includes("text/html")) return res;

    const items = choose((await env.THOUGHTS.get(POOL, "json")) || []);
    if (!items.length) return res; // section stays hidden

    const html = items.map(t =>
      `<a class="post-link" href="${esc(t.url)}" target="_blank" rel="noopener"><b>${esc(t.date)}</b><div>${esc(t.text)}</div></a>`
    ).join("");

    return new HTMLRewriter()
      .on("[data-thoughts]", { element(el) { el.removeAttribute("hidden"); } })
      .on("[data-thoughts-list]", { element(el) { el.setInnerContent(html, { html: true }); } })
      .transform(res);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env));
  },
};

// Which tweets show: pinned first, then the newest that pass the rules.
// Done on each page view, so a change to rules.json applies as soon as it's deployed.
function choose(pool) {
  const pins = rules.pin || [];
  const pinned = pins.map(id => pool.find(t => t.id === id)).filter(Boolean);
  const rest = pool.filter(t => !pins.includes(t.id) && passes(t));
  return [...pinned, ...rest].slice(0, rules.show || 2);
}

// X charges per tweet returned, so each daily check only asks for tweets newer than the last one seen
// (usually 0-3), and keeps a small pool of earlier ones to fall back on.
async function refresh(env) {
  const token = env.X_BEARER_TOKEN;
  if (!token) { console.log("X_BEARER_TOKEN not set; skipping"); return "X_BEARER_TOKEN not set"; }
  const headers = { Authorization: `Bearer ${token}` };
  const get = async (path) => {
    const r = await fetch(`https://api.x.com/2/${path}`, { headers });
    if (!r.ok) throw new Error(`${path.split("?")[0]} ${r.status} ${await r.text()}`);
    return r.json();
  };

  try {
    // look up the account's numeric ID once, then remember it
    let userId = await env.THOUGHTS.get("userId");
    if (!userId) {
      userId = (await get(`users/by/username/${USERNAME}`)).data.id;
      await env.THOUGHTS.put("userId", userId);
    }

    const sinceId = await env.THOUGHTS.get("sinceId");
    const fields = "created_at,note_tweet,referenced_tweets";
    const fresh = [];
    let next = null, pages = 0;
    do {
      const q = new URLSearchParams({
        exclude: "replies,retweets", // no replies (incl. your own thread continuations), no reposts
        "tweet.fields": fields,
        // first ever check: one page of 20 to start the pool; after that only what's new since last time
        max_results: sinceId ? "5" : "20",
      });
      if (sinceId) q.set("since_id", sinceId);
      if (next) q.set("pagination_token", next);
      const body = await get(`users/${userId}/tweets?${q}`);
      fresh.push(...(body.data || []));
      next = sinceId ? body.meta && body.meta.next_token : null; // keep paging only while there are more new ones
    } while (next && ++pages < 10);

    let pool = (await env.THOUGHTS.get(POOL, "json")) || [];
    for (const t of fresh) {
      const item = toItem(t);
      if (item && !pool.some(p => p.id === item.id)) pool.push(item);
    }

    // a pinned tweet older than the pool: fetch it once on its own
    for (const id of rules.pin || []) {
      if (pool.some(p => p.id === id)) continue;
      const item = toItem((await get(`tweets/${id}?tweet.fields=${fields}`)).data, true);
      if (item) pool.push(item);
    }

    pool.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
    const pins = rules.pin || [];
    pool = pool.filter((t, i) => i < POOL_SIZE || pins.includes(t.id));

    await env.THOUGHTS.put(POOL, JSON.stringify(pool));
    if (fresh.length) {
      const newest = fresh.map(t => BigInt(t.id)).reduce((a, b) => (b > a ? b : a));
      await env.THOUGHTS.put("sinceId", String(newest));
    }
    const msg = `fetched ${fresh.length} new; showing ${choose(pool).map(t => t.id).join(", ")}`;
    console.log(msg);
    return msg;
  } catch (e) {
    console.log("refresh failed:", e.message);
    return "refresh failed: " + e.message;
  }
}

// A tweet goes in the pool if it's long enough and not a reply or repost. Hide rules are applied when choosing,
// so un-hiding a tweet later still works.
function toItem(t, forced = false) {
  if (!t) return null;
  const refs = (t.referenced_tweets || []).map(x => x.type);
  if (!forced && (refs.includes("replied_to") || refs.includes("retweeted"))) return null;
  const text = clean((t.note_tweet && t.note_tweet.text) || t.text);
  if (!forced && text.length <= (rules.minLength || 200)) return null;
  return { id: t.id, text, date: fmtDate(t.created_at), url: `https://x.com/${USERNAME}/status/${t.id}` };
}

function passes(t) {
  if ((rules.hide || []).includes(t.id)) return false;
  if ((rules.hideIfContains || []).some(s => t.text.toLowerCase().includes(s.toLowerCase()))) return false;
  return t.text.length > (rules.minLength || 200);
}

// X sends text HTML-escaped, with t.co links for media and quoted tweets at the end; drop those
function clean(s) {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/(\s*https:\/\/t\.co\/\S+)+\s*$/, "")
    .trim();
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// exported for the local test
export { refresh, choose, passes, clean };
