"use client";

import { AlertTriangle, BadgeCheck, IdCard, Lock, RotateCcw, ScanLine, UserRound } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";
import { useStore, type IdOutcome } from "@/lib/store";
import { Card, Pill, Typing } from "./ui";

const DOCS = [
  { id: "hkid", label: "HKID" },
  { id: "passport", label: "Passport" },
  { id: "permit", label: "Mainland Travel Permit" },
  { id: "other", label: "Other ID" },
] as const;

type Doc = (typeof DOCS)[number]["id"];
type Status = "pending" | "checking" | IdOutcome | "manual";

interface Person {
  id: string;
  label: string;
}

const OUTCOME: Record<Exclude<IdOutcome, "pass">, { text: string; next: "retry" | "switch" | "manual" }> = {
  blurry: { text: "The photo is too blurry to read. Retake it in good light, flat on a table.", next: "retry" },
  expired: { text: "This document has expired. Use a valid one or choose another ID.", next: "switch" },
  mismatch: { text: "The name doesn't match your account, so a person will check it within one working day.", next: "manual" },
};

/**
 * Placeholder for identity verification. In production this hands off to the insurer partner's
 * licensed eKYC provider. The prototype collects nothing: no image, number or name leaves the page.
 * The outcome is set from the demo panel to show the failure paths.
 */
export function IdentityCheck({ people }: { people: Person[] }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-teal-dark">
          <IdCard className="size-4" />
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">Verify identity</p>
            <Pill>Placeholder</Pill>
          </div>
          <p className="text-xs text-subtle">Needed by the insurer before your first payout. Takes under a minute.</p>
        </div>
      </div>
      {people.map((p) => (
        <IdentityRow key={p.id} label={p.label} />
      ))}
      <p className="flex gap-1.5 text-[11px] leading-snug text-subtle">
        <Lock className="mt-px size-3 shrink-0" />
        In the live product a licensed eKYC partner checks the document. This demo doesn&apos;t capture or store any ID data.
      </p>
    </Card>
  );
}

function IdentityRow({ label }: { label: string }) {
  const outcome = useStore((s) => s.idOutcome);
  const [doc, setDoc] = useState<Doc>("hkid");
  const [status, setStatus] = useState<Status>("pending");
  const docLabel = DOCS.find((d) => d.id === doc)!.label;

  const scan = () => {
    setStatus("checking");
    setTimeout(() => setStatus(outcome === "mismatch" ? "manual" : outcome), 1200);
  };
  const failure = status === "blurry" || status === "expired" ? OUTCOME[status] : null;

  return (
    <div className="rounded-xl bg-mist p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">{label}</p>
        {status !== "pass" && status !== "manual" && (
          <select
            value={doc}
            disabled={status === "checking"}
            onChange={(e) => {
              setDoc(e.target.value as Doc);
              setStatus("pending");
            }}
            className="rounded-full bg-white px-2 py-1 text-[11px] ring-1 ring-line"
          >
            {DOCS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="mt-2">
        {(status === "pending" || failure) && (
          <>
            {failure && (
              <p className="mb-2 flex gap-1.5 text-xs text-alert">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {failure.text}
              </p>
            )}
            <button
              onClick={scan}
              className={cx(
                "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-lilac bg-white py-3 text-xs text-muted transition hover:border-teal hover:text-navy",
              )}
            >
              {failure ? <RotateCcw className="size-4" /> : <ScanLine className="size-4" />} {failure ? "Try again" : "Scan"} {docLabel}
            </button>
          </>
        )}
        {status === "checking" && (
          <p className="flex items-center justify-center gap-2 py-3 text-xs text-subtle">
            <Typing /> Checking document…
          </p>
        )}
        {status === "pass" && (
          <p className="flex items-center gap-1.5 py-1 text-xs font-medium text-good">
            <BadgeCheck className="size-4" /> {docLabel} verified (demo)
          </p>
        )}
        {status === "manual" && (
          <p className="flex gap-1.5 py-1 text-xs text-muted">
            <UserRound className="mt-0.5 size-3.5 shrink-0" /> {OUTCOME.mismatch.text} You can start your cover meanwhile; payouts wait for the check.
          </p>
        )}
      </div>
    </div>
  );
}
