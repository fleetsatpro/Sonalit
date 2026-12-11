#!/usr/bin/env node
import assert from "node:assert/strict";

const sources = [
  { country: "TZ", name: "The Citizen Tanzania", url: "https://www.thecitizen.co.tz/rss.xml" },
  { country: "TZ", name: "TanzaniaInvest", url: "https://tanzaniainvest.com/feed" },
  { country: "RW", name: "The New Times Rwanda", url: "https://www.newtimes.co.rw/rssFeed/14" },
  { country: "RW", name: "RealRwanda", url: "https://realrwanda.rw/en/rss/category/rwanda" },
  { country: "RW", name: "TheUpdate Rwanda Security", url: "https://theupdate.co.rw/rss/category/security" },
  { country: "RW", name: "RFI Rwanda", url: "https://www.rfi.fr/en/tag/rwanda/rss" },
];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function check(source) {
  let lastError = "unknown_feed_error";
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(source.url, {
        redirect: "follow",
        signal: AbortSignal.timeout(12_000),
        headers: {
          accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.1",
          "user-agent": "Sonalit-Intel-Feed-Health/1.0",
        },
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const body = await response.text();
      if (body.length > 2_000_000) throw new Error("feed response exceeded 2 MB safety cap");
      if (!/<(?:rss|feed)(?:\\s|>)/i.test(body)) throw new Error("response is not RSS/Atom XML");
      const items = (body.match(/<(?:item|entry)(?:\\s|>)/gi) || []).length;
      if (items < 1) throw new Error("feed contains no RSS items or Atom entries");
      return { ...source, ok: true, status: response.status, items, finalUrl: response.url };
    } catch (error) {
      lastError = String(error?.message || error);
      if (attempt < 2) await delay(900);
    }
  }
  return { ...source, ok: false, error: lastError };
}

const results = [];
for (let offset = 0; offset < sources.length; offset += 2) {
  results.push(...await Promise.all(sources.slice(offset, offset + 2).map(check)));
}

const tanzaniaHealthy = results.filter((item) => item.country === "TZ" && item.ok).length;
const rwandaHealthy = results.filter((item) => item.country === "RW" && item.ok).length;
console.log(JSON.stringify({
  checkedAt: new Date().toISOString(),
  results,
  healthy: { TZ: tanzaniaHealthy, RW: rwandaHealthy },
  required: { TZ: 1, RW: 2 },
}, null, 2));

assert.ok(tanzaniaHealthy >= 1, "No direct Tanzania publisher RSS feed is healthy");
assert.ok(rwandaHealthy >= 2, "Fewer than two independent Rwanda publisher RSS feeds are healthy");
console.log("PASS: independent Tanzania and Rwanda publisher RSS feeds are reachable and parseable.");
