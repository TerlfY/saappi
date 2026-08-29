import React from "react";

interface SkeletonWeatherProps {
    type?: "current" | "hourly";
}

const SkeletonWeather: React.FC<SkeletonWeatherProps> = ({ type = "current" }) => {
    if (type === "current") {
        return (
            <div className="flex flex-col items-center animate-pulse py-8">
                <div className="h-8 w-48 bg-white/20 rounded-lg mb-6" />
                <div className="w-28 h-28 bg-white/20 rounded-full mb-6" />
                <div className="h-10 w-32 bg-white/20 rounded-lg mb-8" />
                <div className="w-full grid grid-cols-2 gap-3 mt-4">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="h-16 bg-white/10 rounded-xl" />
                    ))}
                </div>
            </div>
        );
    }

    if (type === "hourly") {
        return (
            <div className="flex justify-between gap-3 animate-pulse overflow-hidden py-4">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div key={idx} className="flex flex-col items-center gap-2 flex-1">
                        <div className="h-4 w-10 bg-white/20 rounded" />
                        <div className="w-8 h-8 bg-white/20 rounded-full my-1" />
                        <div className="h-4 w-8 bg-white/20 rounded" />
                    </div>
                ))}
            </div>
        );
    }

    return null;
};

export default SkeletonWeather;
