"use client";

import { CheckCircle2, CloudLightning, Smartphone, UserRound, Zap } from "lucide-react";
import { useState } from "react";
import { askAI } from "@/lib/client";
import { coverFor } from "@/lib/covers";
import { hkd, hktClock } from "@/lib/format";
import { contextOf, useStore, type Claim, type Payout } from "@/lib/store";
import { PhotoButton } from "../PhotoButton";
import { Card, Pill, SourceBadge, Typing } from "../ui";

export function Claims() {
  const payouts = useStore((s) => s.payouts);
  const claims = useStore((s) => s.claims);
  const wallet = useStore((s) => s.wallet);
  const hasDevice = useStore((s) => (s.current.device ?? 0) > 0);

  return (
    <div className="space-y-3 bg-mist p-4">
      <section className="rounded-3xl bg-navy p-5 text-white">
        <p className="text-xs text-lilac">Wallet balance</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{hkd(wallet)}</p>
        <p className="mt-1 text-xs text-lilac">Payouts land here automatically.</p>
      </section>

      <h3 className="px-1 pt-1 text-xs font-medium tracking-wider text-subtle uppercase">Automatic payouts</h3>
      {payouts.length ? payouts.map((p) => <PayoutCard key={p.id} payout={p} />) : (
        <Card className="text-sm text-muted">
          No payouts yet. When a covered event happens, such as a Signal 8 or a major MTR delay during your hours, you&apos;re paid automatically. No claim form.
        </Card>
      )}

      {hasDevice && (
        <>
          <h3 className="px-1 pt-1 text-xs font-medium tracking-wider text-subtle uppercase">Device claim</h3>
          <DeviceClaim />
          {claims.map((c) => (
            <ClaimResult key={c.id} claim={c} />
          ))}
        </>
      )}
    </div>
  );
}

function PayoutCard({ payout }: { payout: Payout }) {
  const seconds = Math.max(1, Math.round((Date.parse(payout.paidAt) - Date.parse(payout.issueTime)) / 1000));
  const steps = [
    { icon: CloudLightning, text: `${payout.issuer} reported ${payout.label}`, time: payout.issueTime },
    { icon: Zap, text: "Trigger matched your cover and hours", time: payout.paidAt },
    { icon: CheckCircle2, text: `${hkd(payout.amount)} paid to wallet`, time: payout.paidAt },
  ];

  return (
    <Card className="animate-rise">
      <div className="flex items-center justify-between">
        <p className="font-medium">{hkd(payout.amount)} · {payout.label}</p>
        <Pill tone={payout.source === "live" ? "teal" : "neutral"}>{payout.source === "live" ? "Live HKO" : "Simulated"}</Pill>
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
      <p className="mt-2 text-[11px] text-subtle">Signal to payout: {seconds}s · no claim form</p>
    </Card>
  );
}

function DeviceClaim() {
  const forceSaved = useStore((s) => s.forceSaved);
  const addClaim = useStore((s) => s.addClaim);
  const limit = useStore((s) => coverFor("device", s.current.device ?? 0, contextOf(s).season));
  const [busy, setBusy] = useState(false);

  async function submit(image: string) {
    setBusy(true);
    const { data, source } = await askAI("claim", { image, limitHKD: limit }, forceSaved);
    addClaim(data, source, limit);
    setBusy(false);
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-teal-dark">
          <Smartphone className="size-4" />
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium">Cracked screen or accidental damage?</p>
          <p className="text-xs text-subtle">Photo the damage. AI assesses it in seconds; a person reviews anything it can&apos;t approve. Repair limit {hkd(limit)}.</p>
        </div>
      </div>
      {busy ? (
        <p className="flex items-center gap-2 text-xs text-subtle">
          <Typing /> Assessing damage with AI vision…
        </p>
      ) : (
        <PhotoButton label="Photo the damage" onImage={submit} />
      )}
    </Card>
  );
}

function ClaimResult({ claim }: { claim: Claim }) {
  const approved = claim.decision === "approve";
  return (
    <Card className="animate-rise space-y-2">
      <div className="flex items-center justify-between">
        <Pill tone={approved ? "good" : "sun"}>
          {approved ? <CheckCircle2 className="size-3" /> : <UserRound className="size-3" />}
          {approved ? "Approved" : "With a claims handler"}
        </Pill>
        <SourceBadge source={claim.source} />
      </div>
      <p className="text-sm font-medium">{claim.damage}</p>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <Stat label="Severity" value={claim.severity} />
        <Stat label="Estimate" value={hkd(claim.estimateHKD)} />
        <Stat label="Paid" value={approved ? hkd(claim.payout) : "Pending"} />
      </div>
      <p className="text-xs text-muted">{claim.reason}</p>
      {!approved && <p className="text-xs text-subtle">AI never declines a claim. A person will review this within one working day.</p>}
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
