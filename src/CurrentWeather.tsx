import React from "react";
import { Container, Alert, OverlayTrigger, Tooltip, Button, ProgressBar } from "react-bootstrap";
import "./CurrentWeather.css";
import { getWeatherDescription } from "./weatherDescriptions";
import SkeletonWeather from "./SkeletonWeather";
import { getIcon } from "./WeatherIcons";
import useAirQuality from "./useAirQuality";
import SunDial from "./SunDial";
import { useUnits } from "./UnitContext";
import { useLanguage } from "./LanguageContext";
import { WeatherData, DailyForecast, Location } from "./types";

interface CurrentWeatherProps {
    weatherData: { values: WeatherData["values"] } | null;
    dailyValues: DailyForecast["values"] | null;
    loading: boolean;
    error: { message?: string } | null;
    cityName: string;
    timezone: string;
    darkMode: boolean;
    onLocationReset: () => void;
    isFavorite: boolean;
    onToggleFavorite: () => void;
    location: Location | null;
}

const CurrentWeather: React.FC<CurrentWeatherProps> = ({
    weatherData,
    dailyValues,
    loading,
    error,
    cityName,
    timezone,
    darkMode,
    onLocationReset,
    isFavorite,
    onToggleFavorite,
    location
}) => {
    const { data: aqiData } = useAirQuality(location);
    const { getTemperature, getSpeed, getPrecip, unitLabels } = useUnits();
    const { t, language } = useLanguage();
    const formatWithSuffix = (value: string | number | null | undefined, suffix: string) => {
        if (value === null || value === undefined) return "—";
        return `${value} ${suffix}`;
    };

    // --- Rendering Logic ---

    // 1. Handle Loading State
    if (loading) {
        return (
            <Container
                className="d-flex justify-content-center align-items-center"
                style={{ height: "100%" }}
            >
                <SkeletonWeather type="current" />
            </Container>
        );
    }

    // 2. Handle Error State
    if (error) {
        return (
            <Container
                className="d-flex justify-content-center align-items-center"
                style={{ height: "100%" }}
            >
                <Alert variant="danger">
                    {error.message || t("error")}
                </Alert>
            </Container>
        );
    }

    // 3. Handle No Data/Initial State
    if (!weatherData?.values) {
        return (
            <Container
                className="d-flex justify-content-center align-items-center"
                style={{ height: "100%" }}
            >
                <p>{t("weatherDataUnavailable")}</p>
            </Container>
        );
    }

    // Use isDay from API data
    const isDay = weatherData.values.isDay ?? 1;
    const currentTemp = getTemperature(weatherData.values.temperature);
    const feelsLikeTemp = getTemperature(weatherData.values.temperatureApparent);
    const windSpeed = getSpeed(weatherData.values.windSpeed);
    const windGusts = getSpeed(weatherData.values.windGusts);
    const precipitation = getPrecip(weatherData.values.precipitation);

    const renderTooltip = (props: any) => (
        <Tooltip id="button-tooltip" {...props}>
            {getWeatherDescription(weatherData.values.weatherCode, language)}
        </Tooltip>
    );

    return (
        <Container className="position-relative">
            <div className="weather-controls">
                <Button
                    variant="link"
                    onClick={onLocationReset}
                    className="control-btn"
                    title={t("useCurrentLocation")}
                >
                    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: "80%", height: "80%" }}>
                        <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" />
                    </svg>
                </Button>
            </div>

            <div>
                <div className="d-flex justify-content-center align-items-center gap-2" style={{ paddingTop: "60px" }}>
                    <h2 className="text-truncate m-0" style={{ maxWidth: "80%" }} title={cityName}>
                        {cityName}
                    </h2>
                    <button
                        onClick={onToggleFavorite}
                        className={`favorite-star text-decoration-none ${isFavorite ? 'is-active' : ''}`}
                        title={isFavorite ? t("removeFromFavorites") : t("addToFavorites")}
                        aria-label={isFavorite ? t("removeFromFavorites") : t("addToFavorites")}
                    >
                        {isFavorite ? "★" : "☆"}
                    </button>
                </div>
                <OverlayTrigger
                    placement="bottom"
                    delay={{ show: 250, hide: 400 }}
                    overlay={renderTooltip}
                >
                    {weatherData.values.weatherCode !== null && weatherData.values.weatherCode !== undefined ? (
                        <img
                            className="mb-3 current-weather-icon"
                            style={{ height: "120px", width: "auto", objectFit: "contain" }}
                            src={getIcon(
                                weatherData.values.weatherCode,
                                isDay,
                                weatherData.values.cloudCover
                            )}
                            alt="Weather Icon"
                        />
                    ) : (
                        <div
                            className="mb-3 d-flex align-items-center justify-content-center current-weather-icon"
                            style={{ height: "120px", width: "120px", fontSize: "3rem" }}
                            aria-label={t("weatherDataUnavailable")}
                        >
                            —
                        </div>
                    )}
                </OverlayTrigger>
                <p className="fs-1 fw-bold">
                    {currentTemp === null ? "—" : `${currentTemp}${unitLabels.temperature}`}
                </p>

                {/* Slippery road / black ice indicator */}
                {(() => {
                    const temp = weatherData.values.temperature;
                    const code = weatherData.values.weatherCode;
                    const humidity = weatherData.values.humidity ?? 0;
                    const precip = weatherData.values.precipitation ?? 0;
                    const snowfall = weatherData.values.snowfall ?? 0;
                    const isFreezingPrecip = code !== null && [56, 57, 66, 67].includes(code);
                    const isNearFreezingMoist = temp !== null && temp >= -3 && temp <= 1.5 && (humidity >= 85 || precip > 0 || snowfall > 0);

                    if (isFreezingPrecip || isNearFreezingMoist) {
                        return (
                            <div
                                className="py-2 px-3 mb-3 d-flex align-items-center gap-2"
                                style={{
                                    borderRadius: "12px",
                                    fontSize: "0.85rem",
                                    textAlign: "left",
                                    background: "rgba(255, 193, 7, 0.15)",
                                    border: "1px solid rgba(255, 193, 7, 0.3)",
                                    backdropFilter: "blur(5px)"
                                }}
                            >
                                <span style={{ fontSize: "1.1rem" }}>⚠️</span>
                                <div>
                                    <strong>{t("slipperyWarning")}</strong>
                                    <div style={{ fontSize: "0.75rem", opacity: 0.85 }}>{t("slipperyDesc")}</div>
                                </div>
                            </div>
                        );
                    }
                    return null;
                })()}

                {/* Weather Details Grid */}
                <div className="weather-details-grid mt-3">
                    <div className="detail-item">
                        <span className="detail-label">{t("feelsLike")}</span>
                        <span className="detail-value">
                            {feelsLikeTemp === null ? "—" : `${feelsLikeTemp}${unitLabels.temperature}`}
                        </span>
                    </div>
                    <div className="detail-item">
                        <span className="detail-label">{t("wind")}</span>
                        <OverlayTrigger
                            placement="top"
                            overlay={
                                <Tooltip id="wind-tooltip">
                                    {t("gusts")}: {formatWithSuffix(windGusts, unitLabels.speed)}
                                </Tooltip>
                            }
                        >
                            <span className="detail-value" style={{ cursor: "help", textDecoration: "underline dotted" }}>
                                {formatWithSuffix(windSpeed, unitLabels.speed)}
                            </span>
                        </OverlayTrigger>
                    </div>
                    <div className="detail-item">
                        <span className="detail-label">{t("humidity")}</span>
                        <span className="detail-value">
                            {weatherData.values.humidity === null || weatherData.values.humidity === undefined
                                ? "—"
                                : `${Math.round(weatherData.values.humidity)}%`}
                        </span>
                    </div>
                    <div className="detail-item">
                        <span className="detail-label">{t("dewPoint")}</span>
                        <span className="detail-value">
                            {weatherData.values.dewPoint !== null && weatherData.values.dewPoint !== undefined
                                ? `${getTemperature(weatherData.values.dewPoint)}${unitLabels.temperature}`
                                : "—"}
                        </span>
                    </div>
                    <div className="detail-item">
                        <span className="detail-label">{t("pressure")}</span>
                        <span className="detail-value">
                            {weatherData.values.surfacePressure !== null && weatherData.values.surfacePressure !== undefined
                                ? `${Math.round(weatherData.values.surfacePressure)} hPa`
                                : "—"}
                        </span>
                    </div>
                    <div className="detail-item">
                        <span className="detail-label">{t("uvIndex")}</span>
                        <span className="detail-value">{weatherData.values.uvIndex ?? "—"}</span>
                    </div>

                    {weatherData.values.precipitation !== null &&
                        weatherData.values.precipitation !== undefined &&
                        weatherData.values.precipitation > 0 &&
                        (weatherData.values.snowfall ?? 0) === 0 && (
                        <div className="detail-item" style={{ gridColumn: "span 2" }}>
                            <span className="detail-label">{t("precip")}</span>
                            <span className="detail-value">
                                {formatWithSuffix(precipitation, unitLabels.precip)}
                            </span>
                        </div>
                    )}

                    <div className="detail-item" style={{ gridColumn: "span 2", padding: "10px 0" }}>
                        <SunDial
                            sunrise={dailyValues?.sunriseTime}
                            sunset={dailyValues?.sunsetTime}
                            timezone={timezone}
                            isDay={isDay}
                            daylightDuration={dailyValues?.daylightDuration}
                        />
                    </div>

                    {/* Air Quality Meter */}
                    {aqiData?.current && (
                        <div className="detail-item" style={{ gridColumn: "span 2" }}>
                            {(() => {
                                const aqi = aqiData.current.european_aqi;
                                let status = t("aqi.good");
                                let color = "success";
                                if (aqi > 20) { status = t("aqi.fair"); color = "info"; }
                                if (aqi > 40) { status = t("aqi.moderate"); color = "warning"; }
                                if (aqi > 60) { status = t("aqi.poor"); color = "danger"; }
                                if (aqi > 80) { status = t("aqi.veryPoor"); color = "danger"; }
                                if (aqi > 100) { status = t("aqi.extremelyPoor"); color = "dark"; }

                                const percentage = Math.max(0, 100 - aqi);

                                return (
                                    <>
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <span className="detail-label">{t("airQuality")}</span>
                                            <span className={`detail-value text-${color}`} style={{ fontSize: "0.9rem" }}>{status} ({aqi})</span>
                                        </div>
                                        <ProgressBar
                                            now={percentage}
                                            variant={color}
                                            style={{ height: "8px", borderRadius: "4px", backgroundColor: "rgba(255,255,255,0.2)" }}
                                        />
                                    </>
                                );
                            })()}
                        </div>
                    )}

                    {/* Pollen Forecast Widget */}
                    {aqiData?.current && (() => {
                        const pollenTypes = [
                            { key: "birch", name: t("pollen.birch"), value: aqiData.current.birch_pollen ?? 0, low: 10, mod: 50, high: 200 },
                            { key: "grass", name: t("pollen.grass"), value: aqiData.current.grass_pollen ?? 0, low: 5, mod: 20, high: 50 },
                            { key: "alder", name: t("pollen.alder"), value: aqiData.current.alder_pollen ?? 0, low: 10, mod: 50, high: 200 },
                            { key: "mugwort", name: t("pollen.mugwort"), value: aqiData.current.mugwort_pollen ?? 0, low: 5, mod: 20, high: 50 },
                            { key: "ragweed", name: t("pollen.ragweed"), value: aqiData.current.ragweed_pollen ?? 0, low: 5, mod: 20, high: 50 },
                        ];

                        const activePollen = pollenTypes.filter(p => p.value > 0);

                        return (
                            <div className="detail-item" style={{ gridColumn: "span 2" }}>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <span className="detail-label">{t("pollen.title")}</span>
                                    {activePollen.length === 0 ? (
                                        <span className="detail-value text-success" style={{ fontSize: "0.9rem" }}>
                                            {t("pollen.none")}
                                        </span>
                                    ) : null}
                                </div>
                                {activePollen.length > 0 ? (
                                    <div className="d-flex flex-wrap gap-2 mt-1">
                                        {activePollen.map(p => {
                                            let badgeColor = "success";
                                            let levelText = t("pollen.low");
                                            if (p.value >= p.high) { badgeColor = "danger"; levelText = t("pollen.high"); }
                                            else if (p.value >= p.mod) { badgeColor = "warning"; levelText = t("pollen.moderate"); }
                                            else if (p.value >= p.low) { badgeColor = "info"; levelText = t("pollen.low"); }

                                            const badgeStyles: Record<string, React.CSSProperties> = {
                                                danger: {
                                                    background: darkMode ? "rgba(220, 53, 69, 0.25)" : "rgba(220, 53, 69, 0.15)",
                                                    border: darkMode ? "1px solid rgba(220, 53, 69, 0.5)" : "1px solid rgba(220, 53, 69, 0.3)",
                                                    color: darkMode ? "#ea868f" : "#842029"
                                                },
                                                warning: {
                                                    background: darkMode ? "rgba(255, 193, 7, 0.25)" : "rgba(255, 193, 7, 0.15)",
                                                    border: darkMode ? "1px solid rgba(255, 193, 7, 0.5)" : "1px solid rgba(255, 193, 7, 0.3)",
                                                    color: darkMode ? "#ffda6a" : "#664d03"
                                                },
                                                info: {
                                                    background: darkMode ? "rgba(13, 202, 240, 0.25)" : "rgba(13, 202, 240, 0.15)",
                                                    border: darkMode ? "1px solid rgba(13, 202, 240, 0.5)" : "1px solid rgba(13, 202, 240, 0.3)",
                                                    color: darkMode ? "#6edff6" : "#055160"
                                                },
                                                success: {
                                                    background: darkMode ? "rgba(25, 135, 84, 0.25)" : "rgba(25, 135, 84, 0.15)",
                                                    border: darkMode ? "1px solid rgba(25, 135, 84, 0.5)" : "1px solid rgba(25, 135, 84, 0.3)",
                                                    color: darkMode ? "#75b798" : "#0f5132"
                                                }
                                            };

                                            return (
                                                <span
                                                    key={p.key}
                                                    style={{
                                                        fontSize: "0.75rem",
                                                        padding: "3px 8px",
                                                        borderRadius: "10px",
                                                        fontWeight: 600,
                                                        backdropFilter: "blur(4px)",
                                                        ...badgeStyles[badgeColor]
                                                    }}
                                                >
                                                    {p.name}: {levelText} ({p.value.toFixed(1)})
                                                </span>
                                            );
                                        })}
                                    </div>
                                ) : null}
                            </div>
                        );
                    })()}

                    {(weatherData.values.snowDepth ?? 0) * 100 >= 1 && (
                        <div className="detail-item" style={{ gridColumn: "span 2" }}>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <span className="detail-label">{t("snowDepth")}</span>
                                <span className="detail-value">
                                    {weatherData.values.snowDepth !== null && weatherData.values.snowDepth !== undefined
                                        ? `${(weatherData.values.snowDepth * 100).toFixed(0)} cm`
                                        : "—"}
                                </span>
                            </div>
                            <div style={{ height: "8px", background: "rgba(255,255,255,0.2)", borderRadius: "4px", overflow: "hidden" }}>
                                <div
                                    style={{
                                        height: "100%",
                                        width: `${Math.min((((weatherData.values.snowDepth ?? 0) * 100) / 50) * 100, 100)}%`,
                                        background: "#fff",
                                        borderRadius: "4px",
                                        transition: "width 0.5s ease-out"
                                    }}
                                />
                            </div>
                        </div>
                    )}
                    {(weatherData.values.snowfall ?? 0) > 0 && (
                        <div className="detail-item" style={{ gridColumn: "span 2" }}>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <span className="detail-label">{t("snowfall")}</span>
                                <span className="detail-value">{weatherData.values.snowfall ?? "—"} cm</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Container >
    );
};

export default CurrentWeather;
