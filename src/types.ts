export type Verb = 'SEES' | 'TOUCHES' | 'TALKS TO' | 'KEEPS' | 'RUNS';
export interface Finding { verb: Verb; pts: number; what: string; more: string; fix: string }
export interface App { name: string; by: string; score: number; findings: Finding[] }
/** umber: -1 no Claude Desktop, 0 no trace, 1 switched on, 2 started, 3 ran. */
export interface Scan { made: string; umber: number; checked: string[]; apps: App[] }

export const VERBS: Record<Verb, string> = { SEES: 'Sees', TOUCHES: 'Touches', 'TALKS TO': 'Talks to', KEEPS: 'Keeps', RUNS: 'Runs' };
/** From this score up, the eyes turn red. */
export const HOT = 50;
export const INK = '#0d1a12', SKIN = '#2fc35c', RED = '#e5362a', IRIS = '#138a41';

export const headline = (s: Scan, name = (n: string) => n): string =>
  !s.apps[0] ? 'No AI apps found here.' : s.apps[0].score ? `${name(s.apps[0].name)} can see the most.` : 'Your AI apps are asleep.';
