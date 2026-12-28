import { currentLang, t } from "./i18n";
import { CONTACT, UPDATED, type Section } from "./legal";

/** The contact address in a text, as a link. */
function Text({ children }: { children: string }) {
  const [before, after] = children.split(CONTACT);
  return after === undefined ? <>{children}</> : <>{before}<a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>{after}</>;
}

/** The privacy policy or the terms: one block per section. Opens signed out too. */
export default function LegalPage({ text }: { text: { en: Section[]; fr: Section[] } }) {
  const lang = currentLang() === "fr" ? "fr" : "en";
  return (
    <div className="page prose">
      {text[lang].map((s) => (
        <section className="prose-block" key={s.title}>
          <h2>{s.title}</h2>
          {s.body.map((b, i) => (typeof b === "string" ? <p key={i}><Text>{b}</Text></p> : <ul key={i}>{b.map((x) => <li key={x}>{x}</li>)}</ul>))}
        </section>
      ))}
      <p className="center small muted">{t("Last updated: %{date}", { date: UPDATED[lang] })}</p>
    </div>
  );
}
