import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Location } from "./types";

export interface WeatherAlert {
    id: string;
    severity: "Minor" | "Moderate" | "Severe" | "Extreme" | "Unknown";
    event: string;
    headline: string;
    description: string;
    onset: string;
    expires: string;
    source: "forecast";
}

/**
 * Fetches forecast-based risk alerts from Open-Meteo weather data.
 * These are not official warnings; they are threshold-based indicators.
 */
const fetchAlerts = async (location: Location | null): Promise<WeatherAlert[]> => {
    if (!location) return [];

    try {
        // Use Open-Meteo data and derive threshold-based risk indicators.
        const response = await axios.get(`https://api.open-meteo.com/v1/forecast`, {
            params: {
                latitude: location.latitude,
                longitude: location.longitude,
                hourly: "temperature_2m,windgusts_10m,precipitation,snowfall,weathercode",
                forecast_days: 2,
                timezone: "auto",
                windspeed_unit: "ms",
            }
        });

        const data = response.data;
        const alerts: WeatherAlert[] = [];

        if (!data?.hourly?.time) return [];

        // Hourly times are local to the location and carry no offset, so compare
        // them with the location's current local time in the same format.
        const nowLocal = new Date(Date.now() + data.utc_offset_seconds * 1000)
            .toISOString()
            .slice(0, 16);

        // Scan next 48h for extreme conditions
        for (let i = 0; i < data.hourly.time.length; i++) {
            if (data.hourly.time[i] < nowLocal) continue;

            const temp = data.hourly.temperature_2m[i];
            const gusts = data.hourly.windgusts_10m?.[i] || 0;
            const precip = data.hourly.precipitation?.[i] || 0;
            const snowfall = data.hourly.snowfall?.[i] || 0;
            const weatherCode = data.hourly.weathercode?.[i] || 0;

            // Extreme cold
            if (temp !== null && temp <= -25 && !alerts.some(a => a.event === "extreme_cold")) {
                alerts.push({
                    id: `cold-${i}`,
                    severity: temp <= -30 ? "Severe" : "Moderate",
                    event: "extreme_cold",
                    headline: "",  // Will be translated in component
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 6, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }

            // Strong wind gusts
            if (gusts >= 20 && !alerts.some(a => a.event === "strong_wind")) {
                alerts.push({
                    id: `wind-${i}`,
                    severity: gusts >= 25 ? "Severe" : "Moderate",
                    event: "strong_wind",
                    headline: "",
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 6, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }

            // Heavy precipitation
            if (precip >= 10 && !alerts.some(a => a.event === "heavy_rain")) {
                alerts.push({
                    id: `rain-${i}`,
                    severity: precip >= 20 ? "Severe" : "Moderate",
                    event: "heavy_rain",
                    headline: "",
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 6, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }

            // Heavy snowfall
            if (snowfall >= 5 && !alerts.some(a => a.event === "heavy_snow")) {
                alerts.push({
                    id: `snow-${i}`,
                    severity: snowfall >= 10 ? "Severe" : "Moderate",
                    event: "heavy_snow",
                    headline: "",
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 6, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }

            // Thunderstorm
            if (weatherCode >= 95 && !alerts.some(a => a.event === "thunderstorm")) {
                alerts.push({
                    id: `storm-${i}`,
                    severity: weatherCode >= 96 ? "Severe" : "Moderate",
                    event: "thunderstorm",
                    headline: "",
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 3, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }

            // Slippery roads / Black ice
            const isFreezingRain = [56, 57, 66, 67].includes(weatherCode);
            const isNearFreezingWithPrecip = temp !== null && temp >= -3 && temp <= 1.5 && (precip > 0.1 || snowfall > 0.1);
            if ((isFreezingRain || isNearFreezingWithPrecip) && !alerts.some(a => a.event === "slippery_roads")) {
                alerts.push({
                    id: `slip-${i}`,
                    severity: isFreezingRain ? "Severe" : "Moderate",
                    event: "slippery_roads",
                    headline: "",
                    description: "",
                    onset: data.hourly.time[i],
                    expires: data.hourly.time[Math.min(i + 8, data.hourly.time.length - 1)],
                    source: "forecast",
                });
            }
        }

        return alerts;
    } catch (err) {
        console.warn("Weather alerts fetch failed:", err);
        return [];
    }
};

const useWeatherAlerts = (location: Location | null) => {
    const { data: alerts = [], isLoading, error } = useQuery({
        queryKey: ["weatherAlerts", location?.latitude, location?.longitude],
        queryFn: () => fetchAlerts(location),
        enabled: !!location,
        staleTime: 1000 * 60 * 30, // Cache for 30 minutes
        retry: 1,
        refetchOnWindowFocus: false,
    });

    return { alerts, loading: isLoading, error };
};

export default useWeatherAlerts;
