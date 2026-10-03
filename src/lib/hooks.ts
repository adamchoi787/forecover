"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { askAI } from "./client";
import { simulatedWarnsum, toStatus, type WeatherKind, type WeatherStatus } from "./hko";
import type { SavedAction } from "./ai";
import { formatRange } from "./calendar";
import { describeChange } from "./context";
import type { CoverId } from "./covers";
import { suggest } from "./optimiser";
import { COVER_IDEAS, GENERATED_POINTS, PERK_BY_COVER, TASKS, type PreventionTask } from "./prevention";
import { contextOf, nextContextOf, personaOf, useStore } from "./store";
import { simulatedTrigger } from "./triggers";
import { PLAN_KINDS } from "./userPlans";

const POLL_MS = 60_000;

export const useWeather = create<{ status: WeatherStatus | null; error: boolean }>(() => ({ status: null, error: false }));

/**
 * Trigger engine: polls the live HKO warning summary every minute (or uses the
 * simulated payload in HKO's exact format) and pays out on a matching trigger.
 * MTR disruptions and event cancellations are simulated until partner feeds are available.
 */
export function useTriggerEngine() {
  const simulated = useStore((s) => s.simulated);
  const pay = useStore((s) => s.pay);
  const weatherSim = simulated && (simulated.kind === "signal1" || simulated.kind === "signal8" || simulated.kind === "blackRain") ? simulated : null;
  const weatherKind = weatherSim?.kind as WeatherKind | undefined;
  const weatherTime = weatherSim?.issueTime;

  // Simulated MTR or event trigger: the weather feed keeps running live alongside it.
  useEffect(() => {
    const kind = simulated?.kind;
    if (!simulated || (kind !== "mtr" && kind !== "eventCancelled")) return;
    // MTR delays hit the user's own line when they've told us one.
    const line = (useStore.getState().profile.answers.mtrLines ?? []).find((l) => l !== "unknown");
    const t = setTimeout(() => pay(simulatedTrigger(kind, simulated.issueTime, line), "simulated"), 1200);
    return () => clearTimeout(t);
  }, [simulated, pay]);

  useEffect(() => {
    if (weatherKind && weatherTime) {
      const status = toStatus(simulatedWarnsum(weatherKind, weatherTime), "simulated");
      useWeather.setState({ status, error: false });
      const t = setTimeout(() => status.trigger && pay(status.trigger, "simulated"), 1200);
      return () => clearTimeout(t);
    }

    let live = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/weather", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const status = (await res.json()) as WeatherStatus;
        if (!live) return;
        useWeather.setState({ status, error: false });
        if (status.trigger) pay(status.trigger, "live");
      } catch {
        if (live) useWeather.setState({ error: true });
      }
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [weatherKind, weatherTime, pay]);
}

let rebalanceInFlight = false;

/** Fetches the AI's explanation for next month's suggested split, once per cycle and again when plans change. */
export function useRebalance() {
  const rebalance = useStore((s) => s.rebalance);
  const needed = useStore((s) => s.onboarded && s.rebalance?.cycle !== s.cycle);

  useEffect(() => {
    if (!needed || rebalanceInFlight) return;
    rebalanceInFlight = true;
    const s = useStore.getState();
    const persona = personaOf(s);
    const nextCtx = nextContextOf(s);
    const { allocation, factors } = suggest(s.profile, nextCtx, s.plan);
    askAI(
      "rebalance",
      { name: persona.name, month: nextCtx.month, season: nextCtx.season, trigger: describeChange(contextOf(s), nextCtx), current: s.current, suggested: allocation, factors },
      s.forceSaved,
    )
      .then(({ data, source }) => {
        const latest = useStore.getState();
        if (latest.personaId === persona.id && latest.cycle === s.cycle) latest.setRebalance({ ...data, source, cycle: s.cycle });
      })
      .finally(() => (rebalanceInFlight = false));
  }, [needed]);

  return rebalance?.cycle === useStore.getState().cycle ? rebalance : null;
}

/** True once persisted demo state has loaded from browser storage (client only). */
export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.resolve(useStore.persist.rehydrate()).finally(() => setReady(true));
  }, []);
  return ready;
}

let preventInFlight = false;

const toTask = (personaId: string, n: number, a: SavedAction & { screenshot?: boolean }, extra: Partial<PreventionTask> = {}): PreventionTask => ({
  id: `gen-${personaId}-${n}-${a.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
  cover: a.cover,
  title: a.title,
  detail: a.detail,
  verify: "photo",
  criteria: a.criteria,
  screenshot: a.screenshot,
  points: GENERATED_POINTS,
  perk: PERK_BY_COVER[a.cover],
  generated: true,
  ...extra,
});

/** AI-written prevention for the user's plans and covers. Loads once per cycle; "More ideas" asks for further actions. */
export function useGeneratedPrevention() {
  const generated = useStore((s) => s.generated);
  const needed = useStore((s) => s.onboarded && s.generated?.cycle !== s.cycle);
  const [loadingMore, setLoadingMore] = useState(false);

  const request = async (exclude: string[]) => {
    const s = useStore.getState();
    const persona = personaOf(s);
    const ctx = contextOf(s);
    const covers = Object.keys(s.current) as CoverId[];
    const saved = [...ctx.plans.map((p) => PLAN_KINDS[p.kind].action), ...covers.map((c) => coverAction(c))].filter((a) => covers.includes(a.cover));
    const plans = ctx.plans.map((p) => `${p.title} (${formatRange(p.start, p.end)})`);
    const { data, source } = await askAI("prevent", { name: persona.name, plans, covers, exclude, saved }, s.forceSaved);
    const offset = s.generated?.cycle === s.cycle ? s.generated.actions.length : 0;
    return { actions: data.actions.slice(0, exclude.length ? 3 : 2).map((a, i) => toTask(persona.id, offset + i, a as SavedAction)), source, persona: persona.id, cycle: s.cycle };
  };

  useEffect(() => {
    if (!needed || preventInFlight) return;
    preventInFlight = true;
    request([])
      .then(({ actions, source, persona, cycle }) => {
        const latest = useStore.getState();
        if (latest.personaId === persona && latest.cycle === cycle) latest.setGenerated({ cycle, actions, source });
      })
      .finally(() => (preventInFlight = false));
  }, [needed]);

  const more = async () => {
    setLoadingMore(true);
    const s = useStore.getState();
    // Don't repeat earlier ideas or the worked examples shown below them.
    const exclude = [...(s.generated?.actions ?? []).map((a) => a.title), ...TASKS.map((t) => t.title)];
    const { actions, source } = await request(exclude);
    useStore.getState().addActions(actions, source);
    setLoadingMore(false);
    return actions.length;
  };

  return { generated: generated?.cycle === useStore.getState().cycle ? generated : null, more, loadingMore, toTask };
}

/** A sensible saved action for any cover, used when the AI is offline. */
const coverAction = (cover: CoverId): SavedAction => ({ cover, ...COVER_IDEAS[cover] });
