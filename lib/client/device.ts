"use client";
const KEY = "hg_device";

/** A random token kept in this browser. It ties the phone to its roster row. */
export function deviceToken() {
  let t = localStorage.getItem(KEY);
  if (!t) {
    t = crypto.randomUUID();
    localStorage.setItem(KEY, t);
  }
  return t;
}
