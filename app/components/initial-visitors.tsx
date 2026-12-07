"use client";

import { createContext } from "react";

/** The visitor total the server already knows, so the header shows a number on its very first paint. */
export const InitialVisitors = createContext<number | null>(null);
/** The GitHub star count the server already knows, for the same reason. */
export const InitialStars = createContext<number | null>(null);

export function VisitorsProvider({ value, stars = null, children }: { value: number | null; stars?: number | null; children: React.ReactNode }) {
  return <InitialStars.Provider value={stars}><InitialVisitors.Provider value={value}>{children}</InitialVisitors.Provider></InitialStars.Provider>;
}
