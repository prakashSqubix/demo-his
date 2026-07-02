import { ReactNode, useEffect, useState } from 'react';
import logoImage from '@/assets/logo.svg';
import { useRuntimePerformance } from '@/hooks/useRuntimePerformance';

export interface AuthHeroSlide {
  description: string;
  icon?: ReactNode;
  image: string;
  title: string;
}

interface AuthHeroPanelProps {
  slides: AuthHeroSlide[];
}

export function AuthHeroPanel({ slides }: AuthHeroPanelProps) {
  const { prefersLiteMode } = useRuntimePerformance();
  const [current, setCurrent] = useState(0);
  const activeIndex = prefersLiteMode ? 0 : current;
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (prefersLiteMode || slides.length < 2) {
      setCurrent(0);
      return;
    }

    const intervalId = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [prefersLiteMode, slides.length]);

  useEffect(() => {
    if (prefersLiteMode || slides.length < 2) {
      return;
    }

    const nextImage = new Image();
    nextImage.decoding = 'async';
    nextImage.src = slides[(activeIndex + 1) % slides.length].image;
  }, [activeIndex, prefersLiteMode, slides]);

  return (
    <div className="hidden lg:block relative h-full overflow-hidden bg-zinc-900 border-r border-zinc-800">
      <div className="absolute top-12 left-12 z-20 flex items-center gap-3">
        <div className="bg-white/10 p-2 rounded-lg backdrop-blur-md shadow-inner border border-white/10">
          <img src={logoImage} alt="Logo" className="h-8 w-8" />
        </div>
        <span className="text-xl font-bold tracking-wide text-white drop-shadow-md">SQUMED</span>
      </div>

      <div className="absolute inset-0 z-0 h-full w-full">
        <img
          src={activeSlide.image}
          alt={activeSlide.title}
          className="h-full w-full object-cover"
          decoding="async"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-teal-950/95 via-teal-900/60 to-black/30 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-16 sm:px-24">
        {activeSlide.icon ? (
          <div className="bg-white/5 p-6 rounded-2xl backdrop-blur-sm border border-white/10 mb-8 shadow-2xl ring-1 ring-white/10">
            {activeSlide.icon}
          </div>
        ) : null}

        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white tracking-tight drop-shadow-xl max-w-4xl">
          {activeSlide.title}
        </h2>
        <p className="text-zinc-200 text-lg md:text-xl leading-relaxed font-light max-w-2xl drop-shadow-md opacity-90">
          {activeSlide.description}
        </p>
      </div>

      {slides.length > 1 ? (
        <div className="absolute bottom-12 left-0 right-0 z-20 flex justify-center gap-3">
          {slides.map((slide, index) => (
            <button
              key={slide.title}
              onClick={() => setCurrent(index)}
              className={`h-1.5 rounded-full transition-all duration-300 backdrop-blur-sm ${activeIndex === index ? 'w-10 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'w-2 bg-white/40 hover:bg-white/60'}`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      ) : null}

      {prefersLiteMode ? (
        <div className="absolute bottom-12 left-0 right-0 z-20 text-center text-xs uppercase tracking-[0.2em] text-white/60">
          Lite mode
        </div>
      ) : null}

      <div className="absolute bottom-6 right-12 z-20 text-xs text-white/50 font-medium tracking-wider uppercase">
        © {new Date().getFullYear()} Squbix Digital
      </div>
    </div>
  );
}
