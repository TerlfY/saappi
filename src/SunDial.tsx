import React from "react";
import { useUnits } from "./UnitContext";
import { useLanguage } from "./LanguageContext";

interface SunDialProps {
    sunrise: string | null | undefined;
    sunset: string | null | undefined;
    timezone: string;
    isDay: boolean | number;
    daylightDuration?: number | null;
    yesterdayDaylightDuration?: number | null;
}

const getMoonPhaseInfo = (date = new Date(), t: (k: string) => string) => {
    const knownNewMoon = new Date('2000-01-06T18:14:00Z').getTime();
    const synodicMonth = 29.53058867 * 24 * 60 * 60 * 1000;
    const phase = ((date.getTime() - knownNewMoon) % synodicMonth + synodicMonth) % synodicMonth;
    const phaseRatio = phase / synodicMonth; // 0 to 1
    const illumination = Math.round((1 - Math.cos(phaseRatio * 2 * Math.PI)) / 2 * 100);

    let name = "";
    let icon = "🌑";
    if (phaseRatio < 0.03 || phaseRatio > 0.97) {
        name = t("moonPhases.newMoon");
        icon = "🌑";
    } else if (phaseRatio < 0.22) {
        name = t("moonPhases.waxingCrescent");
        icon = "🌒";
    } else if (phaseRatio < 0.28) {
        name = t("moonPhases.firstQuarter");
        icon = "🌓";
    } else if (phaseRatio < 0.47) {
        name = t("moonPhases.waxingGibbous");
        icon = "🌔";
    } else if (phaseRatio < 0.53) {
        name = t("moonPhases.fullMoon");
        icon = "🌕";
    } else if (phaseRatio < 0.72) {
        name = t("moonPhases.waningGibbous");
        icon = "🌖";
    } else if (phaseRatio < 0.78) {
        name = t("moonPhases.lastQuarter");
        icon = "🌗";
    } else {
        name = t("moonPhases.waningCrescent");
        icon = "🌘";
    }

    return { phaseRatio, illumination, name, icon };
};

const SunDial: React.FC<SunDialProps> = ({
    sunrise,
    sunset,
    timezone,
    isDay,
    daylightDuration,
    yesterdayDaylightDuration
}) => {
    const { formatTime } = useUnits();
    const { t, language } = useLanguage();

    if (!sunrise || !sunset) return null;

    const getCurrentTimeInZone = () => {
        try {
            const formatter = new Intl.DateTimeFormat('sv-SE', {
                timeZone: timezone || undefined,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
            const parts = formatter.formatToParts(new Date());
            const year = parts.find(p => p.type === 'year')?.value;
            const month = parts.find(p => p.type === 'month')?.value;
            const day = parts.find(p => p.type === 'day')?.value;
            const hour = parts.find(p => p.type === 'hour')?.value;
            const minute = parts.find(p => p.type === 'minute')?.value;
            const second = parts.find(p => p.type === 'second')?.value;
            return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
        } catch {
            return new Date().toISOString().slice(0, 19);
        }
    };

    const nowStr = getCurrentTimeInZone();

    // Convert to timestamps
    const tSunrise = new Date(sunrise + "Z").getTime();
    const tSunset = new Date(sunset + "Z").getTime();
    const tNow = new Date(nowStr + "Z").getTime();

    let percentage = 0;
    const totalDaylightMs = Math.max(0, tSunset - tSunrise);

    if (tNow < tSunrise) {
        percentage = 0;
    } else if (tNow > tSunset) {
        percentage = 100;
    } else {
        const elapsed = tNow - tSunrise;
        percentage = totalDaylightMs > 0 ? (elapsed / totalDaylightMs) * 100 : 0;
    }

    percentage = Math.max(0, Math.min(100, percentage));

    const angle = 180 - (percentage / 100) * 180;
    const r = 40;
    const cx = 50;
    const cy = 50;
    const rad = (angle * Math.PI) / 180;
    const sunX = cx + r * Math.cos(rad);
    const sunY = cy - r * Math.sin(rad);

    // Daylight duration formatting
    const durationSeconds = daylightDuration ?? Math.floor(totalDaylightMs / 1000);
    const durationHours = Math.floor(durationSeconds / 3600);
    const durationMinutes = Math.floor((durationSeconds % 3600) / 60);

    const diffMinutes = yesterdayDaylightDuration
        ? Math.round((durationSeconds - yesterdayDaylightDuration) / 60)
        : null;

    // Moon phase
    const moon = getMoonPhaseInfo(new Date(), t);

    return (
        <div className="sun-dial-container" style={{ width: "100%", textAlign: "center", position: "relative" }}>
            <div style={{ position: "relative", height: "60px", overflow: "hidden" }}>
                <svg viewBox="0 0 100 60" width="100%" height="100%" preserveAspectRatio="xMidYMax">
                    <defs>
                        <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="rgba(255, 215, 0, 0.3)" />
                            <stop offset="100%" stopColor="rgba(255, 215, 0, 0)" />
                        </linearGradient>
                        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Track */}
                    <path
                        d="M 10 50 A 40 40 0 0 1 90 50"
                        fill="none"
                        stroke="rgba(0,0,0,0.25)"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        className="sun-dial-track"
                    />

                    {/* Sun Icon */}
                    {isDay ? (
                        <g transform={`translate(${sunX}, ${sunY})`}>
                            <circle r="5" fill="#FFD700" filter="url(#glow)" />
                            <circle r="2" fill="#FFF" />
                        </g>
                    ) : null}
                </svg>

                {/* Horizon Line */}
                <div className="sun-dial-horizon" style={{
                    position: "absolute",
                    bottom: "10px",
                    left: "10%",
                    right: "10%",
                    height: "1px",
                    background: "rgba(0,0,0,0.15)"
                }} />

                {/* Current Time Clock */}
                <div className="sun-dial-clock" style={{
                    position: "absolute",
                    top: "0",
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: "0.8rem",
                    fontWeight: "bold",
                    color: "rgba(0, 0, 0, 0.7)",
                    textShadow: "none",
                    background: "rgba(0,0,0,0.08)",
                    padding: "1px 6px",
                    borderRadius: "8px",
                    backdropFilter: "blur(1px)",
                    border: "1px solid rgba(0,0,0,0.08)"
                }}>
                    {formatTime(nowStr)}
                </div>
            </div>

            {/* Sunrise & Sunset Labels */}
            <div className="d-flex justify-content-between px-2 mb-2" style={{ marginTop: "-10px", fontSize: "0.85rem", fontWeight: "500" }}>
                <div className="text-start">
                    <div style={{ fontSize: "0.7rem", opacity: 0.7 }}>🌅 {language === "fi" ? "Auringonnousu" : "Sunrise"}</div>
                    <div>{formatTime(sunrise)}</div>
                </div>
                <div className="text-end">
                    <div style={{ fontSize: "0.7rem", opacity: 0.7 }}>🌇 {language === "fi" ? "Auringonlasku" : "Sunset"}</div>
                    <div>{formatTime(sunset)}</div>
                </div>
            </div>

            {/* Extra Info: Daylight Duration & Moon Phase */}
            <div className="d-flex justify-content-between align-items-center pt-2 px-1 border-top border-secondary border-opacity-25" style={{ fontSize: "0.8rem" }}>
                <div className="text-start">
                    <span style={{ opacity: 0.7 }}>☀️ {t("daylightDuration")}: </span>
                    <strong>{durationHours} {language === "fi" ? "t" : "h"} {durationMinutes} min</strong>
                    {diffMinutes !== null && diffMinutes !== 0 && (
                        <span className="ms-1" style={{ color: diffMinutes > 0 ? "#28a745" : "#e0a800", fontSize: "0.75rem" }}>
                            ({diffMinutes > 0 ? `+${diffMinutes}` : `${diffMinutes}`} min {diffMinutes > 0 ? t("daylightLonger") : t("daylightShorter")})
                        </span>
                    )}
                </div>
                <div className="text-end">
                    <span title={`${moon.name} (${moon.illumination}%)`} style={{ cursor: "default" }}>
                        <span style={{ fontSize: "0.95rem" }}>{moon.icon}</span> <strong>{moon.name}</strong> <span style={{ opacity: 0.75, fontSize: "0.75rem" }}>({moon.illumination}%)</span>
                    </span>
                </div>
            </div>
        </div>
    );
};

export default SunDial;
