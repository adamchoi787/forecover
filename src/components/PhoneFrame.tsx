"use client";

import { BatteryFull, Signal, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import { hktTime } from "@/lib/format";

/** Device mock used on wide screens so the demo films like a phone. */
export function PhoneFrame({ children, partner = false }: { children: React.ReactNode; partner?: boolean }) {
  return (
    <div className="relative aspect-[390/844] h-[min(844px,calc(100dvh-48px))] shrink-0 rounded-[3rem] bg-black p-2.5 shadow-[0_30px_80px_-20px_rgba(0,186,199,.35)] ring-1 ring-white/15">
      <div className="flex h-full flex-col overflow-hidden rounded-[2.4rem] bg-white">
        <StatusBar partner={partner} />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
      <div className="absolute top-4 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
    </div>
  );
}

function StatusBar({ partner }: { partner: boolean }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(hktTime(new Date().toISOString()));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={`flex h-11 shrink-0 items-center justify-between px-7 pt-1 text-xs font-medium text-white ${partner ? "bg-[#ff5a36]" : "bg-navy"}`}>
      <span className="tabular-nums">{time}</span>
      <span className="flex items-center gap-1">
        <Signal className="size-3.5" />
        <Wifi className="size-3.5" />
        <BatteryFull className="size-4" />
      </span>
    </div>
  );
}
