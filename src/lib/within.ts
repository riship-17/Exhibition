type M = { ex: string; at: number };
// One exhibition's visitors, with only the meetings that happened there.
export const within = <T extends { at: number; meetings: M[] }>(rows: T[], ex: string): T[] =>
  rows.map((v) => { const meetings = v.meetings.filter((m) => m.ex === ex); return { ...v, meetings, at: meetings[0]?.at ?? 0 }; }).filter((v) => v.meetings.length).sort((a, b) => b.at - a.at);
