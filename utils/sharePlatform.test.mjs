import assert from "node:assert/strict";
import test from "node:test";
import { preferredSharePlatform } from "./sharePlatform.ts";

test("nimmt die erste Onboarding-Quelle mit Teilen-Film", () => {
  assert.equal(preferredSharePlatform(["tiktok", "instagram"]), "tiktok");
  assert.equal(preferredSharePlatform(["photo", "pinterest", "web"]), "web");
});

test("fällt ohne passende Quelle auf Instagram zurück", () => {
  assert.equal(preferredSharePlatform(undefined), "instagram");
  assert.equal(preferredSharePlatform([]), "instagram");
  assert.equal(preferredSharePlatform(["youtube", "handwritten"]), "instagram");
});
