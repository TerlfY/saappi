export interface Translation {
    loading: string;
    error: string;
    searchPlaceholder: string;
    favorites: string;
    feelsLike: string;
    wind: string;
    humidity: string;
    precip: string;
    uvIndex: string;
    airQuality: string;
    snowDepth: string;
    snowfall: string;
    today: string;
    tomorrow: string;
    loadingCity: string;
    cityNotFound: string;
    searchFailed: string;
    useCurrentLocation: string;
    switchToLight: string;
    switchToDark: string;
    switchToFahrenheit: string;
    switchToCelsius: string;
    switchToFinnish: string;
    switchToEnglish: string;
    addToFavorites: string;
    removeFromFavorites: string;
    gusts: string;
    weatherDataUnavailable: string;
    hourlyDataUnavailable: string;
    chartUnavailable: string;
    forecastBasedRisk: string;
    forecastBasedRiskNote: string;
    hourlyView: string;
    dailyView: string;
    pressure: string;
    dewPoint: string;
    slipperyWarning: string;
    slipperyDesc: string;
    daylightDuration: string;
    daylightLonger: string;
    daylightShorter: string;
    moonPhase: string;
    moonPhases: {
        newMoon: string;
        waxingCrescent: string;
        firstQuarter: string;
        waxingGibbous: string;
        fullMoon: string;
        waningGibbous: string;
        lastQuarter: string;
        waningCrescent: string;
    };
    pollen: {
        title: string;
        none: string;
        low: string;
        moderate: string;
        high: string;
        veryHigh: string;
        alder: string;
        birch: string;
        grass: string;
        mugwort: string;
        ragweed: string;
    };
    aqi: {
        good: string;
        fair: string;
        moderate: string;
        poor: string;
        veryPoor: string;
        extremelyPoor: string;
    };
    weather: {
        [key: number]: string;
        unknown: string;
    };
}

export const translations: Record<string, Translation> = {
    en: {
        loading: "Loading...",
        error: "Error",
        searchPlaceholder: "Search city...",
        favorites: "Favorites",
        feelsLike: "Feels Like",
        wind: "Wind",
        humidity: "Humidity",
        precip: "Precip",
        uvIndex: "UV Index",
        airQuality: "Air Quality",
        snowDepth: "Snow Depth",
        snowfall: "Snowfall",
        today: "Today",
        tomorrow: "Tomorrow",
        loadingCity: "Loading city...",
        cityNotFound: "City not found.",
        searchFailed: "City search failed. Please try again.",
        useCurrentLocation: "Use Current Location",
        switchToLight: "Switch to Light Mode",
        switchToDark: "Switch to Dark Mode",
        switchToFahrenheit: "Switch to Fahrenheit",
        switchToCelsius: "Switch to Celsius",
        switchToFinnish: "Switch to Finnish",
        switchToEnglish: "Switch to English",
        addToFavorites: "Add to Favorites",
        removeFromFavorites: "Remove from Favorites",
        gusts: "Gusts",
        weatherDataUnavailable: "Weather data is unavailable right now.",
        hourlyDataUnavailable: "Hourly forecast data is unavailable.",
        chartUnavailable: "Chart data is unavailable.",
        forecastBasedRisk: "Forecast-based risk",
        forecastBasedRiskNote: "This is derived from forecast thresholds, not an official warning.",
        hourlyView: "Hourly",
        dailyView: "16-day Forecast",
        pressure: "Pressure",
        dewPoint: "Dew Point",
        slipperyWarning: "Slippery roads / Black ice risk",
        slipperyDesc: "Near-freezing temperatures with moisture or freezing precipitation may cause slippery conditions.",
        daylightDuration: "Daylight",
        daylightLonger: "longer",
        daylightShorter: "shorter",
        moonPhase: "Moon Phase",
        moonPhases: {
            newMoon: "New Moon",
            waxingCrescent: "Waxing Crescent",
            firstQuarter: "First Quarter",
            waxingGibbous: "Waxing Gibbous",
            fullMoon: "Full Moon",
            waningGibbous: "Waning Gibbous",
            lastQuarter: "Last Quarter",
            waningCrescent: "Waning Crescent",
        },
        pollen: {
            title: "Pollen Forecast",
            none: "None detected",
            low: "Low",
            moderate: "Moderate",
            high: "High",
            veryHigh: "Very High",
            alder: "Alder",
            birch: "Birch",
            grass: "Grass",
            mugwort: "Mugwort",
            ragweed: "Ragweed",
        },
        aqi: {
            good: "Good",
            fair: "Fair",
            moderate: "Moderate",
            poor: "Poor",
            veryPoor: "Very Poor",
            extremelyPoor: "Extremely Poor",
        },
        weather: {
            0: "Clear Sky",
            1: "Mainly Clear",
            2: "Partly Cloudy",
            3: "Overcast",
            45: "Fog",
            48: "Depositing Rime Fog",
            51: "Light Drizzle",
            53: "Moderate Drizzle",
            55: "Dense Drizzle",
            56: "Light Freezing Drizzle",
            57: "Dense Freezing Drizzle",
            61: "Slight Rain",
            63: "Moderate Rain",
            65: "Heavy Rain",
            66: "Light Freezing Rain",
            67: "Heavy Freezing Rain",
            71: "Slight Snow Fall",
            73: "Moderate Snow Fall",
            75: "Heavy Snow Fall",
            77: "Snow Grains",
            80: "Slight Rain Showers",
            81: "Moderate Rain Showers",
            82: "Violent Rain Showers",
            85: "Slight Snow Showers",
            86: "Heavy Snow Showers",
            95: "Thunderstorm",
            96: "Thunderstorm with Slight Hail",
            99: "Thunderstorm with Heavy Hail",
            unknown: "Unknown Weather",
        },
    },
    fi: {
        loading: "Ladataan...",
        error: "Virhe",
        searchPlaceholder: "Etsi kaupunkia...",
        favorites: "Suosikit",
        feelsLike: "Tuntuu kuin",
        wind: "Tuuli",
        humidity: "Ilmankosteus",
        precip: "Sademäärä",
        uvIndex: "UV-indeksi",
        airQuality: "Ilmanlaatu",
        snowDepth: "Lumensyvyys",
        snowfall: "Lumisade",
        today: "Tänään",
        tomorrow: "Huomenna",
        loadingCity: "Ladataan kaupunkia...",
        cityNotFound: "Kaupunkia ei löytynyt.",
        searchFailed: "Haku epäonnistui. Yritä uudelleen.",
        useCurrentLocation: "Käytä nykyistä sijaintia",
        switchToLight: "Vaihda vaaleaan tilaan",
        switchToDark: "Vaihda tummaan tilaan",
        switchToFahrenheit: "Vaihda Fahrenheitiin",
        switchToCelsius: "Vaihda Celsiukseen",
        switchToFinnish: "Vaihda suomeen",
        switchToEnglish: "Vaihda englantiin",
        addToFavorites: "Lisää suosikkeihin",
        removeFromFavorites: "Poista suosikeista",
        gusts: "Puuskat",
        weatherDataUnavailable: "Säätietoja ei ole juuri nyt saatavilla.",
        hourlyDataUnavailable: "Tuntiennusteen tietoja ei ole saatavilla.",
        chartUnavailable: "Kaavion tiedot eivät ole saatavilla.",
        forecastBasedRisk: "Ennusteeseen perustuva riski",
        forecastBasedRiskNote: "Tämä on johdettu ennustekynnyksistä, ei virallinen varoitus.",
        hourlyView: "Tunnit",
        dailyView: "16 vrk Päiväennuste",
        pressure: "Ilmanpaine",
        dewPoint: "Kastepiste",
        slipperyWarning: "Liukas ajokeli / mustan jään riski",
        slipperyDesc: "Lämpötilan, kosteuden tai jäätävän sateen yhdistelmä voi aiheuttaa teiden ja jalkakäytävien liukkautta.",
        daylightDuration: "Päivän pituus",
        daylightLonger: "valoisampaa",
        daylightShorter: "lyhyempi",
        moonPhase: "Kuun vaihe",
        moonPhases: {
            newMoon: "Uusikuu",
            waxingCrescent: "Kasvava sirppi",
            firstQuarter: "Ensimmäinen neljännes",
            waxingGibbous: "Kasvava kupera",
            fullMoon: "Täysikuu",
            waningGibbous: "Vähenevä kupera",
            lastQuarter: "Viimeinen neljännes",
            waningCrescent: "Vähenevä sirppi",
        },
        pollen: {
            title: "Siitepölyennuste",
            none: "Ei havaittu",
            low: "Matala",
            moderate: "Kohtalainen",
            high: "Korkea",
            veryHigh: "Erittäin korkea",
            alder: "Leppä",
            birch: "Koivu",
            grass: "Heinä",
            mugwort: "Pujo",
            ragweed: "Tuoksukki",
        },
        aqi: {
            good: "Hyvä",
            fair: "Kohtalainen",
            moderate: "Keskinkertainen",
            poor: "Huono",
            veryPoor: "Erittäin huono",
            extremelyPoor: "Vaarallinen",
        },
        weather: {
            0: "Selkeää",
            1: "Enimmäkseen selkeää",
            2: "Puolipilvistä",
            3: "Pilvistä",
            45: "Sumua",
            48: "Huurteista sumua",
            51: "Kevyttä tihkusadetta",
            53: "Kohtalaista tihkusadetta",
            55: "Tiheää tihkusadetta",
            56: "Kevyttä jäätävää tihkua",
            57: "Tiheää jäätävää tihkua",
            61: "Vähäistä sadetta",
            63: "Kohtalaista sadetta",
            65: "Rankkasadetta",
            66: "Kevyttä jäätävää sadetta",
            67: "Rankkaa jäätävää sadetta",
            71: "Vähäistä lumisadetta",
            73: "Kohtalaista lumisadetta",
            75: "Rankkaa lumisadetta",
            77: "Lumijyväsiä",
            80: "Heikkoja sadekuuroja",
            81: "Kohtalaisia sadekuuroja",
            82: "Rankkoja sadekuuroja",
            85: "Heikkoja lumikuuroja",
            86: "Rankkoja lumikuuroja",
            95: "Ukkosta",
            96: "Ukkosta ja vähäistä raetta",
            99: "Ukkosta ja rankkaa raetta",
            unknown: "Tuntematon sää",
        },
    },
};
