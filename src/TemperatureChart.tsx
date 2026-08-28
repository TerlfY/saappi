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
    const [visibleSeries, setVisibleSeries] = useState({ temp: true, uv: false, precip: false, wind: false });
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

            return {
                time: showAllDays ? hour.time : hourInt, // Use full ISO string for all days to track unique points
                displayTime: showAllDays ? `${formatDate(hour.time)} ${formatTime(hour.time, { hourOnly: true })}` : `${formatTime(hour.time, { hourOnly: true })}`,
                fullTime: `${formatDate(hour.time, { includeYear: true })} ${formatTime(hour.time)}`, // For tooltip
                temp: hasValidTemp ? getTemperature(hour.values.temperature, 1) : null,
                uvIndex: hour.values.uvIndex ?? null,
                precipAmount: hasValidPrecip ? hour.values.precipitation : null,
                windSpeed: hasValidWind ? getSpeed(hour.values.windSpeed) : null,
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
            // tickItem is ISO string
            const date = new Date(String(tickItem));
            const hour = date.getHours();
            // Show date label only at noon (12:00) to reduce clutter
            if (hour === 12) {
                return formatDate(String(tickItem));
            }
            return "";
        }
        // tickItem is hourInt
        const d = new Date();
        d.setHours(tickItem, 0, 0, 0);
        return formatTime(d, { hourOnly: true });
    };

    return (
        <div style={{ width: "100%", minWidth: 0 }}>
            <div className="d-flex justify-content-between align-items-center mb-2 px-2 flex-wrap">
                {/* Zoom Toggle */}
                <Form.Check
                    type="switch"
                    id="zoom-switch"
                    label={showAllDays ? "16 Days" : "1 Day"}
                    checked={showAllDays}
                    onChange={onToggleShowAllDays}
                    style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.9rem", fontWeight: "bold" }}
                />

                <div className="d-flex gap-3 flex-wrap">
                    <Form.Check
                        type="switch"
                        id="temp-switch"
                        label="Temp"
                        checked={visibleSeries.temp}
                        onChange={(e) => setVisibleSeries(prev => ({ ...prev, temp: e.target.checked }))}
                        style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.9rem" }}
                    />
                    <Form.Check
                        type="switch"
                        id="precip-switch"
                        label="Rain"
                        checked={visibleSeries.precip}
                        onChange={(e) => setVisibleSeries(prev => ({ ...prev, precip: e.target.checked }))}
                        style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.9rem" }}
                    />
                    <Form.Check
                        type="switch"
                        id="wind-switch"
                        label="Wind"
                        checked={visibleSeries.wind}
                        onChange={(e) => setVisibleSeries(prev => ({ ...prev, wind: e.target.checked }))}
                        style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.9rem" }}
                    />
                    <Form.Check
                        type="switch"
                        id="uv-switch"
                        label="UV"
                        checked={visibleSeries.uv}
                        onChange={(e) => setVisibleSeries(prev => ({ ...prev, uv: e.target.checked }))}
                        style={{ color: darkMode ? "#ccc" : "#333", fontSize: "0.9rem" }}
                    />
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
                            interval={showAllDays ? 11 : 0} // Show fewer ticks in 16-day view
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
                                return label;
                            }}
                            cursor={{ stroke: axisColor, strokeWidth: 1, strokeDasharray: "5 5" }}
                            formatter={(value, name) => {
                                if (name === "temp") return [value === null || value === undefined ? "—" : `${value}${unitLabels.temperature}`, "Temperature"];
                                if (name === "uvIndex") return [value === null || value === undefined ? "—" : value, "UV Index"];
                                if (name === "precipAmount") {
                                    return [
                                        value === null || value === undefined ? "—" : `${value} ${unitLabels.precip}`,
                                        "Precipitation",
                                    ];
                                }
                                if (name === "windSpeed") return [value === null || value === undefined ? "—" : `${value} ${unitLabels.speed}`, "Wind Speed"];
                                return [value, name];
                            }}
                        />
                        {visibleSeries.temp && (
                            <Area
                                yAxisId="left"
                                type="monotone"
                                dataKey="temp"
                                stroke="url(#splitColor)"
                                strokeWidth={showAllDays ? 2 : 3} // Thinner line for more data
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
                                barSize={10}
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
