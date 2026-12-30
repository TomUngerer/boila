/** Still on its way for the first time. With no signal it isn't: what the phone has is shown without it. */
export const coming = (...answers: { isPending: boolean; fetchStatus: string }[]) => answers.some((a) => a.isPending && a.fetchStatus === "fetching");
