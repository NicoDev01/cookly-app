import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyGrant, bonusFor, effectiveLimit, validateGrant } from "../convex/limitsModel.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("effective limit adds only the bonus of the requested feature", () => {
  assert.equal(effectiveLimit(60, undefined, "link_imports"), 60);
  assert.equal(effectiveLimit(60, { linkImports: 10 }, "link_imports"), 70);
  assert.equal(effectiveLimit(60, { linkImports: 10 }, "photo_scans"), 60);
  assert.equal(effectiveLimit(60, { linkImports: -5 }, "link_imports"), 60);
});

test("grant and revoke add up and never go below zero", () => {
  const granted = applyGrant(undefined, "link_imports", 10);
  assert.deepEqual(granted, { linkImports: 10 });
  const twice = applyGrant(granted, "photo_scans", 20);
  assert.deepEqual(twice, { linkImports: 10, photoScans: 20 });
  assert.equal(bonusFor(applyGrant(twice, "link_imports", -10), "link_imports"), 0);
  assert.equal(bonusFor(applyGrant(twice, "link_imports", -50), "link_imports"), 0);
});

test("a grant without feature raises imports and photo scans together", () => {
  const both = applyGrant(undefined, "both", 10);
  assert.equal(effectiveLimit(60, both, "link_imports"), 70);
  assert.equal(effectiveLimit(60, both, "photo_scans"), 70);
  assert.equal(effectiveLimit(60, applyGrant(both, "both", -10), "photo_scans"), 60);
  assert.match(read("convex/grants.ts"), /args\.feature \?\? "both"/);
});

test("grant input is validated", () => {
  const ok = { amount: 10, reason: "Feedback", batchId: "feedback-2026-12-mia" };
  assert.equal(validateGrant(ok), null);
  assert.match(validateGrant({ ...ok, amount: 0 }), /amount/);
  assert.match(validateGrant({ ...ok, amount: 2.5 }), /amount/);
  assert.match(validateGrant({ ...ok, amount: 5000 }), /amount/);
  assert.match(validateGrant({ ...ok, reason: "  " }), /reason/);
  assert.match(validateGrant({ ...ok, batchId: "Feedback Mia" }), /batchId/);
  assert.match(validateGrant({ ...ok, batchId: "x:revoke" }), /batchId/);
});

test("every server limit check uses the per-account limit", () => {
  for (const path of ["convex/users.ts", "convex/recipes.ts", "convex/importOperations.ts"]) {
    assert.doesNotMatch(read(path), /FREE_LIMITS\./, `${path} rechnet noch mit dem festen Limit`);
  }
});

test("limit mail is sent at most once per account and feature", () => {
  const email = read("convex/email.ts");
  assert.match(email, /`limit_reached:\$\{userId\}:\$\{feature\}`/);
  assert.match(email, /queueUserEmail\(ctx, limitEmailKey\(user\._id, feature\)/);
  assert.match(email, /`bonus_granted:\$\{batchId\}:\$\{user\._id\}`/);
});

test("grants are internal only and deleted with the account", () => {
  const grants = read("convex/grants.ts");
  assert.doesNotMatch(grants, /\b(query|mutation)\(\{/);
  assert.match(read("convex/accountDeletion.ts"), /query\("importGrants"\)\.withIndex\("by_user"/);
});
