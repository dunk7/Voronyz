/**
 * Take the Quiz — footwear matcher for the live Voronyz catalog.
 * Recommends every flagship model: Recovery Air Slides, Sport Clogs,
 * Dragonflies, Alien Runners, and Apocalypse Boots.
 */

export type QuizOption = {
  id: string;
  label: string;
  /** Short helper text under the option label */
  hint?: string;
};

export type QuizQuestion = {
  id: string;
  /** Shown to shoppers */
  prompt: string;
  /** Helps set tone — needs assessment, not a hard sell */
  helper?: string;
  options: QuizOption[];
  /** Include in admin poll charts */
  poll: boolean;
};

export type QuizProfileId =
  | "recovery"
  | "everyday"
  | "professional"
  | "athletic"
  | "sculptural"
  | "weather"
  | "mixed"
  | "kids";

export type QuizProfile = {
  id: QuizProfileId;
  title: string;
  summary: string;
  why: string;
  productSlugs: string[];
};

/** Live flagship footwear the quiz can recommend (All Footwear wall). */
export const QUIZ_FOOTWEAR_SLUGS = [
  "v3-slides",
  "slip-ons",
  "loafers",
  "dragonfly",
  "alien-runners",
  "t-rexes",
  "apocalypse-boots",
] as const;

export type QuizFootwearSlug = (typeof QUIZ_FOOTWEAR_SLUGS)[number];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "shopper",
    prompt: "Who are you shopping for?",
    helper: "We'll tailor recommendations to the right feet.",
    poll: true,
    options: [
      { id: "myself", label: "Myself" },
      { id: "partner", label: "A partner or friend" },
      { id: "kids", label: "Kids", hint: "Youth sizes" },
      { id: "gift", label: "Someone as a gift" },
    ],
  },
  {
    id: "looking_for",
    prompt: "What are you looking for most?",
    helper: "Pick the closest match — this steers which model we lead with.",
    poll: true,
    options: [
      {
        id: "recovery",
        label: "Recovery & lounging",
        hint: "Soft lattice slides after a long day",
      },
      {
        id: "everyday",
        label: "Everyday slip-ons",
        hint: "Versatile clogs I can live in",
      },
      {
        id: "professional",
        label: "Professional dress footwear",
        hint: "Office-ready comfort without the stiff leather",
      },
      {
        id: "athletic",
        label: "Breathable athletic sneakers",
        hint: "Walking, errands, active days",
      },
      {
        id: "sculptural",
        label: "Bold sculptural clog",
        hint: "A statement silhouette with easy-on wear",
      },
      {
        id: "weather",
        label: "Heavy-duty weather boots",
        hint: "Scale-textured structure for hard miles",
      },
      {
        id: "open",
        label: "Not sure yet",
        hint: "Show me a strong mix from the lineup",
      },
    ],
  },
  {
    id: "priority",
    prompt: "What matters most day to day?",
    helper: "There's no wrong answer — this fine-tunes the match.",
    poll: true,
    options: [
      { id: "comfort", label: "All-day comfort" },
      { id: "ease", label: "Easy on, easy off" },
      { id: "performance", label: "Support when I'm active" },
      { id: "durability", label: "Durability & weather readiness" },
      { id: "style", label: "A clean look I can wear anywhere" },
    ],
  },
  {
    id: "lifestyle",
    prompt: "Which sounds more like you?",
    helper: "Think about how you actually move through a normal week.",
    poll: true,
    options: [
      {
        id: "athletic",
        label: "Athletic & on the go",
        hint: "Walking, training, covering ground",
      },
      {
        id: "relaxed",
        label: "Relaxed & comfort-first",
        hint: "Easy footwear I can live in",
      },
      {
        id: "outdoor",
        label: "Outdoors & all-weather",
        hint: "Hard miles, rough days, weather",
      },
      {
        id: "mixed",
        label: "A bit of everything",
        hint: "Active some days, low-key others",
      },
    ],
  },
  {
    id: "activity",
    prompt: "How often are you on your feet?",
    poll: true,
    options: [
      { id: "most_day", label: "Most of the day" },
      { id: "few_hours", label: "A few hours" },
      { id: "mostly_sitting", label: "Mostly sitting / indoors" },
      { id: "varies", label: "It really varies" },
    ],
  },
  {
    id: "vibe",
    prompt: "What vibe are you drawn to?",
    poll: true,
    options: [
      { id: "minimal", label: "Minimal & clean" },
      { id: "sporty", label: "Sporty & light" },
      { id: "cozy", label: "Soft & recovery-focused" },
      { id: "bold", label: "Bold & sculptural" },
    ],
  },
  {
    id: "tried_3d",
    prompt: "Have you tried 3D-printed footwear before?",
    helper: "Curious minds welcome — first-timers are common here.",
    poll: true,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "Not yet" },
      { id: "curious", label: "Curious to try" },
    ],
  },
  {
    id: "discovered",
    prompt: "How did you hear about Voronyz?",
    helper: "Optional poll — helps us understand what people need.",
    poll: true,
    options: [
      { id: "instagram", label: "Instagram" },
      { id: "friend", label: "Friend or family" },
      { id: "search", label: "Search / online" },
      { id: "other", label: "Other" },
    ],
  },
];

export const QUIZ_PROFILES: Record<QuizProfileId, QuizProfile> = {
  recovery: {
    id: "recovery",
    title: "Recovery mode",
    summary:
      "You want a break underfoot — Recovery Air Slides deliver lattice cushioning for lounging, travel, and post-day reset.",
    why: "Your answers point to recovery and soft comfort over a high-effort sneaker.",
    productSlugs: ["v3-slides", "slip-ons"],
  },
  everyday: {
    id: "everyday",
    title: "Everyday ease",
    summary:
      "You want grab-and-go footwear — Sport Clogs are the versatile slip-on for errands, travel, and all-day wear.",
    why: "You asked for easy, live-in footwear with a clean silhouette.",
    productSlugs: ["slip-ons", "v3-slides"],
  },
  professional: {
    id: "professional",
    title: "Office-ready comfort",
    summary:
      "Bringing Comfort to the Office — Voronyz Loafers are professional 3D-printed TPU dress loafers with a comfy fit and slip-on ease.",
    why: "Your answers point to polished, work-ready footwear that still feels like Voronyz.",
    productSlugs: ["loafers", "slip-ons"],
  },
  athletic: {
    id: "athletic",
    title: "Built for movement",
    summary:
      "You lean active — Dragonflies are breathable athletic sneakers engineered for walking, training, and covering ground.",
    why: "Based on your answers, you need supportive, breathable sneakers — not a lounge slipper.",
    productSlugs: ["dragonfly", "alien-runners"],
  },
  sculptural: {
    id: "sculptural",
    title: "Bold silhouette",
    summary:
      "You want a statement clog — Alien Runners bring a sculptural slip-on form with soft lattice underfoot.",
    why: "Your vibe and preferences lean toward bold form without giving up easy-on wear.",
    productSlugs: ["alien-runners", "t-rexes"],
  },
  weather: {
    id: "weather",
    title: "Built for hard miles",
    summary:
      "You need durable structure — Apocalypse Boots bring scale-textured TPU and a bold stance for weather and hard days.",
    why: "Your answers point to durability, weather readiness, and a heavier silhouette.",
    productSlugs: ["apocalypse-boots", "dragonfly"],
  },
  mixed: {
    id: "mixed",
    title: "A versatile rotation",
    summary:
      "Your week flexes — a strong mix from the lineup covers recovery, everyday ease, and active days.",
    why: "You need options that move with your week, not a single extreme.",
    productSlugs: ["dragonfly", "slip-ons", "v3-slides"],
  },
  kids: {
    id: "kids",
    title: "Kid-ready picks",
    summary:
      "You're shopping for younger feet — Recovery Air Slides and Sport Clogs are the easiest youth-friendly starting points.",
    why: "You told us this is for kids, so we're focusing on easy-on options with youth sizing.",
    productSlugs: ["v3-slides", "slip-ons"],
  },
};

/** Short match line shown on each result card. */
export const QUIZ_PRODUCT_MATCH_BLURBS: Record<QuizFootwearSlug, string> = {
  "v3-slides": "Recovery lattice slides for lounging and post-day reset.",
  "slip-ons": "Everyday Sport Clogs — easy on, versatile all day.",
  loafers: "Bringing Comfort to the Office — professional TPU dress loafers.",
  dragonfly: "Breathable athletic sneakers for walking and active days.",
  "alien-runners": "Bold sculptural slip-on clog with soft lattice glide.",
  "t-rexes": "3D-printed TPU clog/mule with a sculpted silhouette — coming soon.",
  "apocalypse-boots": "Heavy-duty scale-textured boots for weather and hard miles.",
};

export type QuizAnswers = Record<string, string>;

export function getQuizQuestion(id: string): QuizQuestion | undefined {
  return QUIZ_QUESTIONS.find((q) => q.id === id);
}

export function isCompleteQuizAnswers(answers: QuizAnswers): boolean {
  return QUIZ_QUESTIONS.every((q) => {
    const value = answers[q.id];
    if (!value) return false;
    return q.options.some((o) => o.id === value);
  });
}

export function sanitizeQuizAnswers(raw: unknown): QuizAnswers | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const answers: QuizAnswers = {};

  for (const question of QUIZ_QUESTIONS) {
    const value = input[question.id];
    if (typeof value !== "string") return null;
    const ok = question.options.some((o) => o.id === value);
    if (!ok) return null;
    answers[question.id] = value;
  }

  return answers;
}

function emptyScores(): Record<QuizFootwearSlug, number> {
  return {
    "v3-slides": 0,
    "slip-ons": 0,
    loafers: 0,
    dragonfly: 0,
    "alien-runners": 0,
    "t-rexes": 0,
    "apocalypse-boots": 0,
  };
}

function bump(
  scores: Record<QuizFootwearSlug, number>,
  slug: QuizFootwearSlug,
  points: number
) {
  scores[slug] += points;
}

function rankedSlugs(scores: Record<QuizFootwearSlug, number>): QuizFootwearSlug[] {
  return [...QUIZ_FOOTWEAR_SLUGS].sort((a, b) => {
    const diff = scores[b] - scores[a];
    if (diff !== 0) return diff;
    return QUIZ_FOOTWEAR_SLUGS.indexOf(a) - QUIZ_FOOTWEAR_SLUGS.indexOf(b);
  });
}

function profileFromTopSlug(
  top: QuizFootwearSlug,
  answers: QuizAnswers
): QuizProfileId {
  // Explicit primary intent wins when the shopper picked one
  switch (answers.looking_for) {
    case "recovery":
      return "recovery";
    case "everyday":
      return "everyday";
    case "professional":
      return "professional";
    case "athletic":
      return "athletic";
    case "sculptural":
      return "sculptural";
    case "weather":
      return "weather";
    case "open":
      return "mixed";
    default:
      break;
  }

  switch (top) {
    case "v3-slides":
      return "recovery";
    case "slip-ons":
      return "everyday";
    case "loafers":
      return "professional";
    case "dragonfly":
      return "athletic";
    case "alien-runners":
    case "t-rexes":
      return "sculptural";
    case "apocalypse-boots":
      return "weather";
    default:
      return "mixed";
  }
}

/** Score lifestyle needs and pick a profile + product list. */
export function scoreQuiz(answers: QuizAnswers): {
  profile: QuizProfile;
  recommendedSlugs: string[];
} {
  if (answers.shopper === "kids") {
    const profile = QUIZ_PROFILES.kids;
    return { profile, recommendedSlugs: [...profile.productSlugs] };
  }

  const scores = emptyScores();

  // Primary intent — strongest signal so every model can win cleanly
  switch (answers.looking_for) {
    case "recovery":
      bump(scores, "v3-slides", 10);
      bump(scores, "slip-ons", 3);
      break;
    case "everyday":
      bump(scores, "slip-ons", 10);
      bump(scores, "v3-slides", 3);
      bump(scores, "alien-runners", 2);
      bump(scores, "loafers", 2);
      break;
    case "professional":
      bump(scores, "loafers", 10);
      bump(scores, "slip-ons", 3);
      bump(scores, "alien-runners", 1);
      break;
    case "athletic":
      bump(scores, "dragonfly", 10);
      bump(scores, "alien-runners", 3);
      bump(scores, "v3-slides", 1);
      break;
    case "sculptural":
      bump(scores, "alien-runners", 10);
      bump(scores, "t-rexes", 6);
      bump(scores, "apocalypse-boots", 3);
      bump(scores, "slip-ons", 2);
      break;
    case "weather":
      bump(scores, "apocalypse-boots", 10);
      bump(scores, "dragonfly", 2);
      bump(scores, "alien-runners", 1);
      break;
    case "open":
      bump(scores, "dragonfly", 3);
      bump(scores, "slip-ons", 3);
      bump(scores, "v3-slides", 3);
      bump(scores, "alien-runners", 2);
      bump(scores, "apocalypse-boots", 2);
      break;
    default:
      break;
  }

  // Priority fine-tune
  switch (answers.priority) {
    case "comfort":
      bump(scores, "v3-slides", 3);
      bump(scores, "slip-ons", 2);
      bump(scores, "alien-runners", 1);
      break;
    case "ease":
      bump(scores, "slip-ons", 3);
      bump(scores, "v3-slides", 2);
      bump(scores, "alien-runners", 2);
      break;
    case "performance":
      bump(scores, "dragonfly", 3);
      bump(scores, "alien-runners", 1);
      break;
    case "durability":
      bump(scores, "apocalypse-boots", 4);
      bump(scores, "dragonfly", 1);
      break;
    case "style":
      bump(scores, "alien-runners", 2);
      bump(scores, "dragonfly", 2);
      bump(scores, "loafers", 2);
      bump(scores, "apocalypse-boots", 1);
      bump(scores, "slip-ons", 1);
      break;
    default:
      break;
  }

  // Lifestyle
  switch (answers.lifestyle) {
    case "athletic":
      bump(scores, "dragonfly", 3);
      bump(scores, "alien-runners", 1);
      break;
    case "relaxed":
      bump(scores, "slip-ons", 3);
      bump(scores, "v3-slides", 2);
      break;
    case "outdoor":
      bump(scores, "apocalypse-boots", 4);
      bump(scores, "dragonfly", 1);
      break;
    case "mixed":
      bump(scores, "dragonfly", 1);
      bump(scores, "slip-ons", 1);
      bump(scores, "v3-slides", 1);
      break;
    default:
      break;
  }

  // Time on feet
  switch (answers.activity) {
    case "most_day":
      bump(scores, "dragonfly", 2);
      bump(scores, "slip-ons", 1);
      bump(scores, "apocalypse-boots", 1);
      break;
    case "mostly_sitting":
      bump(scores, "v3-slides", 2);
      bump(scores, "slip-ons", 1);
      break;
    case "few_hours":
      bump(scores, "slip-ons", 1);
      bump(scores, "alien-runners", 1);
      break;
    case "varies":
      bump(scores, "slip-ons", 1);
      bump(scores, "dragonfly", 1);
      break;
    default:
      break;
  }

  // Vibe
  switch (answers.vibe) {
    case "minimal":
      bump(scores, "slip-ons", 2);
      bump(scores, "loafers", 2);
      bump(scores, "dragonfly", 1);
      break;
    case "sporty":
      bump(scores, "dragonfly", 2);
      bump(scores, "alien-runners", 1);
      break;
    case "cozy":
      bump(scores, "v3-slides", 3);
      bump(scores, "slip-ons", 1);
      break;
    case "bold":
      bump(scores, "alien-runners", 3);
      bump(scores, "apocalypse-boots", 2);
      break;
    default:
      break;
  }

  const ranked = rankedSlugs(scores);
  const profileId = profileFromTopSlug(ranked[0], answers);
  const profile = QUIZ_PROFILES[profileId];

  // Prefer scored ranking, but keep profile defaults as soft anchors
  const slugs: string[] = [];
  for (const slug of ranked) {
    if (!slugs.includes(slug)) slugs.push(slug);
  }
  for (const slug of profile.productSlugs) {
    if (!slugs.includes(slug)) slugs.push(slug);
  }

  // Cap: open/mixed get three; focused intents get two (plus a strong runner-up)
  const cap = profileId === "mixed" || answers.looking_for === "open" ? 3 : 2;

  return { profile, recommendedSlugs: slugs.slice(0, cap) };
}

export function optionLabel(questionId: string, optionId: string): string {
  const question = getQuizQuestion(questionId);
  return question?.options.find((o) => o.id === optionId)?.label ?? optionId;
}

export const QUIZ_PROFILE_LABELS: Record<QuizProfileId, string> = {
  recovery: "Recovery / lounging",
  everyday: "Everyday slip-on",
  professional: "Professional / office",
  athletic: "Athletic / active",
  sculptural: "Bold sculptural",
  weather: "Weather / boots",
  mixed: "Mixed lifestyle",
  kids: "Kids",
};

/** Legacy profile ids still present in older QuizResponse rows. */
export const QUIZ_LEGACY_PROFILE_LABELS: Record<string, string> = {
  relaxed: "Relaxed / comfort",
};
