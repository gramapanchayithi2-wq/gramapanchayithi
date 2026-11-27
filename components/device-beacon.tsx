"use client";

import { useEffect } from "react";

/**
 * Reports the visitor's device profile once per page load, so the board can be
 * designed for the devices people actually use.
 *
 * What it sends: the layout width and pixel ratio, which the server cannot
 * know, plus the device hints the browser already includes with any request.
 * What it does NOT send: any identifier, any stored value, and anything the
 * person typed. There is no cookie, no localStorage, and no link to an opinion.
 *
 * It uses sendBeacon, which the browser dispatches without blocking, and it
 * swallows every error: losing a data point is fine, breaking the page is not.
 */
export default function DeviceBeacon() {
  useEffect(() => {
    // One observation per page load, but not on every client-side navigation
    // within the site — otherwise one curious visitor would dominate the
    // totals. sessionStorage is used only as a within-tab flag and holds no
    // identifier.
    try {
      if (sessionStorage.getItem("kp_device_sent") === "1") return;
      sessionStorage.setItem("kp_device_sent", "1");
    } catch {
      // Private mode can throw on storage access. Recording a duplicate is
      // preferable to skipping the observation entirely.
    }

    const payload = JSON.stringify({
      w: window.innerWidth,
      d: window.devicePixelRatio,
    });

    try {
      if (typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/device", new Blob([payload], { type: "application/json" }));
        return;
      }
    } catch {
      // Fall through to fetch.
    }

    // Older browsers without sendBeacon. keepalive lets it survive navigation.
    void fetch("/api/device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, []);

  return null;
}
