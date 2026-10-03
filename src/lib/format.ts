export const hkd = (n: number) =>
  `HK$${n.toLocaleString("en-HK", { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 })}`;

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const hktTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Hong_Kong" });

export const hktClock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Hong_Kong" });

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");
