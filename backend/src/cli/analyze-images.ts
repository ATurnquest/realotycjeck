import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { z } from "zod";
import { readConfig, requireSecret } from "../config/env.js";
import { getSanitizedErrorDiagnostic } from "../errors/diagnostic.js";
import { GeminiProvider } from "../providers/gemini/gemini-provider.js";
import {
  imageAssets, imageLessonCacheUrl, imageLessonSchema, imageDigest,
  readImageLessons, matchingImageLesson,
} from "../services/quiz/image-lesson.js";

const manifestSchema = z.array(z.object({
  file: z.string().regex(/^scene-\d+\.jpg$/u),
  verdict: z.enum(["human", "ai"]),
  url: z.url().nullish(),
  verifiedByTeam: z.boolean().optional(),
}).refine((entry) => Boolean(entry.url) || entry.verifiedByTeam === true, {
  message: "Every analyzed image needs a provenance record",
}));

const instruction = [
  "You are an AI literacy educator analyzing the actual supplied image.",
  "You do not know the image's recorded origin. Do not classify it or infer authorship.",
  "Identify zero to three useful observations grounded in visible pixels, each with a precise location,",
  "a description of what is visible, and a practical way to investigate that feature.",
  "Do not invent malformed anatomy, reflections, shadows, repeated patterns, metadata or watermarks.",
  "Distinguish visible observations from possible interpretations.",
  "Do not assert a species or location unless it is unambiguous; never invent a source or search result.",
  "If you cannot see meaningful visual clues, return an empty clues array and say so in the limitation.",
  "The transferTip must teach a concrete check users can apply to another similar image.",
  "The limitation must explain an alternative explanation or why the pixels alone cannot establish origin.",
  "Use concise accessible language. Natural irregularities, unusual colors and image compression can occur in real photos.",
  "Do not state that visual cues prove an image is authentic or AI-generated.",
].join(" ");

async function main(): Promise<void> {
  const config = readConfig();
  const model = config.gemini.model;
  if (!model) throw new Error("Set GEMINI_MODEL in backend/.env first");
  const provider = new GeminiProvider({
    apiKey: requireSecret(config.gemini.apiKey, "GEMINI_API_KEY"),
    model,
    timeoutMs: config.providers.timeoutMs,
    retryAttempts: config.providers.retryAttempts,
  });
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(new URL("image-provenance.json", imageAssets), "utf8")));
  const cache = readImageLessons();
  const refresh = process.argv.includes("--refresh");
  let analyzed = 0;
  let skipped = 0;
  let failed = 0;
  for (const image of manifest) {
    try {
      const bytes = readFileSync(new URL(image.file, imageAssets));
      if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
        throw new Error("Expected a JPEG. Convert the image instead of just renaming its extension.");
      }
      if (bytes.length > 10_000_000) throw new Error("Image is too large; resize it to less than 10 MB.");
      if (!refresh && matchingImageLesson(cache, image.file, image.verdict, bytes)) {
        console.log(image.file + ": cached");
        skipped += 1;
        continue;
      }
      const response = await provider.generateStructured({
        schema: imageLessonSchema,
        schemaName: "visual literacy lesson",
        systemInstruction: instruction,
        prompt: "Inspect the attached image. Describe specific visible details and teach a transferable verification technique. Do not guess its origin.",
        image: { mimeType: "image/jpeg", base64Data: bytes.toString("base64") },
        temperature: 0.2,
        maxOutputTokens: 2048,
      });
      cache[image.file] = { sha256: imageDigest(bytes), verdict: image.verdict, model: response.model, lesson: response.value };
      // Save after each successful call, so a later quota or provider error
      // does not discard previous work. The original provenance is untouched.
      const tempUrl = new URL("image-lessons.json.tmp", imageAssets);
      writeFileSync(tempUrl, JSON.stringify(cache, null, 2) + "\n", "utf8");
      renameSync(tempUrl, imageLessonCacheUrl);
      analyzed += 1;
      console.log(image.file + ": lesson saved");
    } catch (error) {
      failed += 1;
      console.error(image.file + ": " + JSON.stringify(getSanitizedErrorDiagnostic(error, [process.env.GEMINI_API_KEY])));
    }
  }
  console.log(JSON.stringify({ analyzed, cached: skipped, failed }));
  if (failed) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(JSON.stringify(getSanitizedErrorDiagnostic(error, [process.env.GEMINI_API_KEY])));
  process.exitCode = 1;
});
