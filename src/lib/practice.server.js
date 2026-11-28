import provenance from "../../backend/assets/image-provenance.json";
import lessons from "../../backend/assets/image-lessons.json";
import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";

function lessonFor(item, imageUrl) {
  const entry = lessons[item.file];
  const base64 = imageUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/u)?.[1];
  if (!entry || !base64 || entry.verdict !== item.verdict) return undefined;
  const digest = createHash("sha256").update(Buffer.from(base64, "base64")).digest("hex");
  return digest === entry.sha256 ? entry.lesson : undefined;
}

const imageFiles = import.meta.glob("../../backend/assets/scene-*.jpg", { eager: true, query: "?inline", import: "default" });
// Only use images with an explicit creation record and an existing asset.
// A team attestation is disclosed as such, not represented as an external citation.
const playable = provenance
  .filter((item) => (item.verdict === "human" || item.verdict === "ai") &&
    (item.url || item.verifiedByTeam === true) &&
    imageFiles[`../../backend/assets/${item.file}`])
  .map((item) => ({
    id: item.file.replace(/\.jpg$/u, ""),
    kind: "image",
    label: "IMAGE CHALLENGE",
    prompt: "How was this image made?",
    verdict: item.verdict,
    topic: "Images & video",
    difficulty: "Medium",
    media: { imageUrl: imageFiles[`../../backend/assets/${item.file}`] },
    tell: "Check the creation record",
    visualLesson: lessonFor(item, imageFiles[`../../backend/assets/${item.file}`]),
    explanation: item.explanation,
    source: item.url || "Origin attested by the RealityCheck team; no public source link supplied.",
    sources: item.url ? [{ id: `source-${item.file}`, title: item.title, url: item.url }] : [],
  }));

function mixedPractice(seed, count) {
  if (!playable.length) throw new Error("No documented images are available. Add images and provenance records first.");
  const shuffled = seededShuffle(playable, seed);
  const human = shuffled.find((item) => item.verdict === "human");
  const ai = shuffled.find((item) => item.verdict === "ai");
  const first = count >= 2 && human && ai ? [human, ai] : [];
  return seededShuffle([...first, ...shuffled.filter((item) => !first.includes(item)).slice(0, count - first.length)], seed);
}

function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(items, seed) {
  const arr = [...items];
  let s = seed || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function resolvePractice({ mode, classroom, day }) {
  if (mode === "daily") {
    const key = day;
    return {
      mode: "daily",
      title: "Daily Challenge",
      tag: key,
      challenges: mixedPractice(hash(key), 3),
    };
  }
  if (mode === "classroom") {
    if (!classroom) return null;
    const pool = playable.filter(
      (item) =>
        (classroom.topic === "Mixed" || item.topic === classroom.topic) &&
        (classroom.difficulty === "Mixed" || item.difficulty === classroom.difficulty)
    );
    const list = pool.length >= 3 ? pool : playable;
    return {
      mode: "classroom",
      title: `Class ${classroom.code}`,
      tag: classroom.topic,
      challenges: seededShuffle(list, hash(classroom.code)).slice(0, classroom.count || 6),
    };
  }
  return {
    mode: "spot",
    title: "Spot It",
    tag: "free play",
    challenges: mixedPractice(hash(`spot${Date.now()}`), 8),
  };
}

export function practiceChallenge(id) {
  return playable.find((challenge) => challenge.id === id);
}
