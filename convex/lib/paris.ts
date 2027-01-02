/** The hour in Marseille, 0 to 23: the server's own clock is in UTC. */
export const parisHour = (t: number) =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(t)).find((p) => p.type === "hour")!.value);
