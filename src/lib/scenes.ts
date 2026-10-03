import type { PersonaId } from "./personas";
import { useStore, type Screen } from "./store";

/** Demo-mode scene shortcuts: each puts the app in a known state, one tap or key away. */

const store = () => useStore.getState();

function ensure(persona?: PersonaId) {
  if (persona && store().personaId !== persona) store().selectPersona(persona);
  if (!store().onboarded) store().presetOnboard();
}

function show(screen: Screen, frame: "standalone" | "embed" = "standalone") {
  store().setFrame(frame);
  store().setScreen(screen);
}

/** Scenes before the cycle change need this month's state back. */
function ensureFirstCycle() {
  if (store().cycle !== 0) {
    store().reset();
    store().presetOnboard();
  }
}

export interface Scene {
  key: string;
  label: string;
  run: () => void;
}

export const SCENES: Scene[] = [
  {
    key: "1",
    label: "Questionnaire",
    run: () => {
      store().reset();
      show("onboarding");
    },
  },
  { key: "2", label: "Bundle", run: () => (ensure(), show("home")) },
  { key: "3", label: "Rebalance", run: () => (ensure(), ensureFirstCycle(), show("plan")) },
  { key: "4", label: "Prevention", run: () => (ensure(), show("prevent")) },
  {
    key: "5",
    label: "Signal 8",
    run: () => {
      ensure();
      store().simulate(null);
      if (store().cycle === 0) store().advanceCycle();
      show("home");
    },
  },
  { key: "6", label: "Device claim", run: () => (ensure(), show("claims")) },
  { key: "7", label: "Partner app", run: () => (ensure(), show("home", "embed")) },
  { key: "8", label: "Traveller", run: () => (ensure("mary"), show("home")) },
];

export const SHORTCUTS: Record<string, () => void> = {
  ...Object.fromEntries(SCENES.map((s) => [s.key, s.run])),
  s: () => store().simulate("signal8"),
  b: () => store().simulate("blackRain"),
  m: () => store().simulate("mtr"),
  e: () => store().simulate("eventCancelled"),
  t: () => store().simulate("signal1"),
  c: () => store().simulate(null),
  r: () => store().reset(),
  h: () => store().togglePanel(),
};
