import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import {
  QUIZ_FOOTWEAR_SLUGS,
  QUIZ_PRODUCT_MATCH_BLURBS,
  QUIZ_PROFILES,
  QUIZ_QUESTIONS,
  isCompleteQuizAnswers,
  sanitizeQuizAnswers,
  scoreQuiz,
  type QuizAnswers,
} from "@/lib/quiz";
import { FOOTWEAR_CATALOG } from "@/lib/footwear";
import { getProductThumbnail } from "@/lib/productImages";
import { SHOWROOM_FOOTWEAR } from "@/lib/showroom";

const webRoot = join(process.cwd());

function read(rel: string) {
  return readFileSync(join(webRoot, "src", rel), "utf8");
}

function baseAnswers(overrides: Partial<QuizAnswers> = {}): QuizAnswers {
  return {
    shopper: "myself",
    looking_for: "open",
    priority: "style",
    lifestyle: "mixed",
    activity: "varies",
    vibe: "minimal",
    tried_3d: "curious",
    discovered: "instagram",
    ...overrides,
  };
}

describe("quiz catalog coverage", () => {
  test("quiz footwear slugs cover every showroom / All Footwear model", () => {
    const showroomSlugs = SHOWROOM_FOOTWEAR.filter((item) => item.kind === "wearable").map(
      (item) => item.productSlug
    );
    assert.deepEqual([...QUIZ_FOOTWEAR_SLUGS].sort(), [...showroomSlugs].sort());

    for (const slug of QUIZ_FOOTWEAR_SLUGS) {
      const catalog = FOOTWEAR_CATALOG.find((item) => item.slug === slug);
      assert.ok(catalog, `missing catalog entry for ${slug}`);
      assert.ok(QUIZ_PRODUCT_MATCH_BLURBS[slug], `missing match blurb for ${slug}`);
      const thumb = getProductThumbnail({ slug, images: catalog?.images });
      assert.match(thumb, /\/images\/showroom\//);
    }
  });

  test("looking_for options map cleanly to every live footwear model", () => {
    const looking = QUIZ_QUESTIONS.find((q) => q.id === "looking_for");
    assert.ok(looking);
    const ids = looking!.options.map((o) => o.id);
    assert.ok(ids.includes("recovery"));
    assert.ok(ids.includes("everyday"));
    assert.ok(ids.includes("professional"));
    assert.ok(ids.includes("athletic"));
    assert.ok(ids.includes("sculptural"));
    assert.ok(ids.includes("weather"));
    assert.ok(ids.includes("open"));
  });
});

describe("scoreQuiz recommendations", () => {
  test("recovery intent leads with Recovery Air Slides", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({ looking_for: "recovery", priority: "comfort", vibe: "cozy" })
    );
    assert.equal(profile.id, "recovery");
    assert.equal(recommendedSlugs[0], "v3-slides");
    assert.ok(recommendedSlugs.includes("v3-slides"));
  });

  test("everyday intent leads with Sport Clogs", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({ looking_for: "everyday", priority: "ease", lifestyle: "relaxed" })
    );
    assert.equal(profile.id, "everyday");
    assert.equal(recommendedSlugs[0], "slip-ons");
  });

  test("athletic intent leads with Dragonflies", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({
        looking_for: "athletic",
        priority: "performance",
        lifestyle: "athletic",
        vibe: "sporty",
      })
    );
    assert.equal(profile.id, "athletic");
    assert.equal(recommendedSlugs[0], "dragonfly");
  });

  test("sculptural intent leads with Alien Runners", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({ looking_for: "sculptural", priority: "style", vibe: "bold" })
    );
    assert.equal(profile.id, "sculptural");
    assert.equal(recommendedSlugs[0], "alien-runners");
  });

  test("weather intent leads with Apocalypse Boots", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({
        looking_for: "weather",
        priority: "durability",
        lifestyle: "outdoor",
      })
    );
    assert.equal(profile.id, "weather");
    assert.equal(recommendedSlugs[0], "apocalypse-boots");
  });

  test("kids shopper always returns youth-friendly slides + sport clogs", () => {
    const { profile, recommendedSlugs } = scoreQuiz(
      baseAnswers({ shopper: "kids", looking_for: "weather" })
    );
    assert.equal(profile.id, "kids");
    assert.deepEqual(recommendedSlugs, ["v3-slides", "slip-ons"]);
  });

  test("open / mixed returns a multi-model rotation from the live lineup", () => {
    const { profile, recommendedSlugs } = scoreQuiz(baseAnswers({ looking_for: "open" }));
    assert.equal(profile.id, "mixed");
    assert.ok(recommendedSlugs.length >= 2);
    for (const slug of recommendedSlugs) {
      assert.ok((QUIZ_FOOTWEAR_SLUGS as readonly string[]).includes(slug));
    }
  });

  test("every flagship model can appear as the #1 recommendation", () => {
    const intents: Array<{ looking_for: string; expected: string }> = [
      { looking_for: "recovery", expected: "v3-slides" },
      { looking_for: "everyday", expected: "slip-ons" },
      { looking_for: "professional", expected: "loafers" },
      { looking_for: "athletic", expected: "dragonfly" },
      { looking_for: "sculptural", expected: "alien-runners" },
      { looking_for: "weather", expected: "apocalypse-boots" },
    ];
    for (const { looking_for, expected } of intents) {
      const { recommendedSlugs } = scoreQuiz(baseAnswers({ looking_for }));
      assert.equal(
        recommendedSlugs[0],
        expected,
        `${looking_for} should lead with ${expected}`
      );
    }
  });
});

describe("quiz answer validation", () => {
  test("sanitizeQuizAnswers accepts a complete modern answer set", () => {
    const answers = baseAnswers();
    assert.ok(isCompleteQuizAnswers(answers));
    assert.deepEqual(sanitizeQuizAnswers(answers), answers);
  });

  test("sanitizeQuizAnswers rejects legacy shoe_type answers", () => {
    const legacy = {
      shopper: "myself",
      priority: "comfort",
      lifestyle: "relaxed",
      activity: "varies",
      shoe_type: "slides",
      vibe: "cozy",
      tried_3d: "no",
      discovered: "friend",
    };
    assert.equal(sanitizeQuizAnswers(legacy), null);
  });
});

describe("quiz UI / copy hygiene", () => {
  test("quiz page + client never call Voronyz small-batch or cheap", () => {
    const page = read("app/quiz/page.tsx");
    const client = read("app/quiz/QuizClient.tsx");
    const logic = read("lib/quiz.ts");
    for (const src of [page, client, logic]) {
      assert.doesNotMatch(src, /small-batch|small batch|cheap|affordable/i);
    }
  });

  test("result cards show price, studio thumbnails path, and product links", () => {
    const client = read("app/quiz/QuizClient.tsx");
    assert.match(client, /formatCentsAsCurrency/);
    assert.match(client, /footwearColorLabel/);
    assert.match(client, /View product/);
    assert.match(client, /prefetch/);
    assert.match(client, /rounded-\[2px\]/);
    assert.doesNotMatch(client, /rounded-3xl/);
  });

  test("profiles name every live flagship model across defaults", () => {
    const named = new Set<string>();
    for (const profile of Object.values(QUIZ_PROFILES)) {
      for (const slug of profile.productSlugs) named.add(slug);
    }
    for (const slug of QUIZ_FOOTWEAR_SLUGS) {
      assert.ok(named.has(slug), `no profile default includes ${slug}`);
    }
  });

  test("quiz metadata mentions the full live footwear lineup", () => {
    const page = read("app/quiz/page.tsx");
    assert.match(page, /Recovery Air Slides/);
    assert.match(page, /Sport Clogs/);
    assert.match(page, /Loafers/);
    assert.match(page, /Dragonflies/);
    assert.match(page, /Alien Runners/);
    assert.match(page, /T-Rexes/);
    assert.match(page, /Apocalypse Boots/);
  });
});
