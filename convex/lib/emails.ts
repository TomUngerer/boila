/**
 * The sign-in library writes its emails itself, in plain English text, and can't be told otherwise yet. They all pass
 * through devEmail.ts, which dresses them here: Boilà's look and words, in French and English (we can't tell
 * whose email it is, so not their language). One we don't recognise goes out as it came.
 */
type Words = { subject: string; title: string; body: string; button: string; after: string };
type Kind = { link: (text: string, site: string) => string | null; fr: Words; en: Words };

const HELP = "hello@boila.app";
const linkIn = (text: string) => text.match(/https?:\/\/\S+/)?.[0] ?? null;

/** By the library's own subject. */
const KINDS: Record<string, Kind> = {
  "Validate your email address": {
    link: linkIn,
    fr: { subject: "Bienvenue sur Boilà ! Confirme ton e-mail", title: "Bienvenue sur Boilà !", body: "Plus qu'une étape : confirme ton adresse e-mail et c'est parti.", button: "Confirmer mon e-mail", after: "Ce lien est valable 1 heure dans le navigateur où tu t'es inscrit. Tu n'es pas à l'origine de cette demande ? Ignore cet e-mail." },
    en: { subject: "Welcome to Boilà! Confirm your email", title: "Welcome to Boilà!", body: "One last step: confirm your email address and you're in.", button: "Confirm my email", after: "This link works for 1 hour in the browser where you signed up. Didn't ask for this? Ignore this email." },
  },
  "Reset your password": {
    link: linkIn,
    fr: { subject: "Choisis un nouveau mot de passe", title: "Mot de passe oublié ?", body: "Ça arrive à tout le monde. Choisis un nouveau mot de passe ici.", button: "Nouveau mot de passe", after: "Ce lien est valable 10 minutes dans le navigateur où tu l'as demandé. Tu n'es pas à l'origine de cette demande ? Ignore cet e-mail : ton mot de passe ne changera pas." },
    en: { subject: "Choose a new password", title: "Forgot your password?", body: "It happens to the best of us. Choose a new password here.", button: "New password", after: "This link works for 10 minutes in the browser where you requested it. Didn't ask for this? Ignore this email; your password won't change." },
  },
  "Your sign-in link": {
    link: linkIn,
    fr: { subject: "Ton lien de connexion", title: "Te revoilà !", body: "Appuie sur le bouton pour te connecter, sans mot de passe.", button: "Me connecter", after: "Ce lien ne fonctionne qu'une fois et expire au bout de 10 minutes, dans le navigateur où tu l'as demandé. Tu n'es pas à l'origine de cette demande ? Ignore cet e-mail." },
    en: { subject: "Your sign-in link", title: "Good to see you!", body: "Tap the button to sign in. No password needed.", button: "Sign me in", after: "This link works once and expires after 10 minutes, in the browser where you requested it. Didn't ask for this? Ignore this email." },
  },
  "Your password was changed": {
    link: (_text, site) => `${site}/forgot-password`,
    fr: { subject: "Ton mot de passe a changé", title: "Ton mot de passe a changé", body: "Si c'était toi, tout va bien : tu n'as rien à faire. Sinon, change ton mot de passe tout de suite.", button: "Ce n'était pas moi", after: `Besoin d'aide ? Écris à ${HELP}.` },
    en: { subject: "Your password was changed", title: "Your password was changed", body: "If that was you, you're all set. If not, choose a new password straight away.", button: "It wasn't me", after: `Need a hand? Write to ${HELP}.` },
  },
};

/** French puts a space before ? ! and :, which mustn't end up starting a line. */
const esc = (s: string) => s.replace(/ (?=[?!:])/g, "\u00a0").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const FONT = "'Squada One','Arial Narrow',Arial,Helvetica,sans-serif";
const SMALL = "font:400 13px/1.5 Arial,Helvetica,sans-serif;color:#6b7073;";

const block = (w: Words, link: string, lang: string) => `
<tr><td lang="${lang}" align="center" style="padding:32px 28px 28px;text-align:center;">
  <h1 style="margin:0 0 12px;font:700 26px/1.2 ${FONT};color:#222222;">${esc(w.title)}</h1>
  <p style="margin:0 0 24px;font:400 16px/1.5 Arial,Helvetica,sans-serif;color:#222222;">${esc(w.body)}</p>
  <a href="${esc(link)}" style="display:inline-block;padding:15px 30px;border-radius:5px;border-bottom:5px solid #b8752a;background:#f5ac56;font:700 18px/1.2 ${FONT};color:#222222;text-decoration:none;">${esc(w.button)}</a>
  <p style="margin:24px 0 0;${SMALL}">${esc(w.after)}</p>
</td></tr>`;

export type Email = { subject?: string; text?: string; html?: string };

export function dress(email: Email, site: string): Email {
  const kind = KINDS[email.subject ?? ""];
  const link = kind?.link(email.text ?? "", site);
  if (!kind || !link) return email;
  const words = [kind.fr, kind.en];
  const subject = `${kind.fr.subject} · ${kind.en.subject}`;
  const help = "Le bouton ne marche pas ? Copie ce lien / If the button doesn't work, copy this link:";
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(subject)}</title>
<style>@font-face{font-family:'Squada One';src:url(https://boila.app/fonts/SquadaOne-Regular.ttf) format('truetype');}</style></head>
<body style="margin:0;padding:0;background:#ecf0f1;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(words[0].body)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ecf0f1;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:5px;border-bottom:5px solid #cdd4d6;">
<tr><td style="border-radius:5px 5px 0 0;background:#f5ac56;"><img src="https://boila.app/assets/images/email-header.png" alt="Boilà" width="480" style="display:block;width:100%;height:auto;border:0;border-radius:5px 5px 0 0;font:400 32px/3 ${FONT};color:#222222;text-align:center;"></td></tr>${words.map((w, i) => block(w, link, i ? "en" : "fr")).join(`
<tr><td style="padding:0 28px;"><div style="border-top:1px solid #dfe4e6;font-size:0;line-height:0;">&nbsp;</div></td></tr>`)}
</table>
<p style="max-width:440px;margin:18px auto 0;${SMALL}font-size:12px;text-align:center;">${esc(help)}<br><a href="${esc(link)}" style="color:#6b7073;word-break:break-all;">${esc(link)}</a></p>
<p style="margin:14px 0 0;${SMALL}font-size:12px;text-align:center;">Boilà · Marseille · <a href="mailto:${HELP}" style="color:#6b7073;">${HELP}</a></p>
</td></tr></table></body></html>`;
  const text = `${words.map((w) => `${w.title}\n\n${w.body}\n\n${w.button}: ${link}\n\n${w.after}`).join("\n\n- - -\n\n")}\n\nBoilà · Marseille · ${HELP}`;
  return { subject, text, html };
}
