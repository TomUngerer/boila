/** The five moods' colours, worst first: the life bar breaks from the right, so what's left gets greyer. */
export const STEPS = ["#a3a7a9", "#b8a894", "#ccaa80", "#e1ab6b", "#f5ac56"];
/** In Marseillais, towards the blue of Marseille's flag instead. */
export const BLUE_STEPS = ["#a3a7a9", "#89a7b5", "#6ea7c1", "#54a6cc", "#39a6d8"];
const stripes = (steps: string[]) => `linear-gradient(90deg, ${steps.map((c, i) => `${c} ${i * 20}% ${(i + 1) * 20}%`).join(", ")})`;
export const STRIPES = stripes(STEPS);
export const BLUE_STRIPES = stripes(BLUE_STEPS);
