"use client";
import { useRef } from "react";

// One button that opens the camera or the gallery, depending on the phone.
export function PhotoPicker({
  onPick,
  label = "Add a photo",
  disabled,
}: {
  onPick: (f: File) => void;
  label?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="label min-h-12 rounded-full border-2 border-cream px-6 text-base disabled:opacity-50"
      >
        {label}
      </button>
    </>
  );
}
