"use client";

import { profile } from "@/lib/content";
import { say } from "./Toast";

export default function CopyEmail() {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      say("Email address copied.");
    } catch {
      say(`Copying is blocked here: ${profile.email}`);
    }
  };
  return (
    <button type="button" className="btn go" onClick={copy}>
      Copy email address
    </button>
  );
}
