/** The five moods' colours, worst first: the life bar breaks from the right, so what's left gets greyer. */
export const STEPS = ["#a3a7a9", "#b8a894", "#ccaa80", "#e1ab6b", "#f5ac56"];
export const STRIPES = `linear-gradient(90deg, ${STEPS.map((c, i) => `${c} ${i * 20}% ${(i + 1) * 20}%`).join(", ")})`;
