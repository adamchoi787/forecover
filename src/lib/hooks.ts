"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { askAI } from "./client";
import { simulatedWarnsum, toStatus, type WeatherKind, type WeatherStatus } from "./hko";
import { simulatedTrigger } from "./triggers";
import type { CoverId } from "./covers";
import { suggest } from "./optimiser";
import { GENERATED_POINTS, PERK_BY_COVER, type PreventionTask } from "./prevention";
import { nextContextOf, personaOf, useStore } from "./store";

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
  const weatherSim = simulated && (simulated.kind === "signal8" || simulated.kind === "blackRain") ? simulated : null;
  const weatherKind = weatherSim?.kind as WeatherKind | undefined;
  const weatherTime = weatherSim?.issueTime;

  // Simulated MTR or event trigger: the weather feed keeps running live alongside it.
  useEffect(() => {
    const kind = simulated?.kind;
    if (!simulated || (kind !== "mtr" && kind !== "eventCancelled")) return;
    const t = setTimeout(() => pay(simulatedTrigger(kind, simulated.issueTime), "simulated"), 1200);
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

/** Fetches the AI's explanation for next month's suggested split once per cycle. */
export function useRebalance() {
  const rebalance = useStore((s) => s.rebalance);
  const needed = useStore((s) => s.onboarded && s.cycle === 0 && !s.rebalance);

  useEffect(() => {
    if (!needed || rebalanceInFlight) return;
    rebalanceInFlight = true;
    const s = useStore.getState();
    const persona = personaOf(s);
    const { allocation, factors } = suggest(s.profile, nextContextOf(s)!, s.plan);
    askAI(
      "rebalance",
      { name: persona.name, month: persona.next.month, season: persona.next.season, trigger: persona.nextTrigger, current: s.current, suggested: allocation, factors },
      s.forceSaved,
    )
      .then(({ data, source }) => {
        if (useStore.getState().personaId === persona.id) useStore.getState().setRebalance({ ...data, source });
      })
      .finally(() => (rebalanceInFlight = false));
  }, [needed]);

  return rebalance;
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

/** Fetches AI-written prevention actions for the user's upcoming plans, once per persona session. */
export function useGeneratedPrevention() {
  const generated = useStore((s) => s.generated);
  const needed = useStore((s) => s.onboarded && !s.generated);

  useEffect(() => {
    if (!needed || preventInFlight) return;
    preventInFlight = true;
    const s = useStore.getState();
    const persona = personaOf(s);
    const covers = Object.keys(s.current) as CoverId[];
    askAI("prevent", { name: persona.name, upcoming: persona.upcoming, covers }, s.forceSaved)
      .then(({ data, source }) => {
        if (useStore.getState().personaId !== persona.id) return;
        const actions: PreventionTask[] = data.actions.map((a, i) => ({
          id: `gen-${persona.id}-${i}`,
          cover: a.cover as CoverId,
          title: a.title,
          detail: a.detail,
          verify: "photo",
          criteria: a.criteria,
          screenshot: a.screenshot,
          points: GENERATED_POINTS,
          perk: PERK_BY_COVER[a.cover as CoverId],
          generated: true,
        }));
        useStore.getState().setGenerated({ actions, source });
      })
      .finally(() => (preventInFlight = false));
  }, [needed]);

  return generated;
}
