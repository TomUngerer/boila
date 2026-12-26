import { useWeather } from "@/api/weather";
import { t } from "./i18n";

/** OpenWeatherMap icon codes (what the weather hook returns) → Font Awesome. */
function iconFor(code: string) {
  const night = code.endsWith("n");
  switch (code.slice(0, 2)) {
    case "01": return night ? "moon" : "sun";
    case "02": return night ? "cloud-moon" : "cloud-sun";
    case "03": case "04": return "cloud";
    case "09": return "cloud-showers-heavy";
    case "10": return night ? "cloud-moon-rain" : "cloud-sun-rain";
    case "11": return "cloud-bolt";
    case "13": return "snowflake";
    case "50": return "smog";
    default: return "temperature-half";
  }
}

/** Marseille's weather now, for the Today header. */
export default function Weather() {
  const { data } = useWeather();
  if (!data) return null;
  const w = data.weather?.[0];
  const temp = Math.round(data.main.temp);
  return (
    <span className="weather" title={w?.description} aria-label={`${t("%{n} degrees", { n: temp })}${w?.description ? `, ${w.description}` : ""}`} role="img">
      <i className={`fa-solid fa-${iconFor(w?.icon ?? "")}`} aria-hidden="true" />
      <b aria-hidden="true">{temp}°</b>
    </span>
  );
}
