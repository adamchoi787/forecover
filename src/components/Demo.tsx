"use client";

import { useEffect, useSyncExternalStore } from "react";
import { warmUp } from "@/lib/client";
import { useHydrated, useTriggerEngine } from "@/lib/hooks";
import { SHORTCUTS } from "@/lib/scenes";
import { personaOf, useStore } from "@/lib/store";
import { DemoPanel } from "./DemoPanel";
import { ForecoverApp } from "./ForecoverApp";
import { PartnerEmbed } from "./PartnerEmbed";
import { PhoneFrame } from "./PhoneFrame";
import { loadQuestionnaire } from "./screens/Onboarding";
import { Logo } from "./ui";

export function Demo() {
  const hydrated = useHydrated();
  if (!hydrated) return <Splash />;
  return <Stage />;
}

function Stage() {
  const embedded = useStore((s) => s.frame === "embed");
  const panelHidden = useStore((s) => s.panelHidden);
  const mobilePanel = useStore((s) => s.mobilePanel);
  const setMobilePanel = useStore((s) => s.setMobilePanel);
  const wide = useMediaQuery("(min-width: 1024px)");

  useTriggerEngine();
  useShortcuts();
  const month = useStore((s) => personaOf(s).current.month);
  const forceSaved = useStore((s) => s.forceSaved);
  useEffect(() => void warmUp(), []);
  useEffect(() => void loadQuestionnaire(embedded, month, forceSaved), [embedded, month, forceSaved]);

  const app = embedded ? <PartnerEmbed /> : <ForecoverApp />;

  // Phones: the app is the whole screen, with controls behind a long-press on the logo.
  if (!wide) {
    return (
      <>
        <div className="h-dvh">{app}</div>
        {mobilePanel && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4" onClick={() => setMobilePanel(false)}>
            <div onClick={(e) => e.stopPropagation()} className="max-h-full overflow-y-auto">
              <DemoPanel onClose={() => setMobilePanel(false)} />
            </div>
          </div>
        )}
      </>
    );
  }

  // Laptops and venue screens: phone mock-up plus presenter controls.
  return (
    <div className="flex min-h-dvh items-center justify-center gap-12 bg-[radial-gradient(ellipse_at_top,#241b66_0%,#0a0842_60%)] p-6">
      {!panelHidden && <Intro />}
      <PhoneFrame partner={embedded}>{app}</PhoneFrame>
      {!panelHidden && <DemoPanel />}
    </div>
  );
}

const LOOP = [
  ["Understand", "today's context and plans for the next 3 months"],
  ["Protect", "a small plan aimed at what you care about"],
  ["Prevent", "actions generated for each event"],
  ["Verify", "AI, device data and human audit"],
  ["Reward", "extra cover, partner perks or points"],
  ["Recover", "cash, automatic payout or partner fulfilment"],
  ["Learn", "better protection and rewards next time"],
];

function Intro() {
  return (
    <div className="hidden w-72 text-white xl:block">
      <Logo className="text-3xl" />
      <p className="mt-3 text-xl font-medium">Protection that sees what&apos;s coming.</p>
      <p className="mt-3 text-sm leading-relaxed text-lilac">
        For people traditional insurance never reaches: small monthly plans, no jargon, protection for what you actually care about, and value
        even when nothing goes wrong.
      </p>
      <ol className="mt-5 space-y-1.5 text-sm">
        {LOOP.map(([step, detail], i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal text-[11px] font-bold text-navy">{i + 1}</span>
            <span>
              <span className="font-medium">{step}</span> <span className="text-lilac">· {detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-xs text-subtle">HKAI Summit · bolttech track · Team Fable6.7</p>
    </div>
  );
}

function Splash() {
  return (
    <div className="grid h-dvh place-items-center bg-navy">
      <Logo className="animate-pulse text-2xl" />
    </div>
  );
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.matches("input:not([type=range]), textarea, [contenteditable]");
      if (e.metaKey || e.ctrlKey || e.altKey || typing) return;
      SHORTCUTS[e.key.toLowerCase()]?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => true,
  );
}
