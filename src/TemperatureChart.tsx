import {
    ComposedChart,
    Area,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ReferenceLine,
    Bar,
} from "recharts";
import { useEffect, useMemo, useRef, useState } from "react";
import { Form } from "react-bootstrap";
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

const TemperatureChart: React.FC<TemperatureChartProps> = ({ data, darkMode, timezone, showAllDays, onToggleShowAllDays }) => {
    const { getTemperature, getSpeed, unitLabels, unit, formatDate, formatTime } = useUnits();
    const { t } = useLanguage();
    const [visibleSeries, setVisibleSeries] = useState({ temp: true, precip: false, wind: false, pressure: false, uv: false });
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const [chartSize, setChartSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const container = chartContainerRef.current;
        if (!container) return;

        const updateMeasurement = () => {
            setChartSize({
                width: container.clientWidth,
                height: container.clientHeight,
            });
        };

        updateMeasurement();

        const observer = new ResizeObserver(updateMeasurement);
        observer.observe(container);

        return () => {
            observer.disconnect();
        };
    }, []);

    // Format data for Recharts
    const chartData = useMemo(() => {
        return data.map((hour) => {
            const hourStr = hour.time.split("T")[1].slice(0, 2);
            const hourInt = parseInt(hourStr, 10);
            const hasValidTemp = typeof hour.values.temperature === "number" && Number.isFinite(hour.values.temperature);
            const hasValidPrecip = typeof hour.values.precipitation === "number" && Number.isFinite(hour.values.precipitation);
            const hasValidWind = typeof hour.values.windSpeed === "number" && Number.isFinite(hour.values.windSpeed);
            const hasValidPressure = typeof hour.values.surfacePressure === "number" && Number.isFinite(hour.values.surfacePressure);

            return {
                time: showAllDays ? hour.time : hourInt, // Use full ISO string for all days to track unique points
                displayTime: showAllDays ? `${formatDate(hour.time)} ${formatTime(hour.time, { hourOnly: true })}` : `${formatTime(hour.time, { hourOnly: true })}`,
                fullTime: `${formatDate(hour.time, { includeYear: true })} ${formatTime(hour.time)}`, // For tooltip
                temp: hasValidTemp ? getTemperature(hour.values.temperature, 1) : null,
                uvIndex: hour.values.uvIndex ?? null,
                precipAmount: hasValidPrecip ? hour.values.precipitation : null,
                windSpeed: hasValidWind ? getSpeed(hour.values.windSpeed) : null,
                pressure: hasValidPressure ? Math.round(hour.values.surfacePressure!) : null,
            };
        });
    }, [data, showAllDays, formatDate, formatTime, getTemperature, getSpeed]);

    // Calculate current hour in the target timezone
    const { isToday, currentHour } = useMemo(() => {
        let hour: number | null = null;
        let today = false;

        if (!showAllDays && data.length > 0) {
            const dataDate = data[0].time.slice(0, 10);
            let todayDate = new Date().toISOString().slice(0, 10);

            if (timezone) {
                try {
                    const formatter = new Intl.DateTimeFormat('sv-SE', {
                        timeZone: timezone,
                        year: 'numeric', month: '2-digit', day: '2-digit'
                    });
                    const parts = formatter.formatToParts(new Date());
                    const year = parts.find(p => p.type === 'year')?.value;
                    const month = parts.find(p => p.type === 'month')?.value;
                    const day = parts.find(p => p.type === 'day')?.value;
                    todayDate = `${year}-${month}-${day}`;
                } catch (e) {
                    console.error("Error formatting today date:", e);
                }
            }
            today = dataDate === todayDate;
        }

        if (today) {
            if (timezone) {
                try {
                    const formatter = new Intl.DateTimeFormat('en-US', {
                        timeZone: timezone,
                        hour: 'numeric',
                        hour12: false
                    });
                    const hourStr = formatter.format(new Date());
                    hour = parseInt(hourStr, 10);
                    if (hour === 24) hour = 0;
                } catch (e) {
                    console.error("Error calculating chart current hour:", e);
                }
            } else {
                hour = new Date().getHours();
            }
        }

        return { isToday: today, currentHour: hour };
    }, [data, showAllDays, timezone]);

    // Calculate min and max for gradient offset
    const freezingPoint = unit === "imperial" ? 32 : 0;
    const temps = chartData
        .map((d) => d.temp)
        .filter((temp): temp is number => typeof temp === "number" && Number.isFinite(temp));
    const min = temps.length > 0 ? Math.min(...temps) : freezingPoint;
    const max = temps.length > 0 ? Math.max(...temps) : freezingPoint;

    // Calculate max precipitation for scaling
    const precips = chartData
        .map(d => d.precipAmount)
        .filter((precip): precip is number => typeof precip === "number" && Number.isFinite(precip));
    const maxPrecip = Math.max(...precips, 0);
    const precipDomainMax = unit === "imperial" ? Math.max(maxPrecip, 0.5) : Math.max(maxPrecip, 10);

    const gradientOffset = () => {
        if (max <= freezingPoint) return 0;
        if (min >= freezingPoint) return 1;
        return (max - freezingPoint) / (max - min);
    };

    const off = gradientOffset();

    const axisColor = darkMode ? "#ccc" : "#888";
    const gridColor = darkMode ? "#555" : "#ccc";
    const tooltipText = darkMode ? "#fff" : "#000";
    const referenceLineColor = darkMode ? "#ff4d4d" : "#ff0000"; // Red for visibility

    // Custom tick formatter for X-axis
    const formatXAxis = (tickItem: unknown) => {
        if (showAllDays) {
            const date = new Date(String(tickItem));
            const hour = date.getHours();
            if (hour === 12) {
                return formatDate(String(tickItem));
            }
            return "";
        }
        const d = new Date();
        d.setHours(Number(tickItem), 0, 0, 0);
        return formatTime(d, { hourOnly: true });
    };

    return (
        <div style={{ width: "100%", minWidth: 0 }}>
            <div className="d-flex justify-content-between align-items-center mb-2 px-1 flex-wrap gap-2">
                {/* 16 Days / 1 Day Toggle */}
                <Form.Check
                    type="switch"
                    id="zoom-switch"
                    label={showAllDays ? "16 Days" : "1 Day"}
                    checked={showAllDays}
                    onChange={onToggleShowAllDays}
                    style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.85rem", fontWeight: "bold" }}
                />

                {/* Metric Series Toggle Pills */}
                <div className="d-flex gap-2 flex-wrap">
                    <button
                        type="button"
                        className={`btn btn-sm ${visibleSeries.temp ? 'btn-primary' : 'btn-outline-secondary'}`}
                        style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "12px" }}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, temp: !prev.temp }))}
                    >
                        🌡️ {unitLabels.temperature}
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm ${visibleSeries.precip ? 'btn-info text-white' : 'btn-outline-secondary'}`}
                        style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "12px" }}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, precip: !prev.precip }))}
                    >
                        🌧️ {t("precip")}
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm ${visibleSeries.wind ? 'btn-success' : 'btn-outline-secondary'}`}
                        style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "12px" }}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, wind: !prev.wind }))}
                    >
                        💨 {t("wind")}
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm ${visibleSeries.pressure ? 'btn-danger' : 'btn-outline-secondary'}`}
                        style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "12px" }}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, pressure: !prev.pressure }))}
                    >
                        ⏲️ {t("pressure")}
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm ${visibleSeries.uv ? 'btn-warning text-dark' : 'btn-outline-secondary'}`}
                        style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "12px" }}
                        onClick={() => setVisibleSeries(prev => ({ ...prev, uv: !prev.uv }))}
                    >
                        ☀️ {t("uvIndex")}
                    </button>
                </div>
            </div>
            <div ref={chartContainerRef} style={{ width: "100%", height: 260, minWidth: 0, minHeight: 260 }}>
                {chartSize.width > 0 && chartSize.height > 0 && (
                    <ComposedChart
                        width={chartSize.width}
                        height={chartSize.height}
                        data={chartData}
                        margin={{
                            top: 20,
                            right: 30,
                            left: 0,
                            bottom: 0,
                        }}
                    >
                        <defs>
                            <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                                <stop offset={off} stopColor="#ff7300" stopOpacity={1} />
                                <stop offset={off} stopColor="#2F80ED" stopOpacity={1} />
                            </linearGradient>
                            <linearGradient id="splitFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset={0} stopColor="#ff7300" stopOpacity={0.8} />
                                <stop offset={off} stopColor="#ff7300" stopOpacity={0.1} />
                                <stop offset={off} stopColor="#2F80ED" stopOpacity={0.1} />
                                <stop offset={1} stopColor="#2F80ED" stopOpacity={0.8} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} opacity={0.3} />
                        <XAxis
                            dataKey="time"
                            stroke={axisColor}
                            tick={{ fontSize: 12, fill: axisColor }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={formatXAxis}
                            interval={showAllDays ? 11 : 0}
                        />
                        {visibleSeries.temp && (
                            <YAxis
                                yAxisId="left"
                                hide
                                domain={['dataMin - 2', 'dataMax + 2']}
                            />
                        )}
                        {visibleSeries.precip && (
                            <YAxis
                                yAxisId="right_precip"
                                orientation="right"
                                domain={[0, precipDomainMax]}
                                hide
                            />
                        )}
                        {visibleSeries.wind && (
                            <YAxis
                                yAxisId="right_wind"
                                orientation="right"
                                hide
                            />
                        )}
                        {visibleSeries.pressure && (
                            <YAxis
                                yAxisId="right_pressure"
                                orientation="right"
                                domain={['dataMin - 5', 'dataMax + 5']}
                                hide
                            />
                        )}
                        {visibleSeries.uv && (
                            <YAxis
                                yAxisId="right_uv"
                                orientation="right"
                                domain={[0, 12]}
                                allowDecimals={false}
                                hide
                            />
                        )}
                        <Tooltip
                            contentStyle={{
                                backgroundColor: darkMode ? "rgba(33, 37, 41, 0.7)" : "rgba(255, 255, 255, 0.7)",
                                backdropFilter: "blur(10px)",
                                borderRadius: "15px",
                                border: "1px solid rgba(255, 255, 255, 0.2)",
                                boxShadow: "0 4px 30px rgba(0, 0, 0, 0.1)",
                                color: tooltipText,
                            }}
                            itemStyle={{ color: tooltipText }}
                            labelStyle={{ color: tooltipText, fontWeight: "bold", marginBottom: "5px" }}
                            labelFormatter={(label, payload) => {
                                if (payload && payload.length > 0) {
                                    return payload[0].payload.fullTime;
                                }
                                return String(label);
                            }}
                            cursor={{ stroke: axisColor, strokeWidth: 1, strokeDasharray: "5 5" }}
                            formatter={(value, name) => {
                                if (name === "temp") return [value === null || value === undefined ? "—" : `${value}${unitLabels.temperature}`, "Temperature"];
                                if (name === "uvIndex") return [value === null || value === undefined ? "—" : value, t("uvIndex")];
                                if (name === "precipAmount") {
                                    return [
                                        value === null || value === undefined ? "—" : `${value} ${unitLabels.precip}`,
                                        t("precip"),
                                    ];
                                }
                                if (name === "windSpeed") return [value === null || value === undefined ? "—" : `${value} ${unitLabels.speed}`, t("wind")];
                                if (name === "pressure") return [value === null || value === undefined ? "—" : `${value} hPa`, t("pressure")];
                                return [value, name];
                            }}
                        />
                        {visibleSeries.temp && (
                            <Area
                                yAxisId="left"
                                type="monotone"
                                dataKey="temp"
                                stroke="url(#splitColor)"
                                strokeWidth={showAllDays ? 2 : 3}
                                fillOpacity={1}
                                fill="url(#splitFill)"
                                activeDot={{ r: 6, strokeWidth: 0, fill: "url(#splitColor)" }}
                                dot={false}
                            />
                        )}
                        {visibleSeries.precip && (
                            <Bar
                                yAxisId="right_precip"
                                dataKey="precipAmount"
                                fill="#2196F3"
                                barSize={showAllDays ? 4 : 10}
                                radius={[2, 2, 0, 0]}
                            />
                        )}
                        {visibleSeries.wind && (
                            <Line
                                yAxisId="right_wind"
                                type="monotone"
                                dataKey="windSpeed"
                                stroke="#009688"
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 4, fill: "#009688" }}
                            />
                        )}
                        {visibleSeries.pressure && (
                            <Line
                                yAxisId="right_pressure"
                                type="monotone"
                                dataKey="pressure"
                                stroke="#E91E63"
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 4, fill: "#E91E63" }}
                            />
                        )}
                        {visibleSeries.uv && (
                            <Line
                                yAxisId="right_uv"
                                type="monotone"
                                dataKey="uvIndex"
                                stroke="#9C27B0"
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 4, fill: "#9C27B0" }}
                            />
                        )}
                        {currentHour !== null && !showAllDays && (
                            <ReferenceLine
                                yAxisId="left"
                                x={currentHour}
                                stroke={referenceLineColor}
                                strokeDasharray="3 3"
                                label={{
                                    value: "Now",
                                    position: "top",
                                    fill: referenceLineColor,
                                    fontSize: 12,
                                    fontWeight: "bold"
                                }}
                            />
                        )}
                    </ComposedChart>
                )}
                {chartSize.width === 0 || chartSize.height === 0 ? <p className="text-muted">{t("chartUnavailable")}</p> : null}
            </div>
        </div>
    );
};

export default TemperatureChart;
