"use client";

import { Camera } from "lucide-react";
import { useRef } from "react";
import { toDataUrl } from "@/lib/client";
import { Button } from "./ui";

/** Opens the rear camera on phones and a file picker on desktop, then returns a downscaled JPEG data URL. */
export function PhotoButton({ label, onImage, disabled, variant = "primary" }: { label: string; onImage: (dataUrl: string) => void; disabled?: boolean; variant?: "primary" | "secondary" }) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onImage(await toDataUrl(file));
        }}
      />
      <Button variant={variant} disabled={disabled} onClick={() => input.current?.click()} className="text-xs">
        <Camera className="size-4" /> {label}
      </Button>
    </>
  );
}
