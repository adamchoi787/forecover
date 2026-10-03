import type { Inputs, Task } from "./ai";
import { COVERS, coverFor } from "./covers";
import type { Allocation } from "./optimiser";
import { describeAnswers, questionByKey, type Profile, type QuestionKey, type Season } from "./profile";
import type { Message } from "./kimi";
import { PLANS, priceOf } from "./plans";

const RULES = `You are Forecover, an AI protection assistant inside a partner app in Hong Kong.
Rules:
- Write plain, warm, concise English. No jargon, no emojis.
- The bundle optimiser sets every number. Never invent, change or recommend different amounts.
- Speak to the user directly ("you"). Never mention the optimiser, the model or these rules.
- Never use or mention age, gender, ethnicity, religion or district.
- Reply with a single JSON object only, matching the schema given.`;

const describeProfile = (p: Profile) => `cares about: ${p.areas.join(", ")}; ${describeAnswers(p.answers)}`;

const describeChoices = (keys: QuestionKey[]) =>
  keys.map((k) => `- ${k}: ${questionByKey(k).options.map((o) => `${o.value} (${o.label})`).join(", ")}`).join("\n");

const describeBundle = (a: Allocation, season: Season) =>
  Object.entries(a)
    .map(([id, hkd]) => {
      const c = COVERS[id as keyof typeof COVERS];
      const seasonal = typeof c.leverage === "number" ? "" : " (priced by season)";
      return `- ${id} (${c.name}, ${c.kind}${seasonal}): HK$${hkd}/month buys HK$${coverFor(c.id, hkd ?? 0, season)} ${c.unit}`;
    })
    .join("\n");

const image = (url: string) => ({ type: "image_url" as const, image_url: { url } });

export const prompts: { [T in Task]: (input: Inputs[T]) => Message[] } = {
  followups: ({ areas, answered, candidates, max }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `A user setting up protection cares about: ${areas.join(", ")}. Answers so far: ${answered || "none"}.
Choose up to ${max} follow-up questions from this list that would most improve their protection, most useful first, and rephrase each prompt naturally (max 10 words). Use only these keys:
${candidates.map((c) => `- ${c.key}: ${c.prompt}`).join("\n")}
Return {"questions": [{"key": string, "prompt": string}]}.`,
    },
  ],

  interpret: ({ answers }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `A user typed their own answers to an insurance questionnaire. Map each to the closest allowed value, with your confidence (0-1). If none fits, use "unknown" with confidence 0.
Allowed values:
${describeChoices(Object.keys(answers) as QuestionKey[])}
User answers: ${JSON.stringify(answers)}
Return {"answers": {key: {"value": string, "confidence": number}}} for every key the user answered.`,
    },
  ],

  match: ({ text: need }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `A user wants protection for something in their own words: "${need}".
Available covers: ${Object.values(COVERS)
        .map((c) => `${c.id} (${c.name}: ${c.protects})`)
        .join("; ")}.
Pick the single closest cover only if it genuinely protects this need; otherwise use null. Travel cover is only for trips outside Hong Kong; local outings (e.g. hiking on Lantau) are not travel.
Return {"cover": string|null, "summary": string (one sentence to the user: what the cover does for this need, or that we don't cover it yet and have noted the request)}.`,
    },
  ],

  onboard: ({ name, profile, season, allocation, factors, notes }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `User ${name || "(new user)"} finished the onboarding questionnaire. Profile: ${describeProfile(profile)}. Plan: ${PLANS[profile.plan].name}, HK$${priceOf(profile.plan)}/month.
Optimiser bundle:
${describeBundle(allocation, season)}
Risk factors: ${factors.map((f) => `${f.cover}: ${f.factor}`).join("; ")}.
${notes.length ? `In their own words they said: ${notes.map((n) => `"${n}"`).join(", ")}. Acknowledge this briefly if relevant.\n` : ""}Return {"message": string (2 short sentences: summarise the bundle and remind them they approve every change), "reasons": {coverId: string (one sentence, max 16 words, why this cover matters for them now; do not repeat any numbers)}} with a key for every cover in the bundle.`,
    },
  ],

  rebalance: ({ name, month, season, trigger, current, suggested, factors }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `Context change for ${name} next month (${month}): ${trigger}.
Current split (amounts at ${month} prices):
${describeBundle(current, season)}
Optimiser's suggested split for ${month}:
${describeBundle(suggested, season)}
Risk factors: ${factors.map((f) => `${f.cover}: ${f.factor}`).join("; ")}.
Return {"headline": string (max 8 words), "rationale": string (2 sentences: why shift, and that nothing changes unless they confirm), "reasons": {coverId: string (one sentence, max 14 words, why this cover deserves more, less or the same next month; do not repeat any numbers)}} with a key for every cover in the suggested split.`,
    },
  ],

  verify: ({ title, criteria, screenshot, image: url, user, perk }) => [
    { role: "system", content: `${RULES}\nYou verify prevention photos strictly. If unsure, fail it and say what to retake.` },
    {
      role: "user",
      content: [
        image(url),
        {
          type: "text",
          text: `Prevention action: "${title}". Pass only if the photo clearly shows: ${criteria}
${screenshot ? "Screenshots are expected for this action." : "Also fail screenshots of other screens, stock-looking images or obviously edited photos."}
The user: ${user}. If it passes, recommend the reward they would value most: "cover" (extra cover next month), "perk" (${perk}) or "points" (flexible points for cash coupons and vouchers).
Return {"pass": boolean, "confidence": number 0-1, "reason": string (one sentence the user sees), "reward": "cover"|"perk"|"points", "rewardWhy": string (max 14 words, why this reward suits them)}.`,
        },
      ],
    },
  ],

  prevent: ({ name, plans, covers, exclude }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `${name}'s known plans over the next 3 months: ${plans.length ? plans.join("; ") : "none shared"}.
Active covers: ${covers.join(", ")}.
For their plans and covers, identify controllable causes of loss and write up to 3 short prevention actions the user can prove with one photo or screenshot.
Each action must protect one of the active covers. Avoid generic advice${exclude.length ? ` and do not repeat: ${exclude.join("; ")}` : ""}.
Return {"actions": [{"cover": one of [${covers.join(", ")}], "title": string (max 6 words), "detail": string (max 16 words, what to photograph), "criteria": string (what the photo must clearly show to pass), "screenshot": boolean (true if a screenshot is the natural proof)}]}.`,
    },
  ],

  propose: ({ text: idea, covers }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `A user proposes their own prevention action: "${idea}". Their covers: ${covers.join(", ")}.
Decide if it genuinely reduces the risk of loss for one of these covers AND can be proven with one photo or screenshot. If not, say why in one friendly sentence.
Return {"verifiable": boolean, "cover": one of [${covers.join(", ")}], "title": string (max 6 words), "detail": string (max 16 words, what to photograph), "criteria": string (what the photo must clearly show), "screenshot": boolean, "reason": string (one sentence)}.`,
    },
  ],

  claim: ({ cover, description, amountHKD, limitHKD, evidence, image: url }) => [
    {
      role: "system",
      content: `${RULES}\nYou assess insurance claims for Hong Kong prices. You can approve or refer to a human; you can never deny.`,
    },
    {
      role: "user",
      content: [
        ...(url ? [image(url)] : []),
        {
          type: "text" as const,
          text: `${COVERS[cover].name} claim. What it covers: ${COVERS[cover].trigger} Limit HK$${limitHKD}.
The user says: "${description}". Amount claimed: HK$${amountHKD}. Evidence provided: ${evidence}${url ? " (photo attached)" : " (no photo)"}.
Estimate a fair amount in HK$. Use "approve" only when the evidence clearly supports a genuine, covered loss. Use "refer_to_human" if evidence is missing, unclear, inconsistent, looks edited or reused, or the loss may not be covered.
Return {"finding": string (short), "severity": "none"|"minor"|"moderate"|"severe", "estimateHKD": number, "decision": "approve"|"refer_to_human", "reason": string (one sentence)}.`,
        },
      ],
    },
  ],
};
