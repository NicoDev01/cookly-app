"use node";

import { getAuthUserId } from "@convex-dev/auth/server";
import { action, internalAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v, type Infer } from "convex/values";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODELS } from "./constants";
import { GEMINI_IMAGE_HEDGE_MS, GEMINI_IMAGE_TIMEOUT_MS, runWithGeminiModelFallback } from "../utils/geminiRetry";
import {
  AI_SCAN_MULTI_PAGE_HINT,
  AI_SCAN_PROMPT_FIXED,
  AI_SCAN_RESPONSE_JSON_SCHEMA,
  normalizeAiScanResult,
  parseGeminiJson,
} from "./photoScanShared";

const GEMINI_KEY = process.env.GEMINI_API_KEY;

const fallbackValidator = v.object({
  title: v.string(),
  category: v.string(),
  prepTimeMinutes: v.number(),
  difficulty: v.string(),
  portions: v.number(),
  image: v.string(),
  imageAlt: v.string(),
});

const recipeScanDocValidator = v.object({
  title: v.string(),
  category: v.string(),
  prepTimeMinutes: v.number(),
  difficulty: v.union(v.literal("Einfach"), v.literal("Mittel"), v.literal("Schwer")),
  portions: v.number(),
  ingredients: v.array(v.object({
    name: v.string(),
    amount: v.optional(v.string()),
  })),
  instructions: v.array(v.object({
    text: v.string(),
    icon: v.optional(v.string()),
  })),
  image: v.string(),
  imageAlt: v.string(),
});

const toBase64 = (buffer: ArrayBuffer): string => {
  return Buffer.from(buffer).toString("base64");
};

export const scanRecipePhoto = action({
  args: {
    storageId: v.id("_storage"),
    fallback: fallbackValidator,
  },
  returns: v.object({ doc: recipeScanDocValidator }),
  handler: async (ctx, args): Promise<{ doc: Infer<typeof recipeScanDocValidator> }> => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) throw new Error("Not authenticated");
    const user = await ctx.runQuery(api.users.getCurrentUser, {});
    if (!user) throw new Error("NOT_AUTHENTICATED");
    // Gleiche Grenzen wie der neue Scan über importOperations: Rate-Limit "photo" und 3 Gemini-Einheiten.
    const rate = await ctx.runMutation(internal.rateLimiter.checkAndConsumeRateLimit, { userId: user._id, bucket: "photo" });
    if (!rate.allowed) throw new Error("RATE_LIMIT_EXCEEDED");
    for (let unit = 0; unit < 3; unit++) {
      if (!await ctx.runMutation(internal.rateLimiter.checkAndConsumeProviderBudget, { provider: "gemini" })) {
        throw new Error("PROVIDER_BUDGET_EXHAUSTED");
      }
    }

    await ctx.runMutation(internal.storageAssets.registerServerAssetForUser, {
      storageId: args.storageId,
      userId: user._id,
      purpose: "photo_scan",
    });
    return await ctx.runAction(internal.photoScan.scanRecipePhotoInternal, {
      userId: user._id,
      ...args,
    });
  },
});

export const scanRecipePhotoInternal = internalAction({
  args: {
    userId: v.id("users"),
    storageId: v.id("_storage"),
    /** Weitere Seiten desselben Rezepts, in Lesereihenfolge. Alle Seiten gehen in eine Gemini-Anfrage. */
    extraStorageIds: v.optional(v.array(v.id("_storage"))),
    fallback: fallbackValidator,
  },
  returns: v.object({ doc: recipeScanDocValidator }),
  handler: async (ctx, args) => {
    const storageIds = [args.storageId, ...(args.extraStorageIds ?? [])];
    for (const storageId of storageIds) {
      await ctx.runQuery(internal.storageAssets.getPendingPhotoScanForUser, { userId: args.userId, storageId });
    }

    if (!GEMINI_KEY) {
      throw new Error("GEMINI_API_KEY is missing in Convex Environment Variables");
    }

    const imageParts = await Promise.all(storageIds.map(async (storageId) => {
      const imageBlob = await ctx.storage.get(storageId);
      if (!imageBlob) throw new Error("Bild konnte nicht aus dem Speicher gelesen werden.");
      const mimeType = imageBlob.type || "image/jpeg";
      if (!mimeType.startsWith("image/")) {
        throw new Error("Die hochgeladene Datei ist kein Bild.");
      }
      return { inlineData: { mimeType, data: toBase64(await imageBlob.arrayBuffer()) } };
    }));
    const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

    const response = await runWithGeminiModelFallback(GEMINI_MODELS.recipeImageScan, (model, abortSignal) =>
      ai.models.generateContent({
        model,
        contents: {
          parts: [
            ...imageParts,
            { text: (imageParts.length > 1 ? AI_SCAN_MULTI_PAGE_HINT : "") + AI_SCAN_PROMPT_FIXED.trim() },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: AI_SCAN_RESPONSE_JSON_SCHEMA,
          temperature: 0,
          httpOptions: { timeout: GEMINI_IMAGE_TIMEOUT_MS },
          abortSignal,
        },
      }),
      {
        delaysMs: [1_000, 2_500],
        hedgeAfterMs: GEMINI_IMAGE_HEDGE_MS,
        onHedge: ({ model }) => console.log("[photo-scan] gemini_hedged", { model }),
      },
    );

    const parsed = parseGeminiJson(response.text);
    const doc = normalizeAiScanResult(parsed, args.fallback);
    for (const storageId of storageIds) {
      await ctx.runMutation(internal.storageAssets.releasePendingAssetForUser, { userId: args.userId, storageId });
    }

    return { doc };
  },
});
