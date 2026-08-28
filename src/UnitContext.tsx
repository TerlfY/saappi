import React, { createContext, useState, useContext, useEffect, ReactNode } from "react";

interface UnitContextType {
    unit: "metric" | "imperial";
    toggleUnit: () => void;
    getTemperature: (celsius: number | null | undefined, decimals?: number) => number | null;
    getSpeed: (ms: number | null | undefined) => number | null;
    getPrecip: (mm: number | null | undefined) => string | null;
    formatDate: (dateStr: string, options?: { includeYear?: boolean }) => string;
    formatTime: (dateInput: string | Date, options?: { hourOnly?: boolean }) => string;
    unitLabels: {
        temperature: string;
        speed: string;
        precip: string;
    };
}

const UnitContext = createContext<UnitContextType | undefined>(undefined);

export const useUnits = () => {
    const context = useContext(UnitContext);
    if (!context) {
        throw new Error("useUnits must be used within a UnitProvider");
    }
    return context;
};

interface UnitProviderProps {
    children: ReactNode;
}

export const UnitProvider: React.FC<UnitProviderProps> = ({ children }) => {
    const [unit, setUnit] = useState<"metric" | "imperial">(() => {
        try {
            return (localStorage.getItem("weatherApp_unit") as "metric" | "imperial") || "metric";
        } catch (e) {
            return "metric";
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem("weatherApp_unit", unit);
        } catch (e) {
            console.error("Failed to save unit to localStorage", e);
        }
    }, [unit]);

    const toggleUnit = () => {
        setUnit((prev) => (prev === "metric" ? "imperial" : "metric"));
    };

    const normalizeNumber = (value: number | null | undefined) => {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }
        return null;
    };

    const getTemperature = React.useCallback((celsius: number | null | undefined, decimals = 0) => {
        const safeCelsius = normalizeNumber(celsius);
        if (safeCelsius === null) return null;
        let value = safeCelsius;
        if (unit === "imperial") {
            value = (safeCelsius * 9) / 5 + 32;
        }

        if (decimals > 0) {
            return parseFloat(value.toFixed(decimals));
        }
        return Math.round(value);
    }, [unit]);

    const getSpeed = React.useCallback((ms: number | null | undefined) => {
        const safeMs = normalizeNumber(ms);
        if (safeMs === null) return null;
        if (unit === "imperial") {
            // m/s to mph
            return Math.round(safeMs * 2.23694);
        }
        // m/s
        return Math.round(safeMs);
    }, [unit]);

    const getPrecip = React.useCallback((mm: number | null | undefined) => {
        const safeMm = normalizeNumber(mm);
        if (safeMm === null) return null;
        if (unit === "imperial") {
            // mm to inches
            return (safeMm / 25.4).toFixed(2);
        }
        return safeMm.toFixed(1); // Keep 1 decimal for mm
    }, [unit]);

    const formatDate = React.useCallback((dateStr: string, options: { includeYear?: boolean } = {}) => {
        const date = new Date(dateStr);
        const day = date.getDate();
        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        if (unit === "imperial") {
            if (options.includeYear) return `${month}/${day}/${year}`;
            return `${month}/${day}`;
        }
        // Metric
        if (options.includeYear) return `${day}.${month}.${year}`;
        return `${day}.${month}.`;
    }, [unit]);

    const formatTime = React.useCallback((dateInput: string | Date, options: { hourOnly?: boolean } = {}) => {
        const date = new Date(dateInput);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: options.hourOnly ? undefined : '2-digit',
            hour12: unit === "imperial",
            hourCycle: unit === "imperial" ? 'h12' : 'h23'
        });
    }, [unit]);

    const unitLabels = React.useMemo(() => ({
        temperature: unit === "metric" ? "°C" : "°F",
        speed: unit === "metric" ? "m/s" : "mph",
        precip: unit === "metric" ? "mm" : "in",
    }), [unit]);

    const contextValue = React.useMemo(() => ({
        unit,
        toggleUnit,
        getTemperature,
        getSpeed,
        getPrecip,
        formatDate,
        formatTime,
        unitLabels
    }), [unit, getTemperature, getSpeed, getPrecip, formatDate, formatTime, unitLabels]);

    return (
        <UnitContext.Provider value={contextValue}>
            {children}
        </UnitContext.Provider>
    );
};
