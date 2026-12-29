/** The welcome screens were just finished here. The server may still say otherwise for a moment, or for as long as there's no signal. */
let seen = false;
export const welcomed = () => seen;
export const setWelcomed = () => { seen = true; };
