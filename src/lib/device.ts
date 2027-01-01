import "server-only";
import { userAgentFromString } from "next/server";

/** "Chrome on Windows" or "Safari on iPhone", from what the browser says about itself. */
export function describeDevice(userAgent: string | null | undefined): string {
  const { browser, device, os } = userAgentFromString(userAgent ?? undefined);
  const system = { iOS: device.model ?? "iPhone", "Mac OS": "Mac" }[os.name ?? ""] ?? os.name;
  if (browser.name && system) return `${browser.name.replace(/^Mobile /, "")} on ${system}`;
  return browser.name ?? system ?? "an unknown device";
}
