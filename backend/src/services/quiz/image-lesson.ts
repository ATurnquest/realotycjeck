import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";

export const imageLessonSchema = z.object({
  clues: z.array(z.object({
    location: z.string().trim().min(1).max(140),
    observation: z.string().trim().min(1).max(360),
    check: z.string().trim().min(1).max(360),
  })).max(3),
  transferTip: z.string().trim().min(1).max(480),
  limitation: z.string().trim().min(1).max(360),
});

export type ImageLesson = z.infer<typeof imageLessonSchema>;

const entrySchema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/u),
  verdict: z.enum(["human", "ai"]),
  model: z.string().min(1),
  lesson: imageLessonSchema,
});
const cacheSchema = z.record(z.string().regex(/^scene-\d+\.jpg$/u), entrySchema);
export type ImageLessonCache = z.infer<typeof cacheSchema>;

export const imageAssets = new URL("../../../assets/", import.meta.url);
export const imageLessonCacheUrl = new URL("image-lessons.json", imageAssets);

export function imageDigest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function readImageLessons(): ImageLessonCache {
  try {
    return cacheSchema.parse(JSON.parse(readFileSync(imageLessonCacheUrl, "utf8")));
  } catch {
    // Lessons are optional enrichment. A missing or invalid cache must not
    // make the answer key or quiz unavailable.
    return {};
  }
}

export function matchingImageLesson(
  cache: ImageLessonCache,
  file: string,
  verdict: "human" | "ai",
  bytes: Uint8Array,
): ImageLesson | undefined {
  const cached = cache[file];
  return cached?.verdict === verdict && cached.sha256 === imageDigest(bytes)
    ? cached.lesson : undefined;
}
