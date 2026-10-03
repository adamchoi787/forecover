"use client";

import { Bike, ClipboardList, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { hkd } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ForecoverApp } from "./ForecoverApp";
import { Logo } from "./ui";

const PARTNER_COLOR = "#ff5a36";

/** Forecover embedded in "DashGo", a fictional delivery platform, as it would ship through a partner. */
export function PartnerEmbed() {
  const wallet = useStore((s) => s.wallet);

  return (
    <div className="flex h-full flex-col bg-white">
      <header className="px-4 pt-2 pb-3 text-white" style={{ background: PARTNER_COLOR }}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-lg font-bold">
            <Bike className="size-5" /> DashGo
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium">
            <Wallet className="size-3.5" /> {hkd(wallet)}
          </span>
        </div>
        <p className="mt-1 text-xs text-white/85">Online · 6 orders today</p>
      </header>

      <div className="flex items-center justify-between bg-navy px-4 py-2">
        <Logo className="text-sm" />
        <span className="text-[10px] text-lilac">Protection for DashGo riders</span>
      </div>

      <div className="min-h-0 flex-1">
        <ForecoverApp embedded />
      </div>

      <nav className="grid grid-cols-4 border-t border-line bg-white pt-2 pb-3 text-[11px] text-subtle">
        {[
          { label: "Orders", icon: ClipboardList },
          { label: "Earnings", icon: Wallet },
          { label: "Protect", icon: ShieldCheck, active: true },
          { label: "Account", icon: UserRound },
        ].map(({ label, icon: Icon, active }) => (
          <span key={label} className="flex flex-col items-center gap-0.5" style={active ? { color: PARTNER_COLOR } : undefined}>
            <Icon className="size-5" />
            {label}
          </span>
        ))}
      </nav>
    </div>
  );
}
