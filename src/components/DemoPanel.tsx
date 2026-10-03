"use client";

import { CloudLightning, CloudRain, ExternalLink, EyeOff, FastForward, RadioTower, RotateCcw, Ticket, TrainFront, Wind, X } from "lucide-react";
import { cx } from "@/lib/format";
import { useWeather } from "@/lib/hooks";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { SCENES, SHORTCUTS } from "@/lib/scenes";
import { nextContextOf, useStore, type IdOutcome } from "@/lib/store";
import { SourceBadge } from "./ui";

/** Presenter controls: personas, scene shortcuts, weather simulation, AI fallback and reset. */
export function DemoPanel({ onClose }: { onClose?: () => void }) {
  const s = useStore();
  const weather = useWeather((w) => w.status);
  const next = nextContextOf(s);

  return (
    <aside className="w-full max-w-xs space-y-5 rounded-3xl bg-navy-2 p-5 text-sm text-white ring-1 ring-white/10">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-bold">Demo controls</p>
          <p className="text-xs text-lilac">Keys 1–8 · T · S · B · M · E · C · R · H</p>
        </div>
        {onClose ? (
          <button onClick={onClose} aria-label="Close demo controls" className="text-lilac hover:text-white">
            <X className="size-5" />
          </button>
        ) : (
          <button onClick={s.togglePanel} title="Hide panel (H)" className="text-lilac hover:text-white">
            <EyeOff className="size-4" />
          </button>
        )}
      </div>

      <Section title="Persona">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-white/5 p-1">
          {(Object.keys(PERSONAS) as PersonaId[]).map((id) => (
            <button
              key={id}
              onClick={() => s.selectPersona(id)}
              className={cx("rounded-full py-1.5 text-xs transition", s.personaId === id ? "bg-teal font-medium text-navy" : "text-lilac hover:text-white")}
            >
              {PERSONAS[id].name}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-lilac">{PERSONAS[s.personaId].role}</p>
      </Section>

      <Section title="Scenes">
        <div className="grid grid-cols-2 gap-1.5">
          {SCENES.map((scene) => (
            <button key={scene.key} onClick={scene.run} className="flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-2 text-left text-xs hover:bg-white/10">
              <kbd className="grid size-5 place-items-center rounded bg-white/10 text-[10px] text-teal">{scene.key}</kbd>
              {scene.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Payout triggers">
        <div className="grid grid-cols-3 gap-1">
          <Control icon={Wind} label="Signal 1" hint="T" active={s.simulated?.kind === "signal1"} onClick={SHORTCUTS.t} />
          <Control icon={CloudLightning} label="Signal 8" hint="S" active={s.simulated?.kind === "signal8"} onClick={SHORTCUTS.s} />
          <Control icon={CloudRain} label="Rain" hint="B" active={s.simulated?.kind === "blackRain"} onClick={SHORTCUTS.b} />
          <Control icon={TrainFront} label="MTR" hint="M" active={s.simulated?.kind === "mtr"} onClick={SHORTCUTS.m} />
          <Control icon={Ticket} label="Event" hint="E" active={s.simulated?.kind === "eventCancelled"} onClick={SHORTCUTS.e} />
          <Control icon={RadioTower} label="Live" hint="C" active={!s.simulated} onClick={SHORTCUTS.c} />
        </div>
        <p className="mt-1.5 text-xs text-lilac">
          {weather?.trigger ? `${weather.trigger.label} (${weather.source})` : `${weather?.source === "simulated" ? "Simulated" : "Live"}: no trigger`}
        </p>
      </Section>

      <Section title="Cycle & AI">
        <button
          onClick={s.advanceCycle}
          disabled={!s.onboarded}
          className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-40"
        >
          <FastForward className="size-4 text-teal" />
          Start {next.month} cycle
        </button>
        <label className="mt-2 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs">
          <span>ID check outcome</span>
          <select value={s.idOutcome} onChange={(e) => s.setIdOutcome(e.target.value as IdOutcome)} className="rounded bg-navy px-1.5 py-0.5 text-xs">
            <option value="pass">Verified</option>
            <option value="blurry">Too blurry</option>
            <option value="expired">Expired</option>
            <option value="mismatch">Name mismatch</option>
          </select>
        </label>
        <label className="mt-2 flex cursor-pointer items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs">
          <span>Force saved AI replies</span>
          <input type="checkbox" checked={s.forceSaved} onChange={(e) => s.setForceSaved(e.target.checked)} className="accent-teal" />
        </label>
        <div className="mt-2 flex items-center justify-between text-xs text-lilac">
          <span>Last AI reply</span>
          <SourceBadge source={s.lastSource} />
        </div>
      </Section>

      <div className="flex gap-2">
        <button onClick={s.reset} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 py-2 text-xs hover:bg-white/15">
          <RotateCcw className="size-3.5" /> Reset (R)
        </button>
        <a href="/partner" target="_blank" className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-teal py-2 text-xs font-medium text-navy hover:bg-teal-dark hover:text-white">
          Partner view <ExternalLink className="size-3.5" />
        </a>
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[11px] font-medium tracking-wider text-lilac uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Control({ icon: Icon, label, hint, active, onClick }: { icon: typeof X; label: string; hint: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={`${label} (${hint})`}
      className={cx("flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] transition", active ? "bg-teal text-navy" : "bg-white/5 hover:bg-white/10")}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}
