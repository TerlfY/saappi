import React, { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useUnits } from "./UnitContext";
import { useLanguage } from "./LanguageContext";
import { WeatherData } from "./types";

interface TemperatureChartProps {
    data: WeatherData[];
    darkMode: boolean;
    timezone: string;
    showAllDays: boolean;
    onToggleShowAllDays: () => void;
}

// Generate smooth SVG cubic Bézier path through points
function getSplinePath(points: { x: number; y: number }[]): string {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? 0 : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return path;
}

const TemperatureChart: React.FC<TemperatureChartProps> = ({
    data,
    darkMode,
    timezone,
    showAllDays,
    onToggleShowAllDays
}) => {
    const { getTemperature, getSpeed, getPrecip, unitLabels, formatDate, formatTime } = useUnits();
    const { t, language } = useLanguage();

    const [visibleSeries, setVisibleSeries] = useState({
        temp: true,
        precip: false,
        wind: false,
        pressure: false,
        uv: false,
    });

    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerWidth, setContainerWidth] = useState<number>(600);

    // Measure container width responsively
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                if (entry.contentRect.width > 0) {
                    setContainerWidth(Math.floor(entry.contentRect.width));
                }
            }
        });

        observer.observe(el);
        setContainerWidth(Math.floor(el.clientWidth || 600));

        return () => observer.disconnect();
    }, []);

    // Filter data according to 1 day vs 16 days
    const chartData = useMemo(() => {
        if (!data || data.length === 0) return [];
        return showAllDays ? data : data.slice(0, 24);
    }, [data, showAllDays]);

    // Chart Dimensions
    const height = 240;
    const padding = { top: 25, right: visibleSeries.precip ? 45 : 20, bottom: 35, left: 42 };
    const chartWidth = Math.max(containerWidth, 300);
    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = height - padding.top - padding.bottom;

    // Calculations for ranges
    const { minTemp, maxTemp, maxPrecip, minWind, maxWind, minPress, maxPress, maxUv } = useMemo(() => {
        if (chartData.length === 0) {
            return { minTemp: 0, maxTemp: 20, maxPrecip: 5, minWind: 0, maxWind: 10, minPress: 990, maxPress: 1030, maxUv: 5 };
        }

        const temps = chartData.map(d => getTemperature(d.values.temperature) ?? 0);
        const precips = chartData.map(d => d.values.precipitation ?? 0);
        const winds = chartData.map(d => getSpeed(d.values.windSpeed) ?? 0);
        const pressures = chartData.map(d => d.values.surfacePressure ?? 1013);
        const uvs = chartData.map(d => d.values.uvIndex ?? 0);

        const rawMinTemp = Math.min(...temps);
        const rawMaxTemp = Math.max(...temps);
        const padTemp = Math.max(2, (rawMaxTemp - rawMinTemp) * 0.15);

        return {
            minTemp: Math.floor(rawMinTemp - padTemp),
            maxTemp: Math.ceil(rawMaxTemp + padTemp),
            maxPrecip: Math.max(2, Math.ceil(Math.max(...precips, 1) * 1.2)),
            minWind: 0,
            maxWind: Math.max(5, Math.ceil(Math.max(...winds, 1) * 1.2)),
            minPress: Math.floor(Math.min(...pressures, 1000) - 5),
            maxPress: Math.ceil(Math.max(...pressures, 1020) + 5),
            maxUv: Math.max(3, Math.ceil(Math.max(...uvs, 1))),
        };
    }, [chartData, getTemperature, getSpeed]);

    // Scale mappings
    const getX = useCallback((index: number) => {
        if (chartData.length <= 1) return padding.left;
        return padding.left + (index / (chartData.length - 1)) * innerWidth;
    }, [chartData.length, padding.left, innerWidth]);

    const getYTemp = useCallback((val: number) => {
        const range = maxTemp - minTemp || 1;
        return padding.top + innerHeight - ((val - minTemp) / range) * innerHeight;
    }, [maxTemp, minTemp, padding.top, innerHeight]);

    const getYPrecip = useCallback((val: number) => {
        return padding.top + innerHeight - (val / maxPrecip) * innerHeight;
    }, [maxPrecip, padding.top, innerHeight]);

    const getYWind = useCallback((val: number) => {
        return padding.top + innerHeight - ((val - minWind) / (maxWind - minWind || 1)) * innerHeight;
    }, [maxWind, minWind, padding.top, innerHeight]);

    const getYPressure = useCallback((val: number) => {
        return padding.top + innerHeight - ((val - minPress) / (maxPress - minPress || 1)) * innerHeight;
    }, [maxPress, minPress, padding.top, innerHeight]);

    const getYUv = useCallback((val: number) => {
        return padding.top + innerHeight - (val / maxUv) * innerHeight;
    }, [maxUv, padding.top, innerHeight]);

    // Compute point lists
    const tempPoints = useMemo(() => {
        return chartData.map((d, i) => ({
            x: getX(i),
            y: getYTemp(getTemperature(d.values.temperature) ?? 0),
        }));
    }, [chartData, getX, getYTemp, getTemperature]);

    const windPoints = useMemo(() => {
        return chartData.map((d, i) => ({
            x: getX(i),
            y: getYWind(getSpeed(d.values.windSpeed) ?? 0),
        }));
    }, [chartData, getX, getYWind, getSpeed]);

    const pressPoints = useMemo(() => {
        return chartData.map((d, i) => ({
            x: getX(i),
            y: getYPressure(d.values.surfacePressure ?? 1013),
        }));
    }, [chartData, getX, getYPressure]);

    const uvPoints = useMemo(() => {
        return chartData.map((d, i) => ({
            x: getX(i),
            y: getYUv(d.values.uvIndex ?? 0),
        }));
    }, [chartData, getX, getYUv]);

    // Paths
    const tempLinePath = useMemo(() => getSplinePath(tempPoints), [tempPoints]);
    const tempAreaPath = useMemo(() => {
        if (tempPoints.length === 0) return "";
        const baseLine = padding.top + innerHeight;
        return `${tempLinePath} L ${tempPoints[tempPoints.length - 1].x} ${baseLine} L ${tempPoints[0].x} ${baseLine} Z`;
    }, [tempLinePath, tempPoints, padding.top, innerHeight]);

    const windLinePath = useMemo(() => getSplinePath(windPoints), [windPoints]);
    const pressLinePath = useMemo(() => getSplinePath(pressPoints), [pressPoints]);
    const uvLinePath = useMemo(() => getSplinePath(uvPoints), [uvPoints]);

    // Freezing 0°C line Y position
    const freezingY = useMemo(() => {
        if (minTemp <= 0 && maxTemp >= 0) {
            return getYTemp(0);
        }
        return null;
    }, [minTemp, maxTemp, getYTemp]);

    // Current Time "Nyt" / "Now" indicator X position
    const nowX = useMemo(() => {
        if (chartData.length < 2) return null;

        try {
            const formatter = new Intl.DateTimeFormat("sv-SE", {
                timeZone: timezone || "Europe/Helsinki",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const parts = formatter.formatToParts(new Date());
            const year = parts.find(p => p.type === "year")?.value;
            const month = parts.find(p => p.type === "month")?.value;
            const day = parts.find(p => p.type === "day")?.value;
            const hour = parts.find(p => p.type === "hour")?.value;
            const minute = parts.find(p => p.type === "minute")?.value;
            const nowIso = `${year}-${month}-${day}T${hour}:${minute}:00`;

            const startTime = chartData[0].time;
            const endTime = chartData[chartData.length - 1].time;

            if (nowIso < startTime || nowIso > endTime) {
                return null;
            }

            for (let i = 0; i < chartData.length - 1; i++) {
                const t0 = chartData[i].time;
                const t1 = chartData[i + 1].time;
                if (nowIso >= t0 && nowIso <= t1) {
                    const ms0 = new Date(t0).getTime();
                    const ms1 = new Date(t1).getTime();
                    const msNow = new Date(nowIso).getTime();
                    const progress = ms1 > ms0 ? (msNow - ms0) / (ms1 - ms0) : 0;
                    const fractionalIndex = i + progress;
                    return padding.left + (fractionalIndex / (chartData.length - 1)) * innerWidth;
                }
            }

            if (nowIso === endTime) {
                return padding.left + innerWidth;
            }

            return null;
        } catch {
            return null;
        }
    }, [chartData, timezone, padding.left, innerWidth]);

    // Mouse & Touch interaction
    const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clientX = e.clientX - rect.left;
        const boundedX = Math.max(padding.left, Math.min(clientX, padding.left + innerWidth));
        const relX = (boundedX - padding.left) / innerWidth;
        const idx = Math.round(relX * (chartData.length - 1));
        if (idx >= 0 && idx < chartData.length) {
            setHoverIndex(idx);
        }
    };

    const handlePointerLeave = () => {
        setHoverIndex(null);
    };

    // Y Grid ticks (Temperature)
    const yTicks = useMemo(() => {
        const step = Math.max(1, Math.round((maxTemp - minTemp) / 4));
        const ticks: number[] = [];
        for (let tVal = Math.ceil(minTemp / step) * step; tVal <= maxTemp; tVal += step) {
            ticks.push(tVal);
        }
        return ticks;
    }, [minTemp, maxTemp]);

    // X Axis ticks
    const xTicks = useMemo(() => {
        if (chartData.length === 0) return [];
        const ticks: { index: number; label: string; x: number }[] = [];

        if (!showAllDays) {
            // 24h view: every 3 hours
            for (let i = 0; i < chartData.length; i += 3) {
                ticks.push({
                    index: i,
                    label: formatTime(chartData[i].time, { hourOnly: true }),
                    x: getX(i)
                });
            }
        } else {
            // 16 days view: find start of each day
            let lastDay = "";
            chartData.forEach((d, i) => {
                const dayStr = d.time.slice(0, 10);
                if (dayStr !== lastDay) {
                    lastDay = dayStr;
                    const dateObj = new Date(d.time);
                    const weekday = dateObj.toLocaleDateString(language === "fi" ? "fi-FI" : "en-US", { weekday: "short" });
                    ticks.push({
                        index: i,
                        label: `${weekday} ${formatDate(d.time)}`,
                        x: getX(i)
                    });
                }
            });
        }
        return ticks;
    }, [chartData, showAllDays, formatTime, formatDate, language, getX]);

    const activeItem = hoverIndex !== null ? chartData[hoverIndex] : null;
    const activeX = hoverIndex !== null ? getX(hoverIndex) : null;

    if (!data || data.length === 0) return null;

    return (
        <div ref={containerRef} className="w-full select-none" style={{ minWidth: 0 }}>
            {/* Top Toolbar: 16 Days Switch & Metric Filter Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                {/* 16 Days / 1 Day Switch with visible animated white slider knob */}
                <label className="flex items-center gap-2 cursor-pointer select-none">
                    <div className="relative inline-flex items-center">
                        <input
                            type="checkbox"
                            checked={showAllDays}
                            onChange={onToggleShowAllDays}
                            className="sr-only"
                        />
                        <div
                            className={`w-11 h-6 rounded-full transition-colors duration-200 ease-in-out ${
                                showAllDays ? "bg-blue-600" : "bg-white/20"
                            } border border-white/25 relative`}
                        >
                            <div
                                className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out absolute top-[1px] left-[1px] ${
                                    showAllDays ? "translate-x-5" : "translate-x-0"
                                }`}
                            />
                        </div>
                    </div>
                    <span className={`text-xs font-bold ${darkMode ? "text-gray-200" : "text-gray-800"}`}>
                        {showAllDays ? (language === "fi" ? "16 vrk" : "16 Days") : (language === "fi" ? "1 vrk" : "1 Day")}
                    </span>
                </label>

                {/* Metric Series Toggle Pills */}
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        className={`chart-toggle-btn ${visibleSeries.temp ? "active" : ""}`}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, temp: !prev.temp }))}
                    >
                        🌡️ {unitLabels.temperature}
                    </button>
                    <button
                        type="button"
                        className={`chart-toggle-btn ${visibleSeries.precip ? "active" : ""}`}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, precip: !prev.precip }))}
                    >
                        🌧️ {t("precip")}
                    </button>
                    <button
                        type="button"
                        className={`chart-toggle-btn ${visibleSeries.wind ? "active" : ""}`}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, wind: !prev.wind }))}
                    >
                        💨 {t("wind")}
                    </button>
                    <button
                        type="button"
                        className={`chart-toggle-btn ${visibleSeries.pressure ? "active" : ""}`}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, pressure: !prev.pressure }))}
                    >
                        ⏲️ {t("pressure")}
                    </button>
                    <button
                        type="button"
                        className={`chart-toggle-btn ${visibleSeries.uv ? "active" : ""}`}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, uv: !prev.uv }))}
                    >
                        ☀️ {t("uvIndex")}
                    </button>
                </div>
            </div>

            {/* Responsive SVG Chart Container */}
            <div className="relative w-full overflow-hidden" style={{ height: `${height}px` }}>
                <svg
                    width="100%"
                    height={height}
                    viewBox={`0 0 ${chartWidth} ${height}`}
                    preserveAspectRatio="none"
                    className="cursor-crosshair overflow-visible touch-none"
                    onPointerMove={handlePointerMove}
                    onPointerLeave={handlePointerLeave}
                >
                    <defs>
                        {/* Smooth Area Gradient for Temperature */}
                        <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.15" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="rainGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.8" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.3" />
                        </linearGradient>
                    </defs>

                    {/* Y-Axis Horizontal Grid Lines */}
                    {yTicks.map(tVal => {
                        const y = getYTemp(tVal);
                        return (
                            <g key={`ytick-${tVal}`}>
                                <line
                                    x1={padding.left}
                                    y1={y}
                                    x2={chartWidth - padding.right}
                                    y2={y}
                                    stroke={darkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}
                                    strokeDasharray="3 3"
                                />
                                <text
                                    x={padding.left - 6}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="11"
                                    fill={darkMode ? "#9ca3af" : "#6b7280"}
                                    fontWeight="500"
                                >
                                    {tVal}°
                                </text>
                            </g>
                        );
                    })}

                    {/* Right Y-Axis for Precipitation (if enabled) */}
                    {visibleSeries.precip && (
                        <g>
                            <text
                                x={chartWidth - padding.right + 6}
                                y={padding.top + 8}
                                textAnchor="start"
                                fontSize="10"
                                fill="#06b6d4"
                                fontWeight="bold"
                            >
                                {maxPrecip} mm
                            </text>
                            <text
                                x={chartWidth - padding.right + 6}
                                y={padding.top + innerHeight}
                                textAnchor="start"
                                fontSize="10"
                                fill="#06b6d4"
                            >
                                0 mm
                            </text>
                        </g>
                    )}

                    {/* Freezing 0°C Line */}
                    {freezingY !== null && (
                        <line
                            x1={padding.left}
                            y1={freezingY}
                            x2={chartWidth - padding.right}
                            y2={freezingY}
                            stroke={darkMode ? "rgba(56, 189, 248, 0.4)" : "rgba(2, 132, 199, 0.4)"}
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                        />
                    )}

                    {/* X-Axis Ticks & Labels */}
                    {xTicks.map(tick => (
                        <g key={`xtick-${tick.index}`}>
                            <line
                                x1={tick.x}
                                y1={padding.top}
                                x2={tick.x}
                                y2={padding.top + innerHeight}
                                stroke={darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}
                            />
                            <text
                                x={tick.x}
                                y={padding.top + innerHeight + 18}
                                textAnchor="middle"
                                fontSize="11"
                                fill={darkMode ? "#9ca3af" : "#6b7280"}
                                fontWeight="500"
                            >
                                {tick.label}
                            </text>
                        </g>
                    ))}

                    {/* Current Time "Nyt" / "Now" Indicator Line and Badge */}
                    {nowX !== null && (
                        <g className="now-indicator">
                            <line
                                x1={nowX}
                                y1={padding.top}
                                x2={nowX}
                                y2={padding.top + innerHeight}
                                stroke="#0284c7"
                                strokeWidth="2"
                                strokeDasharray="3 3"
                            />
                            {/* Top "Nyt" / "Now" Badge */}
                            <g transform={`translate(${nowX}, ${padding.top - 8})`}>
                                <rect
                                    x="-15"
                                    y="-10"
                                    width="30"
                                    height="15"
                                    rx="7.5"
                                    fill="#0284c7"
                                    stroke={darkMode ? "#0f172a" : "#ffffff"}
                                    strokeWidth="1"
                                />
                                <text
                                    x="0"
                                    y="1.5"
                                    textAnchor="middle"
                                    fontSize="9"
                                    fontWeight="700"
                                    fill="#ffffff"
                                >
                                    {language === "fi" ? "Nyt" : "Now"}
                                </text>
                            </g>
                        </g>
                    )}

                    {/* Precipitation Bars */}
                    {visibleSeries.precip && chartData.map((d, i) => {
                        const precipVal = d.values.precipitation ?? 0;
                        if (precipVal <= 0) return null;
                        const x = getX(i);
                        const y = getYPrecip(precipVal);
                        const barH = padding.top + innerHeight - y;
                        const barW = Math.max(3, (innerWidth / chartData.length) * 0.7);

                        return (
                            <rect
                                key={`bar-${i}`}
                                x={x - barW / 2}
                                y={y}
                                width={barW}
                                height={Math.max(2, barH)}
                                rx="2"
                                fill="url(#rainGradient)"
                            />
                        );
                    })}

                    {/* Temperature Area Fill */}
                    {visibleSeries.temp && tempAreaPath && (
                        <path d={tempAreaPath} fill="url(#tempGradient)" />
                    )}

                    {/* Surface Pressure Curve */}
                    {visibleSeries.pressure && pressLinePath && (
                        <path
                            d={pressLinePath}
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="2"
                            strokeDasharray="3 3"
                        />
                    )}

                    {/* Wind Speed Curve */}
                    {visibleSeries.wind && windLinePath && (
                        <path
                            d={windLinePath}
                            fill="none"
                            stroke="#22c55e"
                            strokeWidth="2"
                        />
                    )}

                    {/* UV Index Curve */}
                    {visibleSeries.uv && uvLinePath && (
                        <path
                            d={uvLinePath}
                            fill="none"
                            stroke="#eab308"
                            strokeWidth="2"
                        />
                    )}

                    {/* Temperature Main Line */}
                    {visibleSeries.temp && tempLinePath && (
                        <path
                            d={tempLinePath}
                            fill="none"
                            stroke="#f97316"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {/* Active Hover Crosshair and Dot */}
                    {activeX !== null && (
                        <g>
                            <line
                                x1={activeX}
                                y1={padding.top}
                                x2={activeX}
                                y2={padding.top + innerHeight}
                                stroke={darkMode ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)"}
                                strokeWidth="1.5"
                                strokeDasharray="2 2"
                            />
                            {visibleSeries.temp && hoverIndex !== null && (
                                <circle
                                    cx={activeX}
                                    cy={tempPoints[hoverIndex]?.y ?? 0}
                                    r="5"
                                    fill="#f97316"
                                    stroke={darkMode ? "#1e293b" : "#ffffff"}
                                    strokeWidth="2"
                                />
                            )}
                        </g>
                    )}
                </svg>

                {/* Floating Glassmorphic Interactive Tooltip */}
                {activeItem && hoverIndex !== null && activeX !== null && (
                    <div
                        className="absolute pointer-events-none transition-all duration-75 z-20"
                        style={{
                            left: `${Math.max(10, Math.min(activeX - 60, chartWidth - 140))}px`,
                            top: "8px",
                            background: darkMode ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)",
                            backdropFilter: "blur(8px)",
                            borderRadius: "10px",
                            padding: "6px 10px",
                            border: darkMode ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid rgba(0, 0, 0, 0.1)",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                            fontSize: "0.75rem",
                            lineHeight: "1.25"
                        }}
                    >
                        <div className="font-bold opacity-90 mb-0.5">
                            {formatDate(activeItem.time)} {formatTime(activeItem.time)}
                        </div>
                        {visibleSeries.temp && (
                            <div className="text-orange-500 font-semibold">
                                🌡️ {getTemperature(activeItem.values.temperature)}{unitLabels.temperature}
                            </div>
                        )}
                        {visibleSeries.precip && (activeItem.values.precipitation ?? 0) > 0 && (
                            <div className="text-cyan-500 font-semibold">
                                🌧️ {getPrecip(activeItem.values.precipitation)} {unitLabels.precip}
                            </div>
                        )}
                        {visibleSeries.wind && (
                            <div className="text-green-500 font-semibold">
                                💨 {getSpeed(activeItem.values.windSpeed)} {unitLabels.speed}
                            </div>
                        )}
                        {visibleSeries.pressure && activeItem.values.surfacePressure && (
                            <div className="text-red-400 font-semibold">
                                ⏲️ {Math.round(activeItem.values.surfacePressure)} hPa
                            </div>
                        )}
                        {visibleSeries.uv && activeItem.values.uvIndex !== undefined && (
                            <div className="text-yellow-500 font-semibold">
                                ☀️ UV {activeItem.values.uvIndex}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TemperatureChart;
