import { ArrowRight, Database, Gift, Layers, LineChart, Repeat } from "lucide-react";
import { REWARDS } from "@/lib/rewards";
import { Card, Pill } from "./ui";

/*
 * Strategy cards for the partner console. Everything here is a framework or an illustrative
 * example to validate in a pilot with bolttech and insurer data; none of it is real performance data.
 */

const LOOP = ["Protection", "Prevention", "Reward", "Engagement", "Retention", "Partner commerce", "Data", "Better personalisation"];

export function RewardEngine() {
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-bold">
        <Gift className="size-4 text-teal" /> Reward engine
      </h2>
      <p className="text-sm text-subtle">Rewards drive subscription, renewal and partner engagement, not only fewer claims.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {[
          { title: "Insurance", items: "Extra cover, same price; premium discount" },
          { title: "Partner & lifestyle", items: "Vouchers, data, ride credit, lounge passes, hotel upgrades, event merch" },
          { title: "No-loss & loyalty", items: "No-claim months, membership milestones, prevention streaks" },
        ].map((r) => (
          <div key={r.title} className="rounded-xl bg-mist p-3">
            <p className="text-sm font-medium">{r.title}</p>
            <p className="mt-1 text-xs text-muted">{r.items}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">
        <b className="text-navy">AI personalises the reward</b> as well as the protection: after each verified action it recommends the reward type that person
        is most likely to value, and the user chooses.
      </p>
      <p className="mt-4 text-xs font-medium tracking-wider text-subtle uppercase">Engagement loop</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        {LOOP.map((step, i) => (
          <span key={step} className="flex items-center gap-1.5">
            <span className="rounded-full bg-ice px-2.5 py-1 text-teal-dark">{step}</span>
            {i < LOOP.length - 1 ? <ArrowRight className="size-3 text-lilac" /> : <Repeat className="size-3.5 text-lilac" />}
          </span>
        ))}
      </div>
    </Card>
  );
}

export function PartnerCapacity() {
  const perks = REWARDS.filter((r) => r.capacity);
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-bold">
        <Layers className="size-4 text-teal" /> Partner capacity → protection
      </h2>
      <p className="text-sm text-subtle">Turn partners&apos; low-marginal-cost capacity into high-perceived-value protection and rewards.</p>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-xs text-subtle">
          <tr className="border-b border-line">
            <th className="py-1.5 font-medium">Spare capacity</th>
            <th className="py-1.5 font-medium">Becomes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {perks.map((r) => (
            <tr key={r.id}>
              <td className="py-1.5 text-muted">
                {r.capacity} <span className="text-xs text-subtle">({r.partner})</span>
              </td>
              <td className="py-1.5">{r.title}</td>
            </tr>
          ))}
          <tr>
            <td className="py-1.5 text-muted">Unsold flight seats</td>
            <td className="py-1.5">Rebooking on disrupted trips</td>
          </tr>
          <tr>
            <td className="py-1.5 text-muted">Repair-shop idle slots, refurbished stock</td>
            <td className="py-1.5">Same-day repair or loaner phone instead of cash</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted">
        Outcome-based fulfilment is always optional: the user chooses it over cash, and only where product terms allow. It also lowers the cost of any residual
        fraud, because fulfilment costs the partner less than its face value.
      </p>
      <p className="mt-2 text-xs text-muted">
        <b className="text-navy">bolttech&apos;s role</b> grows from distribution to orchestrating protection, rewards, recovery and the partner ecosystem.
      </p>
    </Card>
  );
}

export function ValueFrameworks() {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold">
          <LineChart className="size-4 text-teal" /> How we&apos;d prove the value
        </h2>
        <Pill tone="sun">Hypotheses</Pill>
      </div>
      <p className="mt-1 text-sm text-subtle">Frameworks to fill with bolttech and insurer data in a pilot. No proprietary figures are assumed.</p>
      <div className="mt-3 space-y-2 text-sm">
        <div className="rounded-xl bg-mist p-3">
          <p className="text-xs font-medium text-subtle">Insurer-side value</p>
          <p className="font-medium">Claims avoided + retention value + new-customer value − reward cost − verification cost − platform cost</p>
        </div>
        <div className="rounded-xl bg-mist p-3">
          <p className="text-xs font-medium text-subtle">Partner-side value</p>
          <p className="font-medium">Incremental engagement + conversion + retention + use of low-marginal-cost capacity</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        Validate with a control group: same channel and segment, with and without prevention rewards, over at least one typhoon season.
      </p>
    </Card>
  );
}

const METRICS: { group: string; items: string[] }[] = [
  { group: "Customer", items: ["Conversion among previous insurance non-buyers", "Subscription and renewal rate", "Retention after 3 months", "Perceived value and satisfaction"] },
  { group: "Insurer", items: ["Claim frequency vs control group", "Claim severity", "Event-to-payout time", "Cash payout cost vs alternative fulfilment cost"] },
  { group: "Prevention & rewards", items: ["Prevention completion per active cover", "Completion by reward type", "Reward redemption rate"] },
  { group: "Fraud & quality", items: ["Fraud frequency and severity", "Automated vs human-review rate", "Random-audit disagreement rate"] },
  { group: "Partner", items: ["Partner reward engagement", "Incremental partner revenue and conversion", "Partner retention and expansion"] },
];

export function PilotMetrics() {
  return (
    <Card>
      <h2 className="font-bold">Pilot success metrics</h2>
      <p className="text-sm text-subtle">What the pilot measures; targets are set with bolttech once a partner is signed.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {METRICS.map((m) => (
          <div key={m.group}>
            <p className="text-xs font-medium tracking-wider text-subtle uppercase">{m.group}</p>
            <ul className="mt-1.5 space-y-1 text-xs text-muted">
              {m.items.map((i) => (
                <li key={i}>• {i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

const LAYERS = [
  ["Protection preference", "What people care about, and when demand for protection changes"],
  ["Reward preference", "Which rewards drive subscription, renewal and prevention"],
  ["Event risk", "How future plans relate to demand and risk"],
  ["Prevention effectiveness", "Which verified action reduces which loss"],
  ["Partner response", "Which partner offer works for which segment and moment"],
];

export function DataLoop() {
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-bold">
        <Database className="size-4 text-teal" /> Long-term differentiation
      </h2>
      <p className="text-sm text-subtle">
        The moat is the longitudinal data loop, not the LLM, the UI or the weather API: a{" "}
        <b className="text-navy">Protection × Behaviour × Intent × Rewards × Commerce</b> intelligence layer.
      </p>
      <ul className="mt-3 space-y-1.5 text-sm">
        {LAYERS.map(([name, desc]) => (
          <li key={name}>
            <span className="font-medium">{name}:</span> <span className="text-muted">{desc}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Monetised only as consented, aggregated and privacy-preserving insights for partners. Personal data is never sold.</p>
    </Card>
  );
}
