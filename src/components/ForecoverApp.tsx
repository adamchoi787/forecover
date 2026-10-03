"use client";

import { Bell, Home as HomeIcon, Receipt, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef } from "react";
import { cx } from "@/lib/format";
import { personaOf, useStore, type Screen } from "@/lib/store";
import { Claims } from "./screens/Claims";
import { Home } from "./screens/Home";
import { Onboarding } from "./screens/Onboarding";
import { Plan } from "./screens/Plan";
import { Prevent } from "./screens/Prevent";
import { Logo, SourceBadge } from "./ui";

const TABS: { screen: Screen; label: string; icon: typeof HomeIcon }[] = [
  { screen: "home", label: "Home", icon: HomeIcon },
  { screen: "plan", label: "Plan", icon: SlidersHorizontal },
  { screen: "prevent", label: "Prevent", icon: ShieldCheck },
  { screen: "claims", label: "Payouts", icon: Receipt },
];

const SCREENS: Record<Screen, () => React.JSX.Element> = { onboarding: Onboarding, home: Home, plan: Plan, prevent: Prevent, claims: Claims };

/** The Forecover experience. Standalone it has its own header and tab bar; embedded it sits inside a partner app. */
export function ForecoverApp({ embedded = false }: { embedded?: boolean }) {
  const screen = useStore((s) => s.screen);
  const epoch = useStore((s) => s.epoch);
  const onboarded = useStore((s) => s.onboarded);
  const scroller = useRef<HTMLDivElement>(null);
  const Current = SCREENS[onboarded ? screen : "onboarding"];

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [screen, epoch]);

  return (
    <div className="relative flex h-full transform-gpu flex-col overflow-hidden bg-mist text-navy">
      {embedded ? onboarded && <EmbeddedTabs /> : <Header />}
      <main ref={scroller} className="no-scrollbar relative flex-1 overflow-y-auto">
        <Current key={`${epoch}-${screen}`} />
      </main>
      {!embedded && onboarded && <TabBar />}
      <Toast />
    </div>
  );
}

function Header() {
  const persona = useStore(personaOf);
  const lastSource = useStore((s) => s.lastSource);
  const setMobilePanel = useStore((s) => s.setMobilePanel);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Hidden demo-panel opener for phones: long-press the logo.
  const press = () => (timer.current = setTimeout(() => setMobilePanel(true), 700));
  const release = () => clearTimeout(timer.current);

  return (
    <header className="flex items-center justify-between bg-navy px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3">
      <button onPointerDown={press} onPointerUp={release} onPointerLeave={release} className="select-none" aria-label="Forecover">
        <Logo className="text-lg" />
      </button>
      <div className="flex items-center gap-2">
        <SourceBadge source={lastSource} />
        <span className="grid size-8 place-items-center rounded-full bg-white/10 text-xs font-medium text-white" title={persona.name}>
          {persona.initials}
        </span>
      </div>
    </header>
  );
}

function TabBar() {
  const screen = useStore((s) => s.screen);
  const setScreen = useStore((s) => s.setScreen);
  return (
    <nav className="grid grid-cols-4 border-t border-line bg-white pb-3">
      {TABS.map(({ screen: target, label, icon: Icon }) => (
        <button
          key={target}
          onClick={() => setScreen(target)}
          className={cx("flex flex-col items-center gap-0.5 pt-2.5 text-[11px]", screen === target ? "text-teal-dark" : "text-subtle")}
        >
          <Icon className="size-5" />
          {label}
        </button>
      ))}
    </nav>
  );
}

function EmbeddedTabs() {
  const screen = useStore((s) => s.screen);
  const setScreen = useStore((s) => s.setScreen);
  return (
    <div className="flex gap-1 border-b border-line bg-white px-3 py-2">
      {TABS.map(({ screen: target, label }) => (
        <button
          key={target}
          onClick={() => setScreen(target)}
          className={cx("flex-1 rounded-full py-1.5 text-xs", screen === target ? "bg-navy text-white" : "text-subtle")}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Toast() {
  const toast = useStore((s) => s.toast);
  const dismiss = useStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(dismiss, toast.tone === "payout" ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [toast, dismiss]);

  if (!toast) return null;
  return (
    <button onClick={dismiss} className="animate-drop absolute inset-x-3 top-2 z-40 flex items-start gap-3 rounded-2xl bg-white/95 p-3 text-left shadow-xl ring-1 ring-black/5 backdrop-blur">
      <span className={cx("grid size-9 shrink-0 place-items-center rounded-xl", toast.tone === "payout" ? "bg-sun text-navy" : "bg-navy text-teal")}>
        <Bell className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex justify-between text-[11px] text-subtle">
          <span>FORECOVER</span>
          <span>now</span>
        </span>
        <span className="block text-sm font-bold">{toast.title}</span>
        <span className="block text-xs text-muted">{toast.body}</span>
      </span>
    </button>
  );
}
