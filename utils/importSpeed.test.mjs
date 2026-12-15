import assert from "node:assert/strict";
import test from "node:test";
import { runAttemptPlan } from "../convex/lib/attemptPlan.ts";
import { resolveTiktokShortLink } from "../convex/lib/tiktokContent.ts";

/** Verzögerung, die der Test selbst auslöst (keine echten Timer). */
const manualDelay = () => {
  const timers = [];
  const delay = () => {
    let fire;
    const promise = new Promise((resolve) => { fire = resolve; });
    timers.push(fire);
    return { promise, cancel: () => {} };
  };
  return { delay, fireAll: () => timers.forEach((fire) => fire()) };
};

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};

const attempts = [{ label: "primary", hedgeAfterMs: 15_000 }, { label: "fallback" }];
const baseOptions = { shouldRetry: (best) => !best, canStart: () => true, canHedge: () => true };

test("Instagram: meldet der erste Actor „privat/gelöscht“, startet kein zweiter", async () => {
  let postGone = false;
  const started = [];
  const { delay } = manualDelay();
  const result = await runAttemptPlan(attempts, {
    ...baseOptions,
    delay,
    stop: () => postGone,
    run: async (attempt) => {
      started.push(attempt.label);
      postGone = true;
      return null;
    },
  });
  assert.deepEqual(started, ["primary"]);
  assert.equal(result.attemptsStarted, 1);
});

test("Instagram: läuft der zweite Actor schon parallel, wird er bei „privat/gelöscht“ abgebrochen", async () => {
  let postGone = false;
  const primary = deferred();
  const { delay, fireAll } = manualDelay();
  const fallback = deferred();
  let fallbackAborted = false;
  const plan = runAttemptPlan(attempts, {
    ...baseOptions,
    delay,
    stop: () => postGone,
    run: (attempt, signal) => {
      if (attempt.label === "primary") return primary.promise;
      signal.addEventListener("abort", () => { fallbackAborted = true; fallback.resolve(null); });
      return fallback.promise;
    },
  });
  await Promise.resolve();
  fireAll(); // Hedge-Zeit erreicht: der zweite Actor startet
  await new Promise((resolve) => setImmediate(resolve));
  postGone = true;
  primary.resolve(null);
  // Ohne Abbruch wartet der Plan auf den zweiten Actor (live bis zu 80 s).
  const finished = await Promise.race([plan.then(() => true), new Promise((resolve) => setImmediate(() => resolve(false)))]);
  fallback.resolve(null);
  assert.equal((await plan).hedged, true);
  assert.equal(fallbackAborted, true);
  assert.equal(finished, true);
});

test("TikTok: Kurzlink wird über die Weiterleitung aufgelöst, ohne die Videoseite zu laden", async () => {
  const target = "https://www.tiktok.com/@koch/video/7300000000000000000?_r=1";
  const requested = [];
  const fakeFetch = async (url, init = {}) => {
    requested.push(url);
    if (url.startsWith("https://vm.tiktok.com/")) {
      if (init.redirect === "manual") return new Response(null, { status: 301, headers: { location: target } });
      requested.push(target); // fetch folgt der Weiterleitung und ruft die Videoseite ab
      return Object.defineProperty(new Response("<html>Videoseite</html>"), "url", { value: target });
    }
    throw new Error(`unerwarteter Abruf: ${url}`);
  };
  const resolved = await resolveTiktokShortLink("https://vm.tiktok.com/ZGxABCdef/", AbortSignal.timeout(1000), fakeFetch);
  assert.equal(resolved, target);
  assert.deepEqual(requested, ["https://vm.tiktok.com/ZGxABCdef/"]);
});
