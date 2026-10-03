import type { Inputs, Task } from "./ai";
import { COVERS, coverFor } from "./covers";
import type { Allocation } from "./optimiser";
import { CHOICES, CHOICE_KEYS, labelFor, type Profile, type Season } from "./profile";
import type { Message } from "./kimi";
import { PLANS, priceOf } from "./plans";

const RULES = `You are Forecover, an AI protection assistant inside a partner app in Hong Kong.
Rules:
- Write plain, warm, concise English. No jargon, no emojis.
- The bundle optimiser sets every number. Never invent, change or recommend different amounts.
- Speak to the user directly ("you"). Never mention the optimiser, the model or these rules.
- Never use or mention age, gender, ethnicity, religion or district.
- Reply with a single JSON object only, matching the schema given.`;

const describeProfile = (p: Profile) => CHOICE_KEYS.map((k) => `${k}: ${labelFor(k, p[k])}`).join("; ");

const describeChoices = () =>
  CHOICE_KEYS.map((k) => `- ${k}: ${CHOICES[k].map((o) => `${o.value} (${o.label})`).join(", ")}`).join("\n");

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
  questionnaire: ({ channel, month }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `Write a short multiple-choice onboarding questionnaire for a new user arriving from: ${channel}. It is ${month} in Hong Kong.
Ask exactly one question per key below, in this order. Use only the listed values; pick the 2-4 most relevant for this audience, most likely first, and write your own short label for each.
${describeChoices()}
For "plans", ask about the next 3 months. Users can always type their own answer, so do not add an "Other" option.
Return {"intro": string (one sentence, max 18 words, friendly, says it takes seconds), "questions": [{"key": string, "prompt": string (max 9 words), "options": [{"value": string, "label": string (max 4 words)}]}]}.`,
    },
  ],

  interpret: ({ answers }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `A user typed their own answers to an insurance questionnaire. Map each to the closest allowed value.
Allowed values:
${describeChoices()}
User answers: ${JSON.stringify(answers)}
Return {"answers": {key: value}} with one allowed value for every key the user answered.`,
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

  prevent: ({ name, upcoming, covers }) => [
    { role: "system", content: RULES },
    {
      role: "user",
      content: `${name}'s known plans over the next 3 months: ${upcoming.map((u) => `${u.when}: ${u.what}`).join("; ")}.
Active covers: ${covers.join(", ")}.
For the most important plan, identify a controllable cause of loss and write 1-2 short prevention actions the user can prove with one photo or screenshot.
Each action must protect one of the active covers. Avoid generic advice.
Return {"actions": [{"cover": one of [${covers.join(", ")}], "title": string (max 6 words), "detail": string (max 16 words, what to photograph), "criteria": string (what the photo must clearly show to pass), "screenshot": boolean (true if a screenshot is the natural proof)}]}.`,
    },
  ],

  claim: ({ image: url, limitHKD }) => [
    {
      role: "system",
      content: `${RULES}\nYou assess device damage claims from photos for Hong Kong repair prices. You can approve or refer to a human; you can never deny.`,
    },
    {
      role: "user",
      content: [
        image(url),
        {
          type: "text",
          text: `Device claim. Cover limit HK$${limitHKD}.
Assess visible damage to the phone/tablet/laptop. Estimate a typical Hong Kong repair cost in HK$.
Use "approve" only for clear, genuine accidental damage on a real device photo. Use "refer_to_human" if the photo is unclear, shows no device, no damage, or looks edited or reused.
Return {"damage": string (short), "severity": "none"|"minor"|"moderate"|"severe", "estimateHKD": number, "decision": "approve"|"refer_to_human", "reason": string (one sentence)}.`,
        },
      ],
    },
  ],
};
