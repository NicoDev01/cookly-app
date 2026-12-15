"use node";
import { action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { reportExtractingPhase, type SocialImportResult } from "./socialImport";
import { v } from "convex/values";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODELS, RECIPE_CATEGORIES } from "./constants";
import { createImportTimer } from "./importTiming";
import { runLegacyImport } from "./legacyImport";
import { GEMINI_TEXT_HEDGE_MS, GEMINI_TEXT_TIMEOUT_MS, isRetryableGeminiError, runWithGeminiModelFallback } from "../utils/geminiRetry";
import { extractPageText, extractRecipeFromHtml, type PageRecipe } from "../utils/recipeJsonLd";
import { buildFastRecipe, type FastPathResult } from "../utils/recipeFastPath";
import { fetchRemotePage } from "./remoteImages";
import { websiteCacheKey } from "./lib/importCacheKey";

const JINA_API_KEY = process.env.JINA_API_KEY;
/** Direktabruf der Seite: typisch < 1 s. Danach Jina als Fallback (4–12 s gemessen, Nov. 2026). */
const PAGE_FETCH_TIMEOUT_MS = 5_000;

type PageResult = PageRecipe & { source: "jsonld" | "text"; fast?: FastPathResult };

/**
 * Rezept aus dem JSON-LD der Seite samt Schnellweg-Prüfung, sonst lesbarer Seitentext, oder null
 * (gesperrt, kein Rezept-Markup, Timeout). Passt das JSON-LD nicht zur Seite (eingebettetes Fremd-Rezept),
 * zählt nur der Seitentext.
 */
const readPageRecipe = async (url: string): Promise<PageResult | null> => {
    try {
        const { html } = await fetchRemotePage(url, PAGE_FETCH_TIMEOUT_MS);
        const recipe = extractRecipeFromHtml(html);
        const fast = recipe ? buildFastRecipe(recipe.schema) : undefined;
        if (recipe && !fast?.issues.includes("title_mismatch")) return { ...recipe, source: "jsonld", fast };
        const page = extractPageText(html);
        return page ? { ...page, source: "text" } : null;
    } catch (error) {
        console.warn("Direct page fetch failed, falling back to Jina", error instanceof Error ? error.message : String(error));
        return null;
    }
};
const GEMINI_KEY = process.env.GEMINI_API_KEY;

interface ExtractedRecipe {
    title: string;
    category: string;
    prepTimeMinutes: number;
    difficulty: "Einfach" | "Mittel" | "Schwer";
    portions: number;
    ingredients: Array<{ name: string; amount: string }>;
    instructions: Array<{ text: string; icon?: string }>;
    imageKeywords?: string;
}

const parseRecipe = (value: string): ExtractedRecipe => {
    const raw = JSON.parse(value.replace(/```json/g, "").replace(/```/g, "").trim()) as Partial<ExtractedRecipe>;
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    const ingredients = Array.isArray(raw.ingredients)
        ? raw.ingredients
            .filter((item) => typeof item?.name === "string" && item.name.trim())
            .map((item) => ({
                name: item.name.trim(),
                amount: typeof item.amount === "string" ? item.amount.trim() : "",
            }))
        : [];
    const instructions = Array.isArray(raw.instructions)
        ? raw.instructions
            .filter((item) => typeof item?.text === "string" && item.text.trim())
            .map((item) => ({
                text: item.text.trim(),
                ...(typeof item.icon === "string" && item.icon.trim() ? { icon: item.icon.trim() } : {}),
            }))
        : [];
    if (!title || !ingredients.length || !instructions.length) {
        throw new Error("INCOMPLETE_RECIPE");
    }
    const prepTimeMinutes = Number(raw.prepTimeMinutes);
    const portions = Number(raw.portions);
    return {
        title,
        category: (RECIPE_CATEGORIES as readonly string[]).includes(raw.category ?? "")
            ? raw.category!
            : "Sonstiges",
        prepTimeMinutes: Number.isFinite(prepTimeMinutes) && prepTimeMinutes > 0
            ? Math.round(prepTimeMinutes)
            : 30,
        difficulty: ["Einfach", "Mittel", "Schwer"].includes(raw.difficulty ?? "")
            ? raw.difficulty!
            : "Mittel",
        portions: Number.isFinite(portions) && portions > 0 ? Math.round(portions) : 4,
        ingredients,
        instructions,
        imageKeywords: typeof raw.imageKeywords === "string" ? raw.imageKeywords.trim() : undefined,
    };
};


export function buildWebsitePrompt(pageTitle: string, markdown: string) {
    return WEBSITE_RECIPE_PROMPT
        // Als Funktion: Sonst würden Muster wie "$&" im Seitentext als Ersetzungsbefehl gelesen.
        .replace("{{TITLE}}", () => pageTitle)
        .replace("{{MARKDOWN}}", () => markdown);
}

const WEBSITE_RECIPE_PROMPT = `
Extrahiere aus diesem Rezept-Inhalt ein strukturiertes Rezept.

Seitentitel: {{TITLE}}

Inhalt (Markdown):
{{MARKDOWN}}

Format:
{
  "title": "Rezeptname (nutze den Seitentitel als Basis, falls sinnvoll)",
  "category": "Eine der folgenden Kategorien (NUR eine davon wählen): Pasta, Salat, Suppe, Fleisch, Fisch, Vegetarisch, Vegan, Backen, Dessert, Frühstück, Snack, Beilage, Getränke, Sonstiges",
  "prepTimeMinutes": Zahl (geschätzt wenn nicht angegeben),
  "difficulty": "Einfach" | "Mittel" | "Schwer",
  "portions": Zahl (Standard 4 wenn nicht angegeben),
  "ingredients": [{"name": "Zutat inkl. Zusatz wie 'gewürfelt' oder 'in Scheiben'", "amount": "Nur Menge und Einheit, z. B. '200 g', '1 EL', 'etwas'"}],
  "instructions": [{"text": "Schrittbeschreibung", "icon": "passendes Material Symbol Icon (snake_case)"}],
  "imageKeywords": "Kurze englische Beschreibung für Bildsuche"
}

Wähle für die Icons passende Material Symbols aus (z.B. outdoor_grill, timer, restaurant, blender, oven_gen, skillet, cookie, local_pizza, set_meal, soup_kitchen, flatware, egg, kitchen, microwave).
Antworte NUR mit dem JSON.
`;

export const scrapeWebsite = action({
  args: { url: v.string() },
  handler: (ctx, args): Promise<Id<"recipes">> => runLegacyImport(ctx, "website", args.url),
});

export const scrapeWebsiteInternal = internalAction({
    args: { userId: v.id("users"), url: v.string(), operationId: v.optional(v.string()) },
    handler: async (ctx, args): Promise<SocialImportResult> => {
        const timer = createImportTimer("website", { url: args.url });
        if (!JINA_API_KEY) throw new Error("JINA_API_KEY is missing in Convex Environment Variables");
        if (!GEMINI_KEY) throw new Error("GEMINI_API_KEY is missing in Convex Environment Variables");
        timer.mark("env_checked");

        timer.mark("authenticated");
        timer.mark("rate_limit_checked");

        // Seite schon laden, während der Duplikat-Check läuft (spart ~0,4 s); readPageRecipe wirft nie.
        const pagePromise = readPageRecipe(args.url);

        // Check if we already have this recipe to save costs and time
        const existing = await ctx.runQuery(internal.recipes.getBySourceUrlForUser, { userId: args.userId, url: args.url });
        if (existing) {
            console.log(`Recipe already exists for ${args.url}, returning existing ID.`);
            timer.mark("dedupe_hit");
            timer.summary({ result: "existing_recipe" });
            return { recipeId: existing._id };
        }
        timer.mark("dedupe_miss");

        console.log(`Starting website import for: ${args.url}`);

        // ============================================================
        // 3. Fetch Content via Jina AI Reader mit Graceful Degradation
        // ============================================================
        let pageTitle = "";
        let markdown = "";
        let pageImageUrl = "";

        const pageRecipe = await pagePromise;
        const fast = pageRecipe?.fast;
        if (pageRecipe) timer.mark("fast_path_checked", { issues: fast?.issues.join(",") || "none" });

        // Schnellweg: vollständiges, deutsches schema.org-Rezept mit klarer Kategorie braucht kein Gemini.
        if (fast?.recipe && fast.issues.length === 0) {
            const payload = buildPayload(fast.recipe, pageRecipe?.image, args.url);
            timer.summary({ result: "created", path: "jsonld_fast" });
            return { payload, ...cacheInfo(args.url) };
        }

        if (pageRecipe) {
            pageTitle = pageRecipe.title;
            markdown = pageRecipe.content;
            pageImageUrl = pageRecipe.image ?? "";
            timer.mark(pageRecipe.source === "jsonld" ? "page_jsonld_extracted" : "page_text_extracted", { markdownLength: markdown.length, hasPageImage: !!pageImageUrl });
            await reportExtractingPhase(ctx, args, pageImageUrl);
        } else {
            timer.mark("page_jsonld_missing");
        }

        if (!pageRecipe) try {
            const jinaUrl = `https://r.jina.ai/${encodeURIComponent(args.url)}`;

            const jinaResponse = await fetch(jinaUrl, {
                headers: {
                    "Authorization": `Bearer ${JINA_API_KEY}`,
                    "Accept": "application/json",
                    "X-Timeout": "10", // Jina server-side timeout: 10 seconds
                },
                signal: AbortSignal.timeout(15000), // Client-side timeout: 15 seconds
            });

            if (!jinaResponse.ok) {
                throw new Error(`Jina AI request failed (${jinaResponse.status})`);
            }

            const jinaData = await jinaResponse.json();

            if (!jinaData.data) {
                throw new Error("Jina AI returned no data");
            }

            pageTitle = jinaData.data.title || "";
            markdown = jinaData.data.content || "";
            
            // ============================================================
            // Bild-Extraktion mit mehreren Fallbacks
            // 1. Jina-eigenes Images-Array
            // 2. OpenGraph/Twitter Metadaten aus dem Metadata-Objekt
            // 3. Flache Metadaten-Felder (thumbnail, image, ogImage)
            // 4. Regex-Extraktion aus dem Markdown
            // ============================================================
            const metadata = jinaData.data.metadata || {};
            pageImageUrl = jinaData.data.images?.[0] || "";

            if (!pageImageUrl) {
                // Brackets für Felder mit Doppelpunkt (og:image)
                pageImageUrl = 
                    metadata["og:image"] || 
                    metadata["og:image:secure_url"] || 
                    metadata["twitter:image"] ||
                    jinaData.data.image || 
                    jinaData.data.thumbnail || 
                    jinaData.data.ogImage || "";
            }

            if (!pageImageUrl && markdown) {
                // Sucht nach dem ersten Markdown-Bild: ![alt](url)
                const imageMatch = markdown.match(/!\[.*?\]\((https?:\/\/[^)\s]+)\)/);
                if (imageMatch && imageMatch[1]) {
                    pageImageUrl = imageMatch[1];
                    console.log(`Image extracted via Regex from Markdown: ${pageImageUrl}`);
                }
            }

            console.log(`Extracted content. Title: "${pageTitle}", Image: "${pageImageUrl ? 'found' : 'missing'}", Markdown length: ${markdown.length} chars`);
            timer.mark("jina_extracted", { markdownLength: markdown.length, hasPageImage: !!pageImageUrl });
            await reportExtractingPhase(ctx, args, pageImageUrl);

        } catch (jinaError) {
            console.error("Jina AI error:", jinaError);

            // Graceful Degradation: Fallback auf manuelle Eingabe
            throw new Error(JSON.stringify({
                type: "API_UNAVAILABLE",
                service: "jina",
                fallbackMode: "manual",
                prefillUrl: args.url,
                message: "Der Website-Import-Service ist gerade nicht verfügbar. Bitte gib das Rezept manuell ein.",
            }));
        }

        // 2. Limit markdown to prevent Gemini context overflow (max 50K chars)
        const truncatedMarkdown = markdown.slice(0, 50000);
        timer.mark("markdown_truncated", { truncatedLength: truncatedMarkdown.length });

        // ============================================================
        // 4. Parse with Gemini mit Graceful Degradation
        // ============================================================
        let recipeData: ExtractedRecipe;

        try {
            const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });
            const prompt = buildWebsitePrompt(pageTitle, truncatedMarkdown);

            const result = await runWithGeminiModelFallback(GEMINI_MODELS.recipeTextExtraction, (model, abortSignal) =>
                ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: { responseMimeType: "application/json", temperature: 0, httpOptions: { timeout: GEMINI_TEXT_TIMEOUT_MS }, abortSignal },
                }), {
                    // Bei Überlast lieber früher aufs Ersatzmodell als 8,5 s auf dasselbe warten.
                    delaysMs: [1_000, 2_500],
                    hedgeAfterMs: GEMINI_TEXT_HEDGE_MS,
                    onHedge: ({ model }) => timer.mark("gemini_hedged", { model }),
                    onRetry: ({ attempt, error }) => timer.mark("gemini_retry", {
                        attempt,
                        error: error instanceof Error ? error.message.slice(0, 200) : String(error),
                    }),
                    onFallback: ({ from, to }) => timer.mark("gemini_model_fallback", { from, to }),
                }
            );

            const responseText = result.text || "";

            if (!responseText) {
                throw new Error("Gemini returned empty response");
            }

            recipeData = parseRecipe(responseText);
            timer.mark("gemini_parsed", { hasIngredients: !!recipeData.ingredients?.length, hasInstructions: !!recipeData.instructions?.length });

        } catch (geminiError) {
            console.error("Gemini error:", geminiError);
            timer.mark("gemini_failed");
            // Lieber das regelbasierte Rezept (evtl. Kategorie "Sonstiges", nicht übersetzt) als ein Fehler.
            if (fast?.recipe) {
                timer.summary({ result: "created", path: "jsonld_fallback", issues: fast.issues.join(",") });
                return { payload: buildPayload(fast.recipe, pageImageUrl, args.url) };
            }
            throw new Error(JSON.stringify({
                type: isRetryableGeminiError(geminiError) ? "API_UNAVAILABLE" : "NO_RECIPE_CONTENT",
                service: "gemini",
                fallbackMode: "manual",
                prefillUrl: args.url,
                message: isRetryableGeminiError(geminiError)
                    ? "Die Rezeptanalyse ist gerade nicht verfügbar. Bitte versuche es gleich erneut."
                    : "Auf der Website wurde kein vollständiges Rezept mit Zutaten und Zubereitung gefunden.",
            }));
        }

        timer.summary({ result: "created", path: "gemini", source: pageRecipe?.source ?? "jina", issues: fast?.issues.join(",") });
        return { payload: buildPayload(recipeData, pageImageUrl, args.url), ...cacheInfo(args.url) };
    },
});

/** Vollwertige Ergebnisse (schema.org vollständig oder Gemini) dürfen in den geteilten Cache, Notlösungen nicht. */
function cacheInfo(url: string) {
    const key = websiteCacheKey(url);
    return key ? { cache: { key, hit: false } } : {};
}

const IMAGE_STOPWORDS = ["nach", "mit", "aus", "vom", "von", "zu", "für", "in", "an", "auf", "bei", "durch", "original", "originalrezept", "rezept", "klassisch", "traditionell", "einfach", "schnell", "lecker"];

/** Rezept-Payload für `completeLink`. Ohne Seitenbild ein generiertes Bild; das Speichern im Storage läuft danach asynchron. */
function buildPayload(recipe: Omit<ExtractedRecipe, "imageKeywords">, pageImageUrl: string | undefined, sourceUrl: string) {
    const titleWords = (recipe.title || "Delicious Food")
        .toLowerCase()
        .split(/\s+/)
        .filter((word: string) => !IMAGE_STOPWORDS.includes(word) && word.length > 2)
        .slice(0, 3)
        .join(" ");
    const safeTitle = encodeURIComponent(titleWords || "Delicious Food");
    const pollinationsUrl = `https://image.pollinations.ai/prompt/realistic%20food%20photography%20${safeTitle}?width=1024&height=1024&model=klein&nologo=true`;
    const finalImageUrl = pageImageUrl || pollinationsUrl;

    return {
        title: recipe.title || "Rezept von Website",
        category: recipe.category || "Sonstiges",
        prepTimeMinutes: recipe.prepTimeMinutes || 30,
        difficulty: recipe.difficulty || "Mittel",
        portions: recipe.portions || 4,
        ingredients: recipe.ingredients || [],
        instructions: recipe.instructions || [],
        image: finalImageUrl,
        sourceImageUrl: finalImageUrl,
        sourceUrl,
        imageAlt: recipe.title,
        isFavorite: false,
    } as const;
}
