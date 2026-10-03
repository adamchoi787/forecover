"use client";

import { CalendarClock, ChevronDown, CloudLightning, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { askAI } from "@/lib/client";
import { addDays, cycleStart, daysBetween, formatRange, monthName, seasonOf } from "@/lib/calendar";
import { EVENT_LEAD_DAYS } from "@/lib/context";
import { COVERS, type CoverId } from "@/lib/covers";
import { cx } from "@/lib/format";
import { todayOf, useStore } from "@/lib/store";
import { newPlanId, PLAN_KINDS, type PlanKind, type UserPlan } from "@/lib/userPlans";
import { Button, Card, Pill, Typing } from "./ui";

const HORIZON_CYCLES = 3;

/** Known plans: the next 3 months first, later ones after, and finished or cancelled ones in history. */
export function ComingUp() {
  const s = useStore();
  const today = todayOf(s.cycle);
  const horizon = cycleStart(s.cycle + HORIZON_CYCLES);
  const live = s.plans.filter((p) => !p.cancelled && (p.end ?? p.start) >= today).sort((a, b) => a.start.localeCompare(b.start));
  const soon = live.filter((p) => p.start < horizon);
  const later = live.filter((p) => p.start >= horizon);
  const history = s.plans.filter((p) => p.cancelled || (p.end ?? p.start) < today);
  const seasonTurn = Array.from({ length: HORIZON_CYCLES }, (_, i) => s.cycle + i + 1).find((c) => seasonOf(c) !== seasonOf(s.cycle));

  const [editing, setEditing] = useState<UserPlan | "new" | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Card>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-subtle uppercase">
          <CalendarClock className="size-3.5" /> Coming up · next 3 months
        </h3>
        <button onClick={() => setEditing("new")} className="inline-flex items-center gap-1 text-xs font-medium text-teal-dark">
          <Plus className="size-3.5" /> Add a plan
        </button>
      </div>

      <ul className="space-y-3">
        {seasonTurn !== undefined && (
          <li className="flex gap-3">
            <span className="w-16 shrink-0 text-xs font-medium text-teal-dark">From {monthName(seasonTurn).slice(0, 3)}</span>
            <div className="min-w-0 flex-1 text-xs">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <CloudLightning className="size-3.5 text-teal-dark" /> {seasonOf(seasonTurn) === "typhoon" ? "Typhoon season" : "Dry season"}
              </p>
              <p className="text-muted">Forecover re-aims your plan for the season automatically.</p>
            </div>
          </li>
        )}
        {soon.map((p) => (
          <PlanRow key={p.id} plan={p} today={today} onEdit={() => setEditing(p)} />
        ))}
        {!soon.length && seasonTurn === undefined && <li className="text-sm text-muted">Nothing planned yet. Add a trip, a concert, a new phone or anything else.</li>}
      </ul>

      {later.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-2 text-xs font-medium text-subtle">Later</p>
          <ul className="space-y-3">
            {later.map((p) => (
              <PlanRow key={p.id} plan={p} today={today} onEdit={() => setEditing(p)} />
            ))}
          </ul>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-3 border-t border-line pt-2">
          <button onClick={() => setShowHistory((h) => !h)} className="flex items-center gap-1 text-xs text-subtle">
            <ChevronDown className={cx("size-3.5 transition", showHistory && "rotate-180")} /> History ({history.length})
          </button>
          {showHistory && (
            <ul className="mt-2 space-y-1 text-xs text-subtle">
              {history.map((p) => (
                <li key={p.id} className={cx(p.cancelled && "line-through")}>
                  {formatRange(p.start, p.end)} · {p.title} {p.cancelled ? "(cancelled)" : "(done)"}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {editing && <PlanSheet plan={editing === "new" ? null : editing} today={today} onClose={() => setEditing(null)} />}
    </Card>
  );
}

function PlanRow({ plan, today, onEdit }: { plan: UserPlan; today: string; onEdit: () => void }) {
  const cancel = useStore((s) => s.cancelPlan);
  const [confirming, setConfirming] = useState(false);
  const kind = PLAN_KINDS[plan.kind];
  const protect = plan.kind === "other" ? (plan.cover ? COVERS[plan.cover].protects : "We'll suggest cover once we understand it") : kind.protect;
  const tooClose = plan.kind === "event" && daysBetween(today, plan.start) < EVENT_LEAD_DAYS;

  return (
    <li className="flex gap-3">
      <span className="w-16 shrink-0 text-xs font-medium text-teal-dark">{formatRange(plan.start, plan.end)}</span>
      <div className="min-w-0 flex-1 text-xs">
        <div className="flex items-start gap-2">
          <p className="flex-1 text-sm font-medium">{plan.title}</p>
          <button onClick={onEdit} aria-label={`Edit ${plan.title}`} className="text-subtle hover:text-navy">
            <Pencil className="size-3.5" />
          </button>
          <button onClick={() => setConfirming(true)} aria-label={`Cancel ${plan.title}`} className="text-subtle hover:text-alert">
            <X className="size-3.5" />
          </button>
        </div>
        {plan.note && <Pill className="mb-1">{plan.note}</Pill>}
        <p className="text-muted">
          <span className="font-medium text-navy">Protect:</span> {protect}
        </p>
        <p className="text-muted">
          <span className="font-medium text-navy">Prevent:</span> {kind.prevent}
        </p>
        <p className="text-muted">
          <span className="font-medium text-navy">Reward:</span> e.g. {kindPerk(plan.kind)}
        </p>
        {tooClose && <p className="mt-1 text-alert">Too close for new event cover ({EVENT_LEAD_DAYS} days&apos; notice needed). Cover you already hold stays.</p>}
        {confirming && (
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-mist p-2">
            <span className="flex-1">Cancel this plan? Cover for it is dropped from next month.</span>
            <button onClick={() => cancel(plan.id)} className="rounded-full bg-alert px-2.5 py-1 text-white">
              Cancel plan
            </button>
            <button onClick={() => setConfirming(false)} className="text-subtle">
              Keep
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

const kindPerk = (kind: PlanKind) =>
  ({ trip: "hotel upgrade", event: "tour merch", newDevice: "free screen protector", moving: "home cleaning", other: "a partner perk" })[kind];

function PlanSheet({ plan, today, onClose }: { plan: UserPlan | null; today: string; onClose: () => void }) {
  const s = useStore();
  const [kind, setKind] = useState<PlanKind>(plan?.kind ?? "trip");
  const [title, setTitle] = useState(plan?.title ?? "");
  const [start, setStart] = useState(plan?.start ?? addDays(today, 30));
  const [end, setEnd] = useState(plan?.end ?? "");
  const [ticket, setTicket] = useState(String(plan?.ticketHKD ?? 1000));
  const [note, setNote] = useState(plan?.note && !/to confirm/i.test(plan.note) ? plan.note : "");
  const [saving, setSaving] = useState(false);

  const ticketHKD = Number(ticket);
  const error = !title.trim()
    ? "Give the plan a name."
    : start < today
      ? "Pick a date from today onwards."
      : kind === "trip" && end && end < start
        ? "The trip can't end before it starts."
        : kind === "event" && (!ticketHKD || ticketHKD < 0 || ticketHKD > 20000)
          ? "Enter a ticket price between HK$1 and HK$20,000."
          : null;
  const warning = kind === "event" && start >= today && daysBetween(today, start) < EVENT_LEAD_DAYS ? `Less than ${EVENT_LEAD_DAYS} days away, so new event cover isn't available. We'll still plan prevention for it.` : null;

  async function save() {
    if (error) return;
    setSaving(true);
    let cover: CoverId | undefined;
    if (kind === "other") {
      // The AI maps an unusual plan to the closest cover, or records it as unmet demand.
      const need = `${title} ${note}`.trim();
      const { data } = await askAI("match", { text: need }, s.forceSaved);
      cover = (data.cover as CoverId | null) ?? undefined;
      s.recordNeed({ text: need, cover: cover ?? null, summary: data.summary });
    }
    const next: UserPlan = {
      id: plan?.id ?? newPlanId(),
      kind,
      title: title.trim(),
      start,
      end: kind === "trip" && end ? end : undefined,
      ticketHKD: kind === "event" ? ticketHKD : undefined,
      note: note.trim() || undefined,
      cover,
    };
    if (plan) s.updatePlan(plan.id, next);
    else s.addPlan(next);
    setSaving(false);
    onClose();
  }

  const field = "w-full rounded-xl border border-line bg-mist px-3 py-2 text-sm focus:border-teal focus:outline-none";

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-navy/40" onClick={onClose}>
      <div className="animate-rise max-h-[90%] space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold">{plan ? "Edit plan" : "Add a plan"}</h3>
          <button onClick={onClose} aria-label="Close" className="text-subtle">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PLAN_KINDS) as PlanKind[]).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k);
                if (!title || Object.values(PLAN_KINDS).some((x) => x.label === title)) setTitle(k === "other" ? "" : PLAN_KINDS[k].label);
              }}
              className={cx("rounded-full border px-3 py-1.5 text-xs", kind === k ? "border-navy bg-navy text-white" : "border-line bg-white")}
            >
              {PLAN_KINDS[k].label}
            </button>
          ))}
        </div>
        <label className="block text-xs text-muted">
          {kind === "other" ? "What's the plan? (in your words)" : "Name"}
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "other" ? "e.g. Hiking trip to Lantau" : ""} className={cx(field, "mt-1")} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs text-muted">
            {kind === "trip" ? "From" : "Date"}
            <input type="date" value={start} min={today} onChange={(e) => setStart(e.target.value)} className={cx(field, "mt-1")} />
          </label>
          {kind === "trip" && (
            <label className="block text-xs text-muted">
              To
              <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={cx(field, "mt-1")} />
            </label>
          )}
          {kind === "event" && (
            <label className="block text-xs text-muted">
              Ticket price (HK$)
              <input inputMode="numeric" value={ticket} onChange={(e) => setTicket(e.target.value.replace(/[^\d]/g, ""))} className={cx(field, "mt-1")} />
            </label>
          )}
        </div>
        <label className="block text-xs text-muted">
          Notes (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} className={cx(field, "mt-1")} />
        </label>
        {error && <p className="text-xs text-alert">{error}</p>}
        {!error && warning && <p className="text-xs text-alert">{warning}</p>}
        <Button className="w-full" disabled={!!error || saving} onClick={save}>
          {saving ? <Typing /> : plan ? "Save changes" : "Add plan"}
        </Button>
      </div>
    </div>
  );
}
