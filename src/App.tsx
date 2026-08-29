import React, { lazy, Suspense, useMemo, useEffect, useState } from "react";
import HourlyForecast from "./HourlyForecast";
import CurrentWeather from "./CurrentWeather";
import { useDarkMode } from "./DarkModeContext";
import useWeatherData from "./useWeatherData";
import "./App.css";
import useGeolocation from "./useGeolocation";
import useReverseGeocode from "./useReverseGeocode";
import useCitySearch from "./useCitySearch";
import { getCurrentHourData } from "./utils";
import useFavorites from "./useFavorites";
import useTimezone from "./useTimezone";
import BackgroundManager from "./BackgroundManager";
import SearchBar from "./SearchBar";
import WeatherEffects from "./WeatherEffects";
import WeatherAlerts from "./WeatherAlerts";
import useWeatherAlerts from "./useWeatherAlerts";
import { UnitProvider, useUnits } from "./UnitContext";
import { LanguageProvider, useLanguage } from "./LanguageContext";
import { Location } from "./types";

const TemperatureChart = lazy(() => import("./TemperatureChart"));
const WebcamFeed = lazy(() => import("./WebcamFeed"));
const WeatherRadar = lazy(() => import("./WeatherRadar"));

function AppContent() {
    const { darkMode, toggleDarkMode } = useDarkMode();
    const { unit, toggleUnit } = useUnits();
    const { language, toggleLanguage, t } = useLanguage();

    // Custom Hooks
    const { currentLocation } = useGeolocation();
    const { cityName: reverseGeocodedCityName } = useReverseGeocode(currentLocation);
    const { favorites, isFavorite, addFavorite, removeFavorite } = useFavorites();

    const {
        searchCity,
        searchedLocation,
        setSearchedLocation,
        searchError,
        showSuggestions,
        searchResults,
        searchLoading,
        handleSuggestionClick,
        handleSearchInputChange,
        handleKeyDown,
        highlightedIndex,
    } = useCitySearch();

    // Determine the location to use for weather fetching
    const locationToFetch: Location | null = useMemo(() => {
        if (searchedLocation) {
            const hasValidCoords =
                Number.isFinite(searchedLocation.latitude) &&
                Number.isFinite(searchedLocation.longitude);
            return hasValidCoords ? searchedLocation : currentLocation;
        }
        return currentLocation;
    }, [searchedLocation, currentLocation]);

    const { timezone } = useTimezone(locationToFetch);

    // Fetch Forecast Data (Hourly & Daily)
    const forecastParams = useMemo(
        () => ({
            location: locationToFetch
                ? `${locationToFetch.latitude},${locationToFetch.longitude}`
                : undefined,
        }),
        [locationToFetch]
    );

    const {
        data: forecastData,
        loading: forecastLoading,
        error: forecastError,
    } = useWeatherData("forecast", forecastParams);

    // Fetch weather alerts
    const { alerts: weatherAlerts } = useWeatherAlerts(locationToFetch);

    const [selectedDate, setSelectedDate] = useState<string>("");
    const [showAllDays, setShowAllDays] = useState(false);

    // Initialize selectedDate when data loads
    useEffect(() => {
        if (forecastData?.timelines?.hourly && forecastData.timelines.hourly.length > 0 && !selectedDate) {
            const firstDate = forecastData.timelines.hourly[0].time.slice(0, 10);
            setSelectedDate(firstDate);
        }
    }, [forecastData, selectedDate]);

    // Filter chart data based on selected date or show all
    const chartData = useMemo(() => {
        if (!forecastData?.timelines?.hourly) return [];

        if (showAllDays) {
            return forecastData.timelines.hourly.filter((_, i) => i % 2 === 0);
        }

        if (!selectedDate) return [];
        return forecastData.timelines.hourly.filter(hour => hour.time.startsWith(selectedDate));
    }, [forecastData, selectedDate, showAllDays]);

    const handleSearch = (e: React.FormEvent) => {
        if (e) e.preventDefault();
    };

    const displayCityName =
        searchedLocation?.name || reverseGeocodedCityName || t("loadingCity") || "";
    const favoriteCandidate = locationToFetch
        ? { ...locationToFetch, name: displayCityName }
        : null;

    useEffect(() => {
        if (darkMode) {
            document.body.classList.add("body-dark-mode");
        } else {
            document.body.classList.remove("body-dark-mode");
        }
        return () => {
            document.body.classList.remove("body-dark-mode");
        };
    }, [darkMode]);

    // Determine current weather code and isDay for BackgroundManager
    const currentHourData = getCurrentHourData(forecastData?.timelines?.hourly || null, timezone || "UTC");
    const currentWeather = currentHourData?.values;
    const isDay = currentWeather?.isDay !== undefined ? currentWeather.isDay : 1;

    // Memoize data extraction to ensure stable references for HourlyForecast
    const hourlyData = useMemo(() => forecastData?.timelines?.hourly || [], [forecastData]);
    const dailyData = useMemo(() => forecastData?.timelines?.daily || [], [forecastData]);

    const chartElement = useMemo(() => {
        if (!forecastLoading && !forecastError && forecastData?.timelines?.hourly) {
            return (
                <Suspense fallback={
                    <div className="flex justify-center items-center py-6">
                        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin opacity-50" />
                    </div>
                }>
                    <TemperatureChart
                        data={chartData}
                        darkMode={darkMode}
                        timezone={timezone || "UTC"}
                        showAllDays={showAllDays}
                        onToggleShowAllDays={() => setShowAllDays(!showAllDays)}
                    />
                </Suspense>
            );
        }
        return null;
    }, [forecastLoading, forecastError, forecastData, chartData, darkMode, timezone, showAllDays]);

    return (
        <div className="max-w-6xl mx-auto text-center px-3 py-4 sm:p-6 min-h-screen">
            <BackgroundManager weatherCode={currentWeather?.weatherCode} isDay={isDay} />
            <WeatherEffects weatherCode={currentWeather?.weatherCode} />

            {/* Header / Navbar */}
            <header className="transition-navbar mb-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-3 navbar-content">
                    {/* Brand and Unit / Language / Theme Toggles */}
                    <div className="flex items-center justify-between w-full md:w-auto brand-and-toggles gap-4">
                        <h1 className="text-3xl font-extrabold tracking-tight m-0">Sääppi</h1>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={toggleUnit}
                                className="px-3 py-1 rounded-full text-xs font-bold transition-all duration-200"
                                style={{
                                    backdropFilter: "blur(5px)",
                                    backgroundColor: "rgba(255,255,255,0.15)",
                                    border: "1px solid rgba(255,255,255,0.2)",
                                    color: darkMode ? "white" : "black"
                                }}
                                title={unit === "metric" ? t("switchToFahrenheit") : t("switchToCelsius")}
                            >
                                {unit === "metric" ? "°C" : "°F"}
                            </button>

                            <button
                                type="button"
                                onClick={toggleLanguage}
                                className="px-3 py-1 rounded-full text-xs font-bold transition-all duration-200"
                                style={{
                                    backdropFilter: "blur(5px)",
                                    backgroundColor: "rgba(255,255,255,0.15)",
                                    border: "1px solid rgba(255,255,255,0.2)",
                                    color: darkMode ? "white" : "black"
                                }}
                                title={language === "en" ? t("switchToFinnish") : t("switchToEnglish")}
                            >
                                {language === "en" ? "FI" : "EN"}
                            </button>

                            <button
                                type="button"
                                onClick={toggleDarkMode}
                                className="px-3 py-1 rounded-full text-xs font-bold transition-all duration-200"
                                style={{
                                    backdropFilter: "blur(5px)",
                                    backgroundColor: "rgba(255,255,255,0.15)",
                                    border: "1px solid rgba(255,255,255,0.2)",
                                    color: darkMode ? "white" : "black"
                                }}
                                title={darkMode ? t("switchToLight") : t("switchToDark")}
                            >
                                {darkMode ? "☀️" : "🌙"}
                            </button>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="search-container w-full md:flex-1 md:max-w-md">
                        <SearchBar
                            value={searchCity}
                            onChange={handleSearchInputChange}
                            onSubmit={handleSearch}
                            onClear={() => handleSearchInputChange({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>)}
                            suggestions={searchResults || []}
                            onSuggestionClick={handleSuggestionClick}
                            loading={searchLoading}
                            error={searchError}
                            highlightedIndex={highlightedIndex}
                            onKeyDown={(e) => {
                                handleKeyDown(e, favorites);
                            }}
                            showSuggestions={showSuggestions}
                            favorites={favorites}
                            onFavoriteSelect={(fav) => {
                                setSearchedLocation(fav);
                                handleSearchInputChange({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>);
                            }}
                        />
                    </div>
                </div>
            </header>

            {/* Display general forecast error if it occurs */}
            {forecastError && (
                <div className="p-4 mb-4 rounded-xl text-left bg-red-500/15 border border-red-500/30 backdrop-blur-md">
                    <div className="font-bold text-red-500 mb-1">{t("errorLoadingData")}</div>
                    <div className="text-sm opacity-90">{forecastError.message || t("unknownError")}</div>
                </div>
            )}

            {/* Weather Alerts */}
            <WeatherAlerts alerts={weatherAlerts} timezone={timezone || "UTC"} />

            {/* Main Dashboard Layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-2 main-layout-row">
                {/* Left Column: Current Weather & Webcam Feed */}
                <div className="md:col-span-4 flex flex-col gap-4">
                    <div id="current-section">
                        <CurrentWeather
                            weatherData={currentHourData ? { values: currentHourData.values } : null}
                            dailyValues={forecastData?.timelines?.daily?.[0]?.values || null}
                            loading={forecastLoading}
                            error={forecastError}
                            cityName={displayCityName}
                            location={locationToFetch}
                            timezone={timezone || "UTC"}
                            darkMode={darkMode}
                            onLocationReset={() => {
                                setSearchedLocation(null);
                                handleSearchInputChange({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>);
                            }}
                            isFavorite={isFavorite(favoriteCandidate)}
                            onToggleFavorite={() => {
                                if (favoriteCandidate) {
                                    if (isFavorite(favoriteCandidate)) {
                                        removeFavorite(favoriteCandidate);
                                    } else {
                                        addFavorite(favoriteCandidate);
                                    }
                                }
                            }}
                        />
                    </div>

                    {/* Webcam Feed */}
                    <Suspense fallback={
                        <div className="flex justify-center items-center py-6">
                            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin opacity-50" />
                        </div>
                    }>
                        <WebcamFeed location={locationToFetch} darkMode={darkMode} timezone={timezone || "UTC"} />
                    </Suspense>
                </div>

                {/* Right Column: Hourly / 16-Day Forecast, Custom Weather Chart & Radar */}
                <div className="md:col-span-8 flex flex-col gap-4">
                    <div id="hourly-section">
                        <HourlyForecast
                            hourlyData={hourlyData}
                            dailyData={dailyData}
                            loading={forecastLoading}
                            error={forecastError}
                            timezone={timezone || "UTC"}
                            darkMode={darkMode}
                            activeDate={selectedDate}
                            onDateChange={setSelectedDate}
                            chart={chartElement}
                        />
                    </div>

                    {/* Weather Radar */}
                    <div id="radar-section">
                        <Suspense fallback={
                            <div className="flex justify-center items-center py-6">
                                <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin opacity-50" />
                            </div>
                        }>
                            <WeatherRadar location={locationToFetch} />
                        </Suspense>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="mt-8 mb-4 opacity-75 text-xs">
                <p>TerlfY is the Proud Dad of Sääppi</p>
            </footer>
        </div>
    );
}

function App() {
    return (
        <UnitProvider>
            <LanguageProvider>
                <AppContent />
            </LanguageProvider>
        </UnitProvider>
    );
}

export default App;
