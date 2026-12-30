import type { ReactNode } from "react";

/** A language's flag, drawn rather than an emoji: those wave, differ on every phone, and Marseille has none. */
const FLAGS: Record<string, ReactNode> = {
  en: <><path fill="#012169" d="M0 0h900v600H0" /><path stroke="#fff" strokeWidth="120" d="M0 0l900 600M900 0L0 600" /><path stroke="#c8102e" strokeWidth="50" d="M0 0l900 600M900 0L0 600" /><path stroke="#fff" strokeWidth="200" d="M450 0v600M0 300h900" /><path stroke="#c8102e" strokeWidth="120" d="M450 0v600M0 300h900" /></>,
  fr: <><path fill="#fff" d="M0 0h900v600H0" /><path fill="#0055a4" d="M0 0h300v600H0" /><path fill="#ef4135" d="M600 0h300v600H600" /></>,
  mrs: <><path fill="#fff" d="M0 0h900v600H0" /><path fill="#38a6d8" d="M0 225h900v150H0M375 0h150v600H375" /></>,
};

export default function Flag({ of }: { of: string }) {
  return <svg className="flag" viewBox="0 0 900 600" aria-hidden="true">{FLAGS[of]}</svg>;
}
