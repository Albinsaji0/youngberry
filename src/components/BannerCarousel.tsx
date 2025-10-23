import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const banners = [
  {
    id: 1,
    title: "Welcome to UniDeals!",
    subtitle: "Save up to 70% on your favorite brands",
    gradient: "from-purple-500 to-pink-500",
  },
  {
    id: 2,
    title: "Student Exclusive",
    subtitle: "New deals added daily just for you",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: 3,
    title: "BoostJet Premium",
    subtitle: "Top deals from premium merchants",
    gradient: "from-orange-500 to-yellow-500",
  },
  {
    id: 4,
    title: "Shop Local",
    subtitle: "Support businesses near your campus",
    gradient: "from-green-500 to-emerald-500",
  },
];

const BannerCarousel = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const next = () => setCurrent((prev) => (prev + 1) % banners.length);
  const prev = () => setCurrent((curr) => (curr - 1 + banners.length) % banners.length);

  return (
    <div className="relative w-full px-4 py-6">
      <div className="relative overflow-hidden rounded-2xl h-48">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={cn(
              "absolute inset-0 transition-all duration-500 ease-in-out",
              index === current
                ? "opacity-100 translate-x-0"
                : index < current
                ? "opacity-0 -translate-x-full"
                : "opacity-0 translate-x-full"
            )}
          >
            <div
              className={cn(
                "w-full h-full bg-gradient-to-r flex items-center justify-center text-white p-8",
                banner.gradient
              )}
            >
              <div className="text-center">
                <h2 className="text-3xl font-bold mb-2">{banner.title}</h2>
                <p className="text-lg opacity-90">{banner.subtitle}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={prev}
        className="absolute left-6 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-foreground p-2 rounded-full shadow-lg transition-all"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        onClick={next}
        className="absolute right-6 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-foreground p-2 rounded-full shadow-lg transition-all"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      <div className="flex justify-center gap-2 mt-4">
        {banners.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={cn(
              "w-2 h-2 rounded-full transition-all duration-300",
              index === current ? "bg-primary w-6" : "bg-muted"
            )}
          />
        ))}
      </div>
    </div>
  );
};

export default BannerCarousel;
