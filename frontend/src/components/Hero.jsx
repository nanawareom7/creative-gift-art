import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/services/api";

import websiteCoverVideo from "@/assets/webiste-cover.webm";
import heroImg from "@/assets/hero-invitation.webp";
import slide1 from "@/assets/hero-slide-1.webp";
import slide2 from "@/assets/hero-slide-2.webp";
import slide3 from "@/assets/hero-slide-3.webp";

// Slide 0 = video
// Slides 1–4 = images
const SLIDES = [
  { type: "video" },
  { type: "image", id: 1, image: heroImg },
  { type: "image", id: 2, image: slide3 },
  { type: "image", id: 3, image: slide2 },
  { type: "image", id: 4, image: slide1 },
];

export default function Hero() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const timerRef = useRef(null);
  const videoRef = useRef(null);

  const next = useCallback(() => {
    setCurrent((c) => (c + 1) % SLIDES.length);
  }, []);

  const prev = useCallback(() => {
    setCurrent((c) => (c - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  // Auto advance every 5 seconds
  useEffect(() => {
    if (paused) return;

    timerRef.current = setInterval(next, 5000);

    return () => clearInterval(timerRef.current);
  }, [next, paused]);

  // Play / pause video depending on active slide
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (current === 0) {
      video.play().catch(() => { });
    } else {
      video.pause();
    }
  }, [current]);

  return (
    <section
      className="hero-section relative w-full overflow-hidden bg-background"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* =========================================================
          HERO VIDEO — visible from the first slide, with poster.

          preload="metadata" + autoPlay: the browser starts downloading
          immediately. The poster attribute shows the poster image until
          the first frame is ready, then replaces it seamlessly. No
          opacity:0 deferral — the video is always visible on slide 0.

          The static <img> in index.html (#root) paints the poster before
          JS executes. When React mounts, this <video> replaces it with the
          same poster (via the poster attribute) and begins playback.

          Mobile  : object-contain
          Desktop : object-cover
          ========================================================= */}
      <video
        ref={videoRef}
        src={websiteCoverVideo}
        poster="/hero-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-contain sm:object-cover object-center transition-opacity duration-[1100ms]"
        style={{
          opacity: current === 0 ? 1 : 0,
        }}
        aria-hidden="true"
      />

      {/* =========================================================
          HERO IMAGE SLIDES
          
          Mobile  : object-contain
          Desktop : object-cover
          ========================================================= */}
      <AnimatePresence mode="sync" initial={false}>
        {SLIDES[current].type === "image" && (
          <motion.img
            key={SLIDES[current].id}
            src={SLIDES[current].image}
            alt="Creative Gift Art luxury invitations"
            className="absolute inset-0 w-full h-full object-contain sm:object-cover object-center"
            loading="eager"
            decoding="sync"
            initial={{
              opacity: 0,
              scale: 1.02,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 1.1,
              ease: "easeInOut",
            }}
          />
        )}
      </AnimatePresence>

      {/* =========================================================
          DESKTOP HERO CONTENT (lg and above)
          
          Position:
          - Horizontally centered (left: 50%, translateX(-50%))
          - Vertically positioned in lower-middle portion (top: ~70%)
          - Heading = 1 single line (whitespace-nowrap)
          - Subtitle = 1 single line (whitespace-nowrap)
          - Buttons directly below subtitle
          ========================================================= */}
      <div className="hidden lg:block absolute left-1/2 top-[70%] -translate-x-1/2 -translate-y-1/2 z-[5] w-max max-w-[95vw] px-4 text-center pointer-events-none">
        <div className="pointer-events-auto flex flex-col items-center justify-center">

          {/* Main Heading — MUST BE 1 SINGLE LINE */}
          <motion.h1
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.75,
              delay: 0.1,
            }}
            className="font-serif whitespace-nowrap text-white"
            style={{
              fontSize: "clamp(24px, 3.1vw, 50px)",
              lineHeight: 1.15,
              textShadow: "0 2px 16px rgba(0, 0, 0, 0.85), 0 4px 32px rgba(0, 0, 0, 0.65)",
            }}
          >
            Every Celebration{" "}
            <span className="italic font-display text-white">
              Begins
            </span>{" "}
            with an Invitation.
          </motion.h1>

          {/* Subtitle — MUST BE 1 SINGLE LINE */}
          <motion.p
            initial={{
              opacity: 0,
              y: 16,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.7,
              delay: 0.22,
            }}
            className="mt-3.5 whitespace-nowrap text-white"
            style={{
              fontSize: "clamp(12px, 1.1vw, 18px)",
              textShadow: "0 2px 14px rgba(0, 0, 0, 0.85), 0 3px 20px rgba(0, 0, 0, 0.6)",
            }}
          >
            Beautifully crafted digital and printed invitation for every precious moment.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{
              opacity: 0,
              y: 12,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.65,
              delay: 0.35,
            }}
            className="mt-6 flex flex-wrap gap-3 justify-center items-center"
          >
            {/* Explore Collections */}
            <Button
              asChild
              size="lg"
              className="rounded-full h-11 px-7 text-sm font-medium"
              style={{
                background:
                  "linear-gradient(135deg, #c9a227 0%, #e8c97d 60%, #c9a227 100%)",
                color: "#1a0e00",
                border: "none",
                boxShadow:
                  "0 4px 20px rgba(201,162,39,0.35)",
              }}
            >
              <Link to="/collection/all">
                Explore Collections
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>

            {/* WhatsApp */}
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full h-11 px-7 text-sm font-semibold text-white transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #075B2B 0%, #003B19 100%)",
                border: "1px solid rgba(255,255,255,0.18)",
                boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "linear-gradient(135deg, #0a7336 0%, #064d22 100%)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "linear-gradient(135deg, #075B2B 0%, #003B19 100%)";
              }}
            >
              {/* Official WhatsApp logo SVG */}
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="white"
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp
            </a>
          </motion.div>
        </div>
      </div>

      {/* =========================================================
          DESKTOP PREVIOUS BUTTON
          ========================================================= */}
      <button
        onClick={prev}
        aria-label="Previous slide"
        className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full items-center justify-center transition-all duration-200 hover:scale-110"
        style={{
          background: "rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.2)",
          backdropFilter: "blur(6px)",
        }}
      >
        <ChevronLeft className="h-4 w-4 text-white" />
      </button>

      {/* =========================================================
          DESKTOP NEXT BUTTON
          ========================================================= */}
      <button
        onClick={next}
        aria-label="Next slide"
        className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full items-center justify-center transition-all duration-200 hover:scale-110"
        style={{
          background: "rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.2)",
          backdropFilter: "blur(6px)",
        }}
      >
        <ChevronRight className="h-4 w-4 text-white" />
      </button>

      {/* =========================================================
          MOBILE PREVIOUS BUTTON
          ========================================================= */}
      <button
        onClick={prev}
        aria-label="Previous slide"
        className="sm:hidden absolute left-2.5 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full flex items-center justify-center"
        style={{
          background: "rgba(0,0,0,0.28)",
          border: "1px solid rgba(255,255,255,0.18)",
          backdropFilter: "blur(4px)",
        }}
      >
        <ChevronLeft className="h-3.5 w-3.5 text-white" />
      </button>

      {/* =========================================================
          MOBILE NEXT BUTTON
          ========================================================= */}
      <button
        onClick={next}
        aria-label="Next slide"
        className="sm:hidden absolute right-2.5 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full flex items-center justify-center"
        style={{
          background: "rgba(0,0,0,0.28)",
          border: "1px solid rgba(255,255,255,0.18)",
          backdropFilter: "blur(4px)",
        }}
      >
        <ChevronRight className="h-3.5 w-3.5 text-white" />
      </button>

      {/* =========================================================
          SLIDE DOTS
          ========================================================= */}
      <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 sm:gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Go to slide ${i + 1}`}
            className="transition-all duration-300"
            style={{
              width: i === current ? "20px" : "6px",
              height: "6px",
              borderRadius: "9999px",
              background:
                i === current
                  ? "linear-gradient(135deg, #e8c97d, #c9a227)"
                  : "rgba(255,255,255,0.45)",
              border: "none",
              cursor: "pointer",
              boxShadow:
                i === current
                  ? "0 0 8px rgba(201,162,39,0.6)"
                  : "none",
            }}
          />
        ))}
      </div>
    </section>
  );
}