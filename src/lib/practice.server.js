import provenance from "../../backend/assets/image-provenance.json";

const imageFiles = import.meta.glob("../../backend/assets/scene-*.jpg", { eager: true, query: "?inline", import: "default" });
const imageUrls = provenance.map((item) => imageFiles[`../../backend/assets/${item.file}`]);
const DOCUMENTED_IMAGES = provenance.map((item, index) => ({
  id: `scene-${index + 1}`,
  kind: "image",
  label: "IMAGE CHALLENGE",
  prompt: "How was this image made?",
  verdict: item.verdict,
  topic: "Images & video",
  difficulty: "Medium",
  media: { imageUrl: imageUrls[index] },
  tell: "Check the creation record",
  explanation: item.explanation,
  source: item.url,
  sources: [{ id: `scene-source-${index + 1}`, title: item.title, url: item.url }],
}));

const CHALLENGES = [
  {
    id: "desk-post",
    kind: "post",
    label: "POST CHALLENGE",
    prompt: "Who created this?",
    verdict: "human",
    topic: "Everyday media",
    difficulty: "Easy",
    media: {
      handle: "@studywithana",
      name: "Ana",
      avatar: "AN",
      time: "2h",
      caption: "third coffee, still losing to calculus",
      imageUrl: "",
      likes: "1,204",
      comments: "38",
    },
    tell: "Boring specificity",
    explanation: "Clutter, a chipped mug, uneven window light. Nobody prompts a photo this unglamorous.",
    source: "Open the account: years of ordinary posts and replies, not one perfect frame.",
  },
  {
    id: "mug-portrait",
    kind: "image",
    label: "IMAGE CHALLENGE",
    prompt: "Real or synthetic?",
    verdict: "ai",
    topic: "Images & video",
    difficulty: "Easy",
    media: {
      imageUrl: "",
    },
    tell: "Hands around the mug",
    explanation: "Count the fingers. They melt into the ceramic, and the skin has no pores at all.",
    source: "Reverse image search it: the same face appears on three stock sites under three names.",
  },
  {
    id: "toast-flatlay",
    kind: "image",
    label: "IMAGE CHALLENGE",
    prompt: "How would you classify this?",
    verdict: "ai",
    topic: "Images & video",
    difficulty: "Easy",
    media: {
      imageUrl: "",
    },
    tell: "Impossible symmetry",
    explanation: "Every berry is identical and the avocado never browns. Real food does not sit that still.",
    source: "Search the caption: the same photo sells three different restaurants.",
  },
  {
    id: "counter-real",
    kind: "image",
    label: "IMAGE CHALLENGE",
    prompt: "Real or synthetic?",
    verdict: "human",
    topic: "Everyday media",
    difficulty: "Easy",
    media: {
      imageUrl: "",
    },
    tell: "The mess is the proof",
    explanation: "Crumbs, a butter smear, a chipped plate. Generators rarely leave evidence of a real breakfast.",
    source: "The photo's timestamp matches the poster's morning routine post.",
  },
  {
    id: "market-post",
    kind: "post",
    label: "POST CHALLENGE",
    prompt: "Who created this?",
    verdict: "ai",
    topic: "Images & video",
    difficulty: "Medium",
    media: {
      handle: "@wanderwithkai",
      name: "Kai",
      avatar: "KW",
      time: "4h",
      caption: "Manila nights hit different \u2728 #travel #blessed",
      imageUrl: "",
      likes: "18.4k",
      comments: "212",
    },
    tell: "Faces melt together",
    explanation: "Look into the crowd: faces smear into each other and one hand has six fingers.",
    source: "The account is nine days old, follows nobody, and has zero replies.",
  },
  {
    id: "market-real",
    kind: "image",
    label: "IMAGE CHALLENGE",
    prompt: "Real or synthetic?",
    verdict: "human",
    topic: "Images & video",
    difficulty: "Medium",
    media: {
      imageUrl: "",
    },
    tell: "Motion blur and noise",
    explanation: "Walkers blur, lights clip, the frame is slightly crooked. Cameras are messy; renders are not.",
    source: "Another account posted the same street from a different angle that night.",
  },
  {
    id: "careers-email",
    kind: "text",
    label: "TEXT CHALLENGE",
    prompt: "Who wrote this?",
    verdict: "ai",
    topic: "Writing",
    difficulty: "Easy",
    media: {
      variant: "message",
      from: "careers@northbridge-talent.co",
      subject: "Re: your application",
      lines: [
        "Dear Candidate,",
        "I hope this message finds you well. We are reaching out regarding your recent application, which has been received and is currently under careful review by our team.",
        "Please note that due to the high volume of applications, we are unable to provide individual feedback at this time.",
        "Best regards, Talent Acquisition Team",
      ],
    },
    tell: "Nothing specific",
    explanation: "No name, no role, no date. Hedge-stacked sentences that could be sent to anyone alive.",
    source: "Check the domain: northbridge-talent.co was registered nine days ago.",
  },
  {
    id: "mom-chat",
    kind: "text",
    label: "TEXT CHALLENGE",
    prompt: "Who wrote this?",
    verdict: "human",
    topic: "Writing",
    difficulty: "Easy",
    media: {
      variant: "chat",
      contact: "Mom",
      time: "8:42 PM",
      messages: [
        { from: "them", text: "your tomato plants look sad. water them at night ok" },
        { from: "them", text: "also i put the blue bowl in the dishwasher wrong so dont use it" },
        { from: "them", text: "love you" },
      ],
    },
    tell: "Typos and grudges",
    explanation: "A missing apostrophe, a very specific bowl. People write sideways like this; models tidy it up.",
    source: "It is a family chat, so the details are checkable by asking.",
  },
  {
    id: "clip-viral",
    kind: "video",
    label: "VIDEO CHALLENGE",
    prompt: "Real or synthetic?",
    verdict: "ai",
    topic: "Images & video",
    difficulty: "Medium",
    media: {
      imageUrl: "",
      duration: "1:12",
      handle: "@dailyclips.hq",
      caption: "this is INSANE \ud83d\ude31 watch till the end",
      views: "2.1M",
    },
    tell: "Lip sync drifts",
    explanation: "The mouth keeps moving after the audio stops and the background warps at the frame edge.",
    source: "The clip has been reposted forty times with forty different captions.",
  },
  {
    id: "clip-market",
    kind: "video",
    label: "VIDEO CHALLENGE",
    prompt: "Real or synthetic?",
    verdict: "human",
    topic: "Images & video",
    difficulty: "Medium",
    media: {
      imageUrl: "",
      duration: "0:38",
      handle: "@sevenamsunday",
      caption: "sunday market, 7am",
      views: "12.4k",
    },
    tell: "Handheld wobble",
    explanation: "Camera shake, clipped audio, a passerby blocking the shot. That is a phone, not a render.",
    source: "The uploader has a two-year archive of the same market.",
  },
  {
    id: "fruit-cure",
    kind: "article",
    label: "ARTICLE CHALLENGE",
    prompt: "How would you classify this?",
    verdict: "ai",
    topic: "Scams & safety",
    difficulty: "Medium",
    media: {
      domain: "dailywire-news.co",
      headline: "Scientists Confirm Common Fruit \u201cReverses Aging in 7 Days\u201d",
      byline: "",
      date: "3 hours ago",
      excerpt:
        "A breakthrough study, which has stunned researchers, reportedly shows that a widely available fruit can reverse cellular aging in under a week. The findings were shared exclusively with this outlet.",
    },
    tell: "No byline, no study",
    explanation: "Zero named authors, zero journal, one exclusive. Real science never arrives like this.",
    source: "Search the journal name: it does not exist. The domain is twelve days old.",
  },
  {
    id: "bike-lane",
    kind: "article",
    label: "ARTICLE CHALLENGE",
    prompt: "How would you classify this?",
    verdict: "human",
    topic: "Source check",
    difficulty: "Easy",
    media: {
      domain: "harborviewgazette.com",
      headline: "City council delays bike lane vote after storm damage review",
      byline: "By Dana Whitfield",
      date: "Nov 24, 2026",
      excerpt:
        "The council voted 5-2 on Monday to postpone the decision until engineers finish inspecting the Fifth Street corridor, which flooded twice this month.",
    },
    tell: "Named reporter, dull news",
    explanation: "A byline, a vote count, a street name. Local reporting is checkable and boring, which is the point.",
    source: "The meeting minutes exist, and the newsroom answers its phone.",
  },
  {
    id: "breaking-post",
    kind: "post",
    label: "POST CHALLENGE",
    prompt: "Who created this?",
    verdict: "ai",
    topic: "Scams & safety",
    difficulty: "Hard",
    media: {
      handle: "@truthwire_daily",
      name: "TruthWire Daily",
      avatar: "TW",
      time: "22m",
      caption: "BREAKING: crowds in Manila as officials announce new curfew \ud83d\udea8",
      imageUrl: "",
      likes: "44.2k",
      comments: "3,108",
    },
    tell: "Rage bait, zero links",
    explanation: "Urgent tone, no location detail, no link, and an image that matches no real event.",
    source: "Search the claim on any news site: no outlet has reported it.",
  },
  {
    id: "review-five-star",
    kind: "text",
    label: "TEXT CHALLENGE",
    prompt: "Who wrote this?",
    verdict: "ai",
    topic: "Writing",
    difficulty: "Medium",
    media: {
      variant: "review",
      stars: 5,
      title: "Absolutely exceptional experience",
      body:
        "From the moment we walked in, the ambiance was truly unparalleled. The service was impeccable, the flavors were exquisite, and every detail was thoughtfully curated. A testament to culinary excellence. Highly recommended.",
      author: "A Google user",
    },
    tell: "Superlatives, no detail",
    explanation: "Five stars with no dish, no server, no price. Every sentence fits any restaurant on earth.",
    source: "Sort by newest: forty identical five-star reviews landed in one afternoon.",
  },
  {
    id: "memory-study",
    kind: "article",
    label: "ARTICLE CHALLENGE",
    prompt: "How would you classify this?",
    verdict: "ai",
    topic: "Source check",
    difficulty: "Hard",
    media: {
      domain: "sciencedailyreport.net",
      headline: "New Study Links Phone Use to Memory Loss in Teens",
      byline: "Staff Report",
      date: "2 days ago",
      excerpt:
        "Researchers reportedly found that teenagers who use their phones frequently experience measurable memory decline. The study, published this week, surveyed over 10,000 participants.",
    },
    tell: "\u201cReportedly\u201d",
    explanation: "Reportedly, studies show, published this week: hedged claims borrowed from real headlines.",
    source: "Search the exact headline. The original study says something far narrower.",
  },
  {
    id: "teacher-email",
    kind: "text",
    label: "TEXT CHALLENGE",
    prompt: "Who wrote this?",
    verdict: "human",
    topic: "Source check",
    difficulty: "Medium",
    media: {
      variant: "message",
      from: "ms.rivera@harborviewhigh.edu",
      subject: "Field trip forms \u2014 Friday",
      lines: [
        "Quick reminder: forms are due Thursday, not Friday like the sheet says.",
        "I only need the signed page 2. Page 1 goes to the nurse.",
        "If the bus fee is a problem, email me and we will sort it out.",
      ],
    },
    tell: "Corrections and specifics",
    explanation: "A fix, a page number, an offer. Scams and models stay vague. Teachers do not.",
    source: "Check the school domain and the signature block before you reply.",
  },
  {
    id: "support-dm",
    kind: "text",
    label: "TEXT CHALLENGE",
    prompt: "Who wrote this?",
    verdict: "ai",
    topic: "Scams & safety",
    difficulty: "Easy",
    media: {
      variant: "chat",
      contact: "Account Support",
      time: "Now",
      messages: [
        { from: "them", text: "Hi! We detected unusual activity on your account." },
        { from: "them", text: "Verify within 24 hours or your account will be permanently closed: secure-verify-login.co/rc" },
      ],
    },
    tell: "Deadline plus link",
    explanation: "A countdown, a threat, a link. Real support never opens with a timer.",
    source: "Open the app yourself instead of tapping the link.",
  },
];

const playableText = CHALLENGES.filter(({ kind }) => kind === "article" || kind === "text");
const playable = [...DOCUMENTED_IMAGES, ...playableText];

function mixedPractice(seed, count) {
  const images = seededShuffle(DOCUMENTED_IMAGES, seed).slice(0, count);
  const selected = seededShuffle(playableText, seed).slice(0, count - images.length);
  return seededShuffle([...images, ...selected], seed);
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
