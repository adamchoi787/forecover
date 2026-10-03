"use client";

import { CheckCircle2, CloudLightning, FileText, ShieldQuestion, Ticket, UserRound, Wallet, Wrench, Zap } from "lucide-react";
import { useState } from "react";
import { askAI } from "@/lib/client";
import { CLAIM_SPECS, claimableCovers, preCheck } from "@/lib/claims";
import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { cx, hkd, hktClock } from "@/lib/format";
import { contextOf, todayOf, useStore, type Claim, type Payout } from "@/lib/store";
import { MONTHLY_PAYOUT_CAP } from "@/lib/triggers";
import { PhotoButton } from "../PhotoButton";
import { Button, Card, Pill, SourceBadge, Typing } from "../ui";

export function Claims() {
  const payouts = useStore((s) => s.payouts);
  const claims = useStore((s) => s.claims);
  const wallet = useStore((s) => s.wallet);

  return (
    <div className="space-y-3 bg-mist p-4">
      <section className="rounded-3xl bg-navy p-5 text-white">
        <p className="text-xs text-lilac">Wallet balance</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{hkd(wallet)}</p>
        <p className="mt-1 text-xs text-lilac">Payouts land here automatically.</p>
      </section>

      <h3 className="px-1 pt-1 text-xs font-medium tracking-wider text-subtle uppercase">Automatic payouts</h3>
      {payouts.length ? (
        payouts.map((p) => <PayoutCard key={p.id} payout={p} />)
      ) : (
        <Card className="text-sm text-muted">
          No payouts yet. When a covered event happens, such as a Signal 8 or a major MTR delay during your hours, you&apos;re paid automatically. No claim
          form. At most one payout per cover per day, and {MONTHLY_PAYOUT_CAP} a month.
        </Card>
      )}

      <h3 className="px-1 pt-1 text-xs font-medium tracking-wider text-subtle uppercase">Claims</h3>
      <ClaimForm />
      {claims.map((c) => (
        <ClaimResult key={c.id} claim={c} />
      ))}
    </div>
  );
}

function PayoutCard({ payout }: { payout: Payout }) {
  const swap = useStore((s) => s.swapPayout);
  const seconds = Math.max(1, Math.round((Date.parse(payout.paidAt) - Date.parse(payout.issueTime)) / 1000));
  const steps = [
    { icon: CloudLightning, text: `${payout.issuer}: ${payout.label}`, time: payout.issueTime },
    { icon: Zap, text: "Matched to your cover", time: payout.paidAt },
    { icon: CheckCircle2, text: `${hkd(payout.amount)} paid to wallet`, time: payout.paidAt },
  ];
  const isEvent = payout.issuer === "Organiser";

  return (
    <Card className="animate-rise">
      <div className="flex items-center justify-between">
        <p className="font-medium">
          {hkd(payout.amount)} · {payout.label}
        </p>
        <Pill tone={payout.source === "live" ? "teal" : "neutral"}>{payout.source === "live" ? "Live" : "Simulated"}</Pill>
      </div>
      <ol className="mt-3 space-y-2 border-l border-line pl-4">
        {steps.map(({ icon: Icon, text, time }) => (
          <li key={text} className="relative text-xs">
            <Icon className="absolute -left-[23px] size-3.5 rounded-full bg-white text-teal" />
            <span className="text-navy">{text}</span>
            <span className="ml-2 text-subtle tabular-nums">{hktClock(time)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-subtle">Event to payout: {seconds}s · no claim form</p>
      {payout.notes.map((n, i) => (
        <p key={i} className="mt-1 text-[11px] text-subtle">
          {n} (one payout per cover per day)
        </p>
      ))}
      {isEvent &&
        (payout.swapped ? (
          <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-sun/20 p-2.5 text-xs">
            <Ticket className="size-4" /> Swapped for a {hkd(payout.swapped.valueHKD)} {payout.swapped.title.toLowerCase()}
          </p>
        ) : (
          <button onClick={() => swap(payout.id)} className="mt-2 flex w-full items-center gap-2.5 rounded-xl border border-teal bg-ice/60 p-2.5 text-left">
            <Ticket className="size-4 shrink-0 text-teal-dark" />
            <span className="text-xs">
              <span className="block font-medium">Prefer a {hkd(Math.round(payout.amount * 1.6))} credit for a future concert?</span>
              <span className="text-subtle">Optional. Swap your cash for StageLine credit; keeping the cash is fine too.</span>
            </span>
          </button>
        ))}
    </Card>
  );
}

/** Claims for any claim-based cover: the rules check first, then the AI assesses the evidence. */
function ClaimForm() {
  const s = useStore();
  const today = todayOf(s.cycle);
  const season = contextOf(s).season;
  const covers = claimableCovers();
  const firstHeld = covers.find((c) => (s.current[c] ?? 0) > 0) ?? covers[0];
  const [cover, setCover] = useState<CoverId>(firstHeld);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);

  const spec = CLAIM_SPECS[cover]!;
  const held = (s.current[cover] ?? 0) > 0;
  const limit = coverFor(cover, (s.current[cover] ?? 0) + (s.bonus[cover] ?? 0), season);
  const amountHKD = Number(amount) || 0;
  const ready = description.trim().length >= 5 && amountHKD > 0 && !!photo;

  async function submit() {
    setBlocked(null);
    const check = preCheck({
      cover,
      held,
      coverStart: s.coverStart[cover],
      incidentDate: date,
      today,
      amountHKD,
      limitHKD: limit,
      previous: s.claims.map((c) => ({ cover: c.cover, incidentDate: c.incidentDate })),
    });
    if (check.block) return setBlocked(check.block);
    const claim = { cover, description: description.trim(), amountHKD, incidentDate: date, limit, check };
    if (check.refer) {
      s.addClaim(claim, null, "saved");
    } else {
      setBusy(true);
      const { data, source } = await askAI(
        "claim",
        { cover, description: claim.description, amountHKD, limitHKD: limit, evidence: spec.evidence.label, image: photo ?? undefined },
        s.forceSaved,
      );
      s.addClaim(claim, data, source);
      setBusy(false);
    }
    setDescription("");
    setAmount("");
    setPhoto(null);
  }

  const field = "w-full rounded-xl border border-line bg-mist px-3 py-2 text-sm focus:border-teal focus:outline-none";

  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-teal-dark">
          <FileText className="size-4" />
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium">Make a claim</p>
          <p className="text-xs text-subtle">AI assesses it in seconds. A person reviews anything it can&apos;t approve; AI never declines.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {covers.map((c) => {
          const on = (s.current[c] ?? 0) > 0;
          return (
            <button
              key={c}
              onClick={() => {
                setCover(c);
                setBlocked(null);
              }}
              className={cx(
                "rounded-full border px-2.5 py-1 text-xs",
                cover === c ? "border-navy bg-navy text-white" : on ? "border-line bg-white" : "border-dashed border-line bg-white text-subtle",
              )}
            >
              {COVERS[c].short}
            </button>
          );
        })}
      </div>

      {held ? (
        <>
          <label className="block text-xs text-muted">
            {spec.prompt}
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={cx(field, "mt-1 resize-none")} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-muted">
              When did it happen?
              <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className={cx(field, "mt-1")} />
            </label>
            <label className="block text-xs text-muted">
              Amount (HK$)
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} placeholder="e.g. 1200" className={cx(field, "mt-1")} />
            </label>
          </div>
          <p className="text-[11px] text-subtle">
            Limit {hkd(limit)}
            {s.coverStart[cover] && ` · covered since ${s.coverStart[cover]}`}
          </p>
          {photo ? (
            <div className="flex items-center gap-2 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
              <img src={photo} alt="Evidence" className="size-12 rounded-lg object-cover" />
              <span className="flex-1 text-good">{spec.evidence.label} added</span>
              <button onClick={() => setPhoto(null)} className="text-subtle underline">
                Replace
              </button>
            </div>
          ) : (
            <PhotoButton label={spec.evidence.label} onImage={setPhoto} variant="secondary" />
          )}
          {blocked && <p className="text-xs text-alert">{blocked}</p>}
          {busy ? (
            <p className="flex items-center gap-2 text-xs text-subtle">
              <Typing /> Assessing with AI…
            </p>
          ) : (
            <Button className="w-full text-xs" disabled={!ready} onClick={submit}>
              Submit claim
            </Button>
          )}
        </>
      ) : (
        <p className="rounded-xl bg-mist p-3 text-xs text-muted">
          {COVERS[cover].name} isn&apos;t on your plan this month, so it can&apos;t be claimed. You can add it in Plan from next month.
        </p>
      )}
    </Card>
  );
}

function ClaimResult({ claim }: { claim: Claim }) {
  const settle = useStore((s) => s.settleClaim);
  const appeal = useStore((s) => s.appealClaim);
  const approved = claim.decision === "approve";
  const alternative = CLAIM_SPECS[claim.cover]?.alternative;
  const paid = claim.settlement === "cash" ? hkd(claim.payout) : claim.settlement === "partner" ? "Partner" : approved ? (alternative ? "Your choice" : hkd(claim.payout)) : "Pending";

  return (
    <Card className="animate-rise space-y-2">
      <div className="flex items-center justify-between">
        <Pill tone={approved ? "good" : "sun"}>
          {approved ? <CheckCircle2 className="size-3" /> : <UserRound className="size-3" />}
          {approved ? "Approved" : "With a claims handler"}
        </Pill>
        {claim.source === "rules" ? <Pill>Checked by rules</Pill> : <SourceBadge source={claim.source} />}
      </div>
      <p className="text-xs text-subtle">
        {COVERS[claim.cover].name} · happened {claim.incidentDate}
      </p>
      <p className="text-sm font-medium">{claim.finding}</p>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <Stat label="Severity" value={claim.severity} />
        <Stat label="Estimate" value={hkd(claim.estimateHKD)} />
        <Stat label="Settled" value={paid} />
      </div>
      <p className="text-xs text-muted">{claim.reason}</p>
      {claim.note && <p className="text-xs text-subtle">{claim.note}</p>}

      {approved && !claim.settlement && alternative && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium">How would you like it settled?</p>
          <button onClick={() => settle(claim.id, "cash")} className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-white p-2.5 text-left hover:border-teal">
            <Wallet className="size-4 shrink-0 text-teal-dark" />
            <span className="flex-1 text-xs">
              <span className="block font-medium">{hkd(claim.payout)} cash to your wallet</span>
              <span className="text-subtle">Arrange the repair yourself</span>
            </span>
          </button>
          <button onClick={() => settle(claim.id, "partner")} className="flex w-full items-center gap-2.5 rounded-xl border border-teal bg-ice/60 p-2.5 text-left">
            <Wrench className="size-4 shrink-0 text-teal-dark" />
            <span className="flex-1 text-xs">
              <span className="block font-medium">{alternative.title}</span>
              <span className="text-subtle">{alternative.detail}</span>
            </span>
          </button>
        </div>
      )}

      {claim.review === "random audit" && (
        <p className="flex items-center gap-1.5 text-xs text-subtle">
          <ShieldQuestion className="size-3.5" /> Selected for a random human audit. It won&apos;t delay your settlement.
        </p>
      )}
      {!approved && claim.review !== "appeal" && <p className="text-xs text-subtle">AI never declines a claim. A person will review this within one working day.</p>}
      {approved && !alternative && !claim.settlement && (
        <Button className="w-full text-xs" onClick={() => settle(claim.id, "cash")}>
          Pay {hkd(claim.payout)} to my wallet
        </Button>
      )}
      {approved && !claim.review && (
        <button onClick={() => appeal(claim.id)} className="text-xs text-subtle underline">
          Disagree with the estimate? Ask a person to review
        </button>
      )}
      {claim.review === "appeal" && <p className="text-xs text-subtle">A claims handler is reviewing this at your request.</p>}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-mist px-2 py-1.5">
      <p className="text-[10px] text-subtle">{label}</p>
      <p className="font-medium capitalize">{value}</p>
    </div>
  );
}
