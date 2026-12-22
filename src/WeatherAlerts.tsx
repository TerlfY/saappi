import React, { useState } from "react";
import { WeatherAlert } from "./useWeatherAlerts";
import { useLanguage } from "./LanguageContext";

interface WeatherAlertsProps {
    alerts: WeatherAlert[];
}

const alertTranslations: Record<string, Record<string, { headline: string; description: string }>> = {
    en: {
        extreme_cold: { headline: "Extreme cold likely", description: "Forecast thresholds suggest dangerously cold temperatures." },
        strong_wind: { headline: "Strong wind likely", description: "Forecast thresholds suggest gusty wind conditions." },
        heavy_rain: { headline: "Heavy rain likely", description: "Forecast thresholds suggest heavy rainfall." },
        heavy_snow: { headline: "Heavy snow likely", description: "Forecast thresholds suggest heavy snowfall." },
        thunderstorm: { headline: "Thunderstorm likely", description: "Forecast thresholds suggest thunderstorm activity." },
        slippery_roads: { headline: "Slippery roads / Black ice risk", description: "Near-freezing temperatures with moisture or freezing rain may cause slippery road conditions." },
    },
    fi: {
        extreme_cold: { headline: "Kova pakkanen mahdollinen", description: "Ennustekynnykset viittaavat erittäin kylmiin lämpötiloihin." },
        strong_wind: { headline: "Voimakas tuuli mahdollinen", description: "Ennustekynnykset viittaavat puuskaisiin tuuliin." },
        heavy_rain: { headline: "Runsas sade mahdollinen", description: "Ennustekynnykset viittaavat rankkasateeseen." },
        heavy_snow: { headline: "Runsas lumi mahdollinen", description: "Ennustekynnykset viittaavat runsaisiin lumisateisiin." },
        thunderstorm: { headline: "Ukkosmyrsky mahdollinen", description: "Ennustekynnykset viittaavat ukkosaktiivisuuteen." },
        slippery_roads: { headline: "Liukas ajokeli / mustan jään riski", description: "Lämpötilan, kosteuden tai jäätävän sateen yhdistelmä voi aiheuttaa liukkautta teillä ja jalkakäytävillä." },
    },
};

const severityConfig: Record<string, { bg: string; border: string; text: string; icon: string }> = {
    Minor: { bg: "rgba(13, 202, 240, 0.15)", border: "rgba(13, 202, 240, 0.3)", text: "#0dcaf0", icon: "ℹ️" },
    Moderate: { bg: "rgba(255, 193, 7, 0.15)", border: "rgba(255, 193, 7, 0.3)", text: "#ffc107", icon: "⚠️" },
    Severe: { bg: "rgba(253, 126, 20, 0.18)", border: "rgba(253, 126, 20, 0.4)", text: "#fd7e14", icon: "🟠" },
    Extreme: { bg: "rgba(220, 53, 69, 0.2)", border: "rgba(220, 53, 69, 0.4)", text: "#dc3545", icon: "🔴" },
    Unknown: { bg: "rgba(108, 117, 125, 0.15)", border: "rgba(108, 117, 125, 0.3)", text: "#adb5bd", icon: "❓" },
};

// Alert times are already local to the location but carry no offset. Parsing and
// formatting them both as UTC keeps the clock time unchanged in any browser timezone.
const formatAlertTime = (localTime: string, locale: string) => {
    try {
        const date = new Date(`${localTime}Z`);
        return date.toLocaleString(locale, {
            timeZone: "UTC",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return localTime;
    }
};

const WeatherAlerts: React.FC<WeatherAlertsProps> = ({ alerts }) => {
    const { language, t } = useLanguage();
    const [dismissed, setDismissed] = useState<Set<string>>(new Set());

    if (!alerts || alerts.length === 0) return null;

    const visibleAlerts = alerts.filter(a => !dismissed.has(a.id));
    if (visibleAlerts.length === 0) return null;

    const handleDismiss = (id: string) => {
        setDismissed(prev => new Set(prev).add(id));
    };

    return (
        <div className="weather-alerts-container mb-3 flex flex-col gap-2">
            {visibleAlerts.map(alert => {
                const config = severityConfig[alert.severity] || severityConfig.Unknown;
                const trans = alertTranslations[language]?.[alert.event] || alertTranslations.en[alert.event];
                const headline = trans?.headline || alert.event;
                const description = trans?.description || "";
                const locale = language === "en" ? "en-US" : "fi-FI";

                return (
                    <div
                        key={alert.id}
                        className="flex items-start justify-between gap-2 p-3 text-left"
                        style={{
                            background: config.bg,
                            border: `1px solid ${config.border}`,
                            backdropFilter: "blur(10px)",
                            borderRadius: "12px",
                            fontSize: "0.9rem",
                            animation: "slideDown 0.3s ease-out",
                        }}
                    >
                        <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span aria-hidden="true">{config.icon}</span>
                                <strong>{headline}</strong>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 font-medium">
                                    {t("forecastBasedRisk")}
                                </span>
                            </div>
                            <div className="opacity-80 text-xs leading-relaxed">
                                {description} {t("forecastBasedRiskNote")} {formatAlertTime(alert.onset, locale)} → {formatAlertTime(alert.expires, locale)}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleDismiss(alert.id)}
                            className="p-1 text-sm opacity-60 hover:opacity-100 transition-opacity"
                            aria-label="Close"
                        >
                            ✕
                        </button>
                    </div>
                );
            })}
        </div>
    );
};

export default WeatherAlerts;
