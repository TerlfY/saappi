import React from "react";
import useWebcams from "./useWebcams";
import { Location } from "./types";

interface WebcamFeedProps {
    location: Location | null;
    darkMode: boolean;
    timezone: string;
}

const WebcamFeed: React.FC<WebcamFeedProps> = ({ location, darkMode, timezone }) => {
    const { data: webcams, isLoading, error } = useWebcams(location);
    const [currentIndex, setCurrentIndex] = React.useState(0);
    const apiKeyMissing = !import.meta.env.VITE_WINDY_API_KEY;

    // Reset index when location changes
    React.useEffect(() => {
        setCurrentIndex(0);
    }, [location]);

    if (apiKeyMissing) return null;

    if (isLoading) {
        return (
            <div id="webcam-section" className="mb-4 flex justify-center items-center rounded-xl" style={{ minHeight: "200px" }}>
                <div className="w-8 h-8 border-3 border-current border-t-transparent rounded-full animate-spin opacity-50" />
            </div>
        );
    }

    if (error || !webcams || webcams.length === 0) {
        return null;
    }

    const currentWebcam = webcams[currentIndex];
    const hasMultiple = webcams.length > 1;

    const handleNext = () => {
        setCurrentIndex((prev) => (prev + 1) % webcams.length);
    };

    const handlePrev = () => {
        setCurrentIndex((prev) => (prev - 1 + webcams.length) % webcams.length);
    };

    return (
        <div id="webcam-section" className={`mb-4 rounded-xl overflow-hidden ${darkMode ? "dark-mode" : ""}`}>
            <div className="relative">
                <img
                    src={currentWebcam.images.current.preview}
                    alt={currentWebcam.title}
                    style={{ minHeight: "200px", width: "100%", objectFit: "cover" }}
                />

                <span
                    className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-xs font-bold bg-red-600 text-white z-10"
                    style={{ animation: "pulse 2s infinite" }}
                >
                    LIVE
                </span>

                {/* Navigation Controls */}
                {hasMultiple && (
                    <>
                        <button
                            onClick={handlePrev}
                            className="webcam-nav-btn prev"
                            style={{ left: "10px" }}
                            aria-label="Previous webcam"
                        >
                            &#10094;
                        </button>
                        <button
                            onClick={handleNext}
                            className="webcam-nav-btn next"
                            style={{ right: "10px" }}
                            aria-label="Next webcam"
                        >
                            &#10095;
                        </button>
                        <span
                            className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-xs font-medium bg-black/70 text-white z-10"
                        >
                            {currentIndex + 1} / {webcams.length}
                        </span>
                    </>
                )}

                <div
                    className="absolute bottom-0 left-0 right-0 bg-black/60 text-white p-2 text-xs z-10"
                >
                    <div className="truncate font-bold">{currentWebcam.title}</div>
                    <div className="flex justify-between items-center opacity-90 mt-0.5">
                        <span>
                            {currentWebcam.location.city}, {currentWebcam.location.country}
                        </span>
                        <span className="text-[11px] opacity-75">
                            {new Date(currentWebcam.lastUpdatedOn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: timezone })}
                        </span>
                    </div>
                </div>
            </div>
            <div className="text-right p-1.5 text-xs opacity-70">
                Powered by <a href="https://www.windy.com/" target="_blank" rel="noopener noreferrer" style={{ color: "inherit" }}>Windy.com</a>
            </div>
        </div>
    );
};

export default WebcamFeed;
