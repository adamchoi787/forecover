import { daysBetween } from "./calendar";
import { COVERS, type CoverId } from "./covers";

/**
 * Claims for every claim-based cover. Deterministic rules run before the AI: they block what
 * isn't covered and send edge cases to a person. The AI then assesses the evidence; it can
 * approve or refer, never decline.
 */

export interface Evidence {
  label: string;
  /** What a good photo of this evidence shows, for the AI. */
  hint: string;
}

interface ClaimSpec {
  prompt: string;
  evidence: Evidence;
  /** A partner alternative to cash, offered only where it suits and the user chooses it. */
  alternative?: { title: string; detail: string };
}

export const CLAIM_SPECS: Partial<Record<CoverId, ClaimSpec>> = {
  device: {
    prompt: "What happened to your device?",
    evidence: { label: "Photo of the damage", hint: "the damaged device" },
    alternative: { title: "Free repair at FixIt, plus a loaner phone", detail: "No excess, same-day slot, keep working while it's fixed" },
  },
  accident: { prompt: "How were you hurt?", evidence: { label: "Medical receipt or report", hint: "a medical receipt, discharge note or doctor's report" } },
  travel: { prompt: "What happened on your trip?", evidence: { label: "Medical bill from abroad", hint: "a medical bill or receipt from treatment abroad" } },
  bicycle: {
    prompt: "What happened to your bike?",
    evidence: { label: "Police report or damage photo", hint: "a police report for theft, or the damaged bicycle" },
  },
  helper: { prompt: "What happened to your helper?", evidence: { label: "Clinic or hospital receipt", hint: "a clinic or hospital receipt for the helper" } },
  scam: { prompt: "What happened? Include how you were contacted.", evidence: { label: "Police report and transaction record", hint: "a police report or a bank/e-wallet transaction record" } },
  contents: {
    prompt: "What was damaged or stolen at home?",
    evidence: { label: "Photo of the damage or a police report", hint: "damaged belongings at home, or a police report" },
    alternative: { title: "Replacement through CityHome partner stores", detail: "Like-for-like replacement delivered, no excess" },
  },
  pet: {
    prompt: "What was your pet treated for?",
    evidence: { label: "Vet invoice", hint: "a veterinary invoice" },
    alternative: { title: "Pay PawCare directly", detail: "We settle the vet bill for you, nothing out of pocket" },
  },
  hospitalCash: { prompt: "When were you in hospital?", evidence: { label: "Discharge summary", hint: "a hospital discharge summary showing dates" } },
  outpatient: { prompt: "Which doctor did you see, and why?", evidence: { label: "Clinic receipt", hint: "a clinic or doctor's receipt" } },
};

export const claimableCovers = () => (Object.keys(CLAIM_SPECS) as CoverId[]).filter((id) => COVERS[id].kind === "indemnity");

export const WAITING_DAYS: Partial<Record<CoverId, number>> = { device: 14, pet: 14, contents: 7 };

export interface PreCheck {
  /** Not covered: the claim can't be made. */
  block?: string;
  /** Covered, but a person must review it. */
  refer?: string;
  /** Amount above the limit: pay up to the limit. */
  capped?: number;
}

export function preCheck(args: {
  cover: CoverId;
  held: boolean;
  coverStart?: string;
  incidentDate: string;
  today: string;
  amountHKD: number;
  limitHKD: number;
  previous: { cover: CoverId; incidentDate: string }[];
}): PreCheck {
  const { cover, held, coverStart, incidentDate, today, amountHKD, limitHKD, previous } = args;
  if (!held) return { block: `${COVERS[cover].name} isn't on your plan this month. Add it in Plan from next cycle.` };
  if (incidentDate > today) return { block: "The date is in the future. Pick the day it happened." };
  if (coverStart && incidentDate < coverStart) return { block: "This happened before your cover started, so it isn't covered." };

  const result: PreCheck = {};
  if (amountHKD > limitHKD) result.capped = limitHKD;
  const waiting = WAITING_DAYS[cover];
  if (waiting && coverStart && daysBetween(coverStart, incidentDate) < waiting) {
    result.refer = `Inside the ${waiting}-day waiting period for new ${COVERS[cover].short.toLowerCase()} cover, so a person will check it.`;
  } else if (previous.some((c) => c.cover === cover && c.incidentDate === incidentDate)) {
    result.refer = "You already claimed for this cover on the same day, so a person will check it isn't a duplicate.";
  }
  return result;
}
