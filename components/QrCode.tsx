"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";

/** The join link as a QR code. Large, high contrast, easy to scan from a distance. */
export function QrCode({ url, className = "" }: { url: string; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(url, {
      type: "svg",
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#28264b", light: "#feecd9" },
    }).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [url]);
  return (
    <div
      role="img"
      aria-label={`QR code for ${url}`}
      className={`aspect-square overflow-hidden rounded-[20px] bg-cream [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/** Where players should go. Set NEXT_PUBLIC_SITE_URL to pin it, otherwise this site's address. */
export function joinUrl() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base.replace(/\/$/, "")}/join`;
}

const noop = () => () => {};
/** The join link, or "" while rendering on the server. */
export function useJoinUrl() {
  return useSyncExternalStore(noop, joinUrl, () => "");
}
