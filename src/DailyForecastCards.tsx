import React from "react";
import { OverlayTrigger, Tooltip } from "react-bootstrap";
import { DailyForecast } from "./types";
import { getIcon } from "./WeatherIcons";
import { getWeatherDescription } from "./weatherDescriptions";
import { useUnits } from "./UnitContext";
import { useLanguage } from "./LanguageContext";
import "./DailyForecastCards.css";

interface DailyForecastCardsProps {
    dailyData: DailyForecast[];
    activeDate: string;
    onDateSelect: (date: string) => void;
    timezone: string;
    darkMode: boolean;
}

const DailyForecastCards: React.FC<DailyForecastCardsProps> = ({
    dailyData,
    activeDate,
    onDateSelect,
    timezone,
    darkMode
}) => {
    const { getTemperature, unitLabels, formatDate } = useUnits();
    const { t, language } = useLanguage();

    if (!dailyData || dailyData.length === 0) return null;

    // Calculate overall min and max for temperature range bar scale
    const allMins = dailyData
        .map(d => d.values.temperatureMin)
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const allMaxs = dailyData
        .map(d => d.values.temperatureMax)
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

    const globalMin = allMins.length > 0 ? Math.min(...allMins) : 0;
    const globalMax = allMaxs.length > 0 ? Math.max(...allMaxs) : 25;
    const globalRange = Math.max(globalMax - globalMin, 1);

    const dateLabels = (() => {
        try {
            const formatter = new Intl.DateTimeFormat("sv-SE", {
                timeZone: timezone || undefined,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            });
            const todayStr = formatter.format(new Date());
            const tomorrowDate = new Date();
            tomorrowDate.setDate(tomorrowDate.getDate() + 1);
            const tomorrowStr = formatter.format(tomorrowDate);

            return { todayStr, tomorrowStr };
        } catch {
            return { todayStr: "", tomorrowStr: "" };
        }
    })();

    const formatDayName = (dateStr: string) => {
        if (dateStr === dateLabels.todayStr) return t("today");
        if (dateStr === dateLabels.tomorrowStr) return t("tomorrow");

        const date = new Date(dateStr);
        return date.toLocaleDateString(language === "fi" ? "fi-FI" : "en-US", { weekday: "short" });
    };

    return (
        <div className={`daily-forecast-container ${darkMode ? "dark-mode" : ""}`}>
            <div className="daily-forecast-list">
                {dailyData.map((day) => {
                    const isSelected = activeDate === day.time;
                    const minT = day.values.temperatureMin;
                    const maxT = day.values.temperatureMax;
                    const code = day.values.weatherCode ?? day.values.weatherCodeMax ?? 0;
                    const precipProb = day.values.precipitationProbabilityMax;
                    const precipSum = day.values.precipitationSum;
                    const snowSum = day.values.snowfallSum;

                    // Calculate range bar percentage
                    const leftPercent = minT !== null
                        ? Math.max(0, Math.min(100, ((minT - globalMin) / globalRange) * 100))
                        : 0;
                    const rightPercent = maxT !== null
                        ? Math.max(0, Math.min(100, ((maxT - globalMin) / globalRange) * 100))
                        : 100;
                    const barWidth = Math.max(rightPercent - leftPercent, 8);

                    const tooltip = (props: any) => (
                        <Tooltip id={`daily-tip-${day.time}`} {...props}>
                            <div className="text-start">
                                <div><strong>{getWeatherDescription(code, language)}</strong></div>
                                {precipSum !== null && precipSum !== undefined && precipSum > 0 ? (
                                    <div>{t("precip")}: {precipSum.toFixed(1)} mm {precipProb ? `(${precipProb}%)` : ""}</div>
                                ) : precipProb ? (
                                    <div>{t("precip")}: {precipProb}%</div>
                                ) : null}
                            </div>
                        </Tooltip>
                    );

                    return (
                        <div
                            key={day.time}
                            className={`daily-forecast-row ${isSelected ? "active" : ""}`}
                            onClick={() => onDateSelect(day.time)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onDateSelect(day.time);
                                }
                            }}
                        >
                            {/* 1. Day and Date */}
                            <div className="daily-day-column">
                                <span className="daily-day-name">{formatDayName(day.time)}</span>
                                <span className="daily-date-label">{formatDate(day.time)}</span>
                            </div>

                            {/* 2. Weather Icon & Precipitation Amount */}
                            <div className="daily-icon-column">
                                <OverlayTrigger placement="top" overlay={tooltip}>
                                    <img
                                        src={getIcon(code, true)}
                                        alt="weather icon"
                                        className="daily-weather-icon"
                                    />
                                </OverlayTrigger>
                                {precipSum !== null && precipSum !== undefined && precipSum >= 0.1 ? (
                                    <span className="daily-precip-amount">{precipSum.toFixed(1)} mm</span>
                                ) : snowSum !== null && snowSum !== undefined && snowSum > 0 ? (
                                    <span className="daily-snow-prob">{snowSum} cm</span>
                                ) : precipProb !== null && precipProb !== undefined && precipProb >= 30 ? (
                                    <span className="daily-precip-prob">{precipProb}%</span>
                                ) : null}
                            </div>

                            {/* 3. Min Temperature */}
                            <span className="daily-min-temp">
                                {minT !== null ? `${getTemperature(minT)}${unitLabels.temperature}` : "—"}
                            </span>

                            {/* 4. Temperature Range Bar */}
                            <div className="daily-temp-bar-bg">
                                <div
                                    className="daily-temp-bar-fill"
                                    style={{
                                        left: `${leftPercent}%`,
                                        width: `${barWidth}%`,
                                    }}
                                />
                            </div>

                            {/* 5. Max Temperature */}
                            <span className="daily-max-temp">
                                {maxT !== null ? `${getTemperature(maxT)}${unitLabels.temperature}` : "—"}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default DailyForecastCards;
