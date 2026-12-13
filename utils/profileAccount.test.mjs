import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanFeedback, cleanUserName } from "../convex/lib/userInput.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("user names are trimmed and limited to 40 characters", () => {
  assert.equal(cleanUserName("  Lena   Berger "), "Lena Berger");
  assert.equal(cleanUserName("   "), null);
  assert.equal(cleanUserName("x".repeat(40)), "x".repeat(40));
  assert.equal(cleanUserName("x".repeat(41)), null);
});

test("feedback needs a message and one address we can reply to", () => {
  const valid = { message: " Mehr Filter bitte ", email: " lena@beispiel.de ", client: "1.6.0 (ios)" };
  assert.deepEqual(cleanFeedback(valid), { message: "Mehr Filter bitte", email: "lena@beispiel.de", client: "1.6.0 (ios)" });
  assert.equal(cleanFeedback({ ...valid, message: "  " }), null);
  assert.equal(cleanFeedback({ ...valid, message: "x".repeat(4_001) }), null);
  for (const email of ["", "lena", "a@b", "a@b.de, c@d.de", "Lena <a@b.de>", "a@b.de\nBcc: c@d.de"]) {
    assert.equal(cleanFeedback({ ...valid, email }), null, email);
  }
});

test("a chosen name survives the next Google login", () => {
  const callback = read("convex/auth.ts").split("afterUserCreatedOrUpdated(")[1];
  const restore = callback.indexOf("{ name: user.customName }");
  // Vor dem frühen return, der alle Anbieter außer Passwort überspringt.
  assert.ok(restore > 0 && restore < callback.indexOf('provider.id !== "password"'));
  assert.match(read("convex/users.ts"), /patch\(user\._id, \{ name, customName: name/);
});

test("feedback is rate limited and not kept after delivery", () => {
  assert.match(read("convex/users.ts"), /consumeRateLimit\(ctx, user\._id, "feedback"\)/);
  assert.match(read("convex/integrations.ts"), /!failed && job\.kind === "feedback" \? \{ payload: \{\} \}/);
});
