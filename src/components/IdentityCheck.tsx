"use client";

import { BadgeCheck, IdCard, Lock, ScanLine } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";
import { Card, Pill, Typing } from "./ui";

type Doc = "hkid" | "passport";
type Status = "pending" | "checking" | "verified";

interface Person {
  id: string;
  label: string;
}

/**
 * Placeholder for identity verification (HKID or passport). In production this hands
 * off to the insurer partner's licensed eKYC provider. The prototype collects nothing:
 * no image, number or name leaves the page.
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
  const [doc, setDoc] = useState<Doc>("hkid");
  const [status, setStatus] = useState<Status>("pending");

  const scan = () => {
    setStatus("checking");
    setTimeout(() => setStatus("verified"), 1200);
  };

  return (
    <div className="rounded-xl bg-mist p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium">{label}</p>
        {status !== "verified" && (
          <div className="flex rounded-full bg-white p-0.5 text-[11px] ring-1 ring-line">
            {(["hkid", "passport"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDoc(d)}
                disabled={status === "checking"}
                className={cx("rounded-full px-2.5 py-1", doc === d ? "bg-navy text-white" : "text-subtle")}
              >
                {d === "hkid" ? "HKID" : "Passport"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-2">
        {status === "pending" && (
          <button
            onClick={scan}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-lilac bg-white py-3 text-xs text-muted transition hover:border-teal hover:text-navy"
          >
            <ScanLine className="size-4" /> Scan {doc === "hkid" ? "HKID card" : "passport photo page"}
          </button>
        )}
        {status === "checking" && (
          <p className="flex items-center justify-center gap-2 py-3 text-xs text-subtle">
            <Typing /> Checking document…
          </p>
        )}
        {status === "verified" && (
          <p className="flex items-center gap-1.5 py-1 text-xs font-medium text-good">
            <BadgeCheck className="size-4" /> {doc === "hkid" ? "HKID" : "Passport"} verified (demo)
          </p>
        )}
      </div>
    </div>
  );
}
