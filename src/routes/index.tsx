import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { flushSync } from "react-dom";
import { DATA } from "../data";
import { DitherDeathStar } from "@/components/dithercn/dither-death-star";
import { DitherStars } from "@/components/dithercn/dither-stars";
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from "@/components/liquid-glass/glass-accordion";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassSlideToConfirm } from "@/components/liquid-glass/glass-slide-to-confirm";
import { pullPage, sweepFrom, sweepPage } from "@/components/liquid-glass/glass-sweep";

export const Route = createFileRoute("/")({
  component: Home,
});

// The 0..1 fade curve used to soften the dimming floor between narrow
// (phone) and wide (desktop) reading columns.
const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

const nameStyle = {
  fontFamily: "'VT323', monospace",
  textShadow: "0 2px 18px rgba(0,0,0,0.9)",
};

function NameHeading({ name }: { name: string }) {
  return (
    <h1
      className="text-3xl font-normal tracking-wide flex items-end gap-3 leading-none"
      style={nameStyle}
    >
      <span>{name}</span> <span className="text-[0.8em] mb-1">█</span>
    </h1>
  );
}

function Home() {
  const [displayedName, setDisplayedName] = useState("");
  const fullName = DATA.name;

  // The landing gate: the normal page only appears once a visitor has slid
  // all the way to learn more about us.
  const [revealed, setRevealed] = useState(false);

  // Slide to Confirm -> Sweep: let the confirmation animation run for a
  // moment, then turn the whole page behind a wave of colour.
  const slideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const control = slideRef.current?.querySelector('[role="slider"]');
    if (control) return pullPage(control);
  }, []);

  const open = () => {
    const work = new Promise((done) => setTimeout(done, 1200));
    const change = () => {
      flushSync(() => setRevealed(true));
    };
    const control = slideRef.current?.querySelector('[role="slider"]');
    if (!control || !sweepPage({ ...sweepFrom(control, "center"), work, change })) {
      void work.then(change);
    }
    return work;
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    // Wait a brief moment for the container's fade-up animation to run
    const timeout = setTimeout(() => {
      let i = 0;
      interval = setInterval(() => {
        if (i <= fullName.length) {
          setDisplayedName(fullName.slice(0, i));
          i++;
        } else {
          clearInterval(interval);
        }
      }, 100);
    }, 500);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [fullName]);

  // Flight-deck measurements: the sky canvas spans the whole document, so
  // the dogfight needs the reading column (to fade out behind text) and
  // the document size (to keep ship size steady in CSS pixels).
  const skyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState({
    pxScale: 1 / 900,
    shipSize: 40,
    band: [0.16, 0.84] as [number, number],
    dimFloor: 0.3,
  });

  useEffect(() => {
    const update = () => {
      const sky = skyRef.current;
      if (!sky) {
        return;
      }
      const width = sky.clientWidth || document.documentElement.clientWidth;
      const height = Math.max(1, sky.clientHeight || 900);
      const shipSize = Math.min(64, Math.max(28, width * 0.042));
      let band: [number, number] = [0.16, 0.84];
      const content = contentRef.current;
      if (content) {
        const rect = content.getBoundingClientRect();
        const pad = 28;
        band = [
          Math.max(0, (rect.left - pad) / width),
          Math.min(1, (rect.right + pad) / width),
        ];
      }
      // Wide screens leave real margins, so ships can dim hard behind the
      // column; phones are mostly column, so dim gently to stay visible.
      const dimFloor = 0.3 + 0.25 * smooth01((band[1] - band[0] - 0.55) / 0.3);
      setFlight((prev) =>
        prev.pxScale === 1 / height &&
        prev.shipSize === shipSize &&
        prev.band[0] === band[0] &&
        prev.band[1] === band[1] &&
        prev.dimFloor === dimFloor
          ? prev
          : { pxScale: 1 / height, shipSize, band, dimFloor }
      );
    };
    update();
    const observer = new ResizeObserver(update);
    if (skyRef.current) {
      observer.observe(skyRef.current);
    }
    if (contentRef.current) {
      observer.observe(contentRef.current);
    }
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-white flex justify-center p-6 pt-14 md:pt-20 font-mono">
      <div
        ref={skyRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <DitherStars
          className="absolute inset-0"
          uniforms={{
            pxScale: flight.pxScale,
            shipSize: flight.shipSize,
            contentBand: flight.band,
            dimFloor: flight.dimFloor,
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[min(52vh,480px)] overflow-hidden"
      >
        <DitherDeathStar className="absolute inset-0" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(480px 190px at 49% 33%, rgba(0,0,0,0.74) 0%, rgba(0,0,0,0.38) 62%, transparent 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

        <div
          ref={contentRef}
          className="relative z-10 w-full max-w-xl flex flex-col gap-12 animate-fade-up pb-20"
        >
          {!revealed ? (
            /* Landing: name + slider; slide all the way to reveal the page. */
            <section
              aria-label="Landing"
              className="flex min-h-[70vh] flex-col items-center justify-center gap-10 text-center"
            >
              <header className="flex flex-col items-center gap-4">
                <NameHeading name={displayedName} />
              </header>

              <div ref={slideRef} data-sweep-keep="" className="w-full max-w-sm">
                <GlassSlideToConfirm
                  onConfirm={open}
                  size="lg"
                  successLabel="Welcome"
                  pendingLabel="Opening…"
                  fillClassName="bg-white text-black"
                >
                  Slide to know more about me
                </GlassSlideToConfirm>
              </div>
            </section>
          ) : (
            <>
              <header className="flex flex-col gap-4">
                <NameHeading name={displayedName} />
                <div className="h-px bg-white/20 w-full" />
                <p className="text-sm text-white/75 leading-relaxed text-left" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.95), 0 2px 16px rgba(0,0,0,0.9)" }}>
                  {DATA.bio}
                </p>
              </header>

              <section id="projects" className="w-full flex flex-col gap-3 scroll-mt-24">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-white/80">Projects</h2>
                  <p className="text-xs text-white/50">Things I am building and maintaining</p>
                </div>
                <div className="flex flex-col gap-2">
                  {DATA.projects.map(p => (
                    <GlassButton
                      key={p.name}
                      asChild
                      size="sm"
                      className="group !h-auto !w-full !whitespace-normal !p-4 !text-xs !justify-start !items-stretch"
                    >
                      <a
                        href={p.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="flex w-full flex-col gap-2 text-left normal-case tracking-normal">
                          <span className="flex justify-between items-center uppercase tracking-widest">
                            <span className="font-bold">{p.name}</span>
                            <span className="tracking-normal opacity-50 transition-transform duration-300 group-hover:translate-x-1">-&gt;</span>
                          </span>
                          <span className="text-white/60 leading-relaxed">
                            {p.description}
                          </span>
                        </span>
                      </a>
                    </GlassButton>
                  ))}
                </div>
              </section>

              <section id="focus" className="w-full flex flex-col gap-3 scroll-mt-24">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-white/80">Focus</h2>
                  <p className="text-xs text-white/50">A few things which I love learning and working on</p>
                </div>
                <GlassAccordion variant="tiles" className="w-full" aria-label="Focus areas">
                  {DATA.focus.map(f => (
                    <GlassAccordionItem key={f.title} value={f.title}>
                      <GlassAccordionTrigger className="text-xs font-bold uppercase tracking-widest">
                        {f.title}
                      </GlassAccordionTrigger>
                      <GlassAccordionContent className="text-xs leading-relaxed normal-case tracking-normal">
                        {f.description}
                      </GlassAccordionContent>
                    </GlassAccordionItem>
                  ))}
                </GlassAccordion>
              </section>

              <section id="stack" className="w-full flex flex-col gap-3 scroll-mt-24">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-white/80">Stack</h2>
                  <p className="text-xs text-white/50">The tools and languages I love coding with</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {DATA.stack.map(s => (
                    <GlassButton
                      key={s.name}
                      asChild
                      size="sm"
                      className="!h-auto !p-2 !text-xs !uppercase !tracking-widest"
                    >
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.icon}
                        <span>{s.name}</span>
                      </a>
                    </GlassButton>
                  ))}
                </div>
              </section>

              <section id="socials" className="w-full flex flex-col gap-3 scroll-mt-24">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-white/80">Socials</h2>
                  <p className="text-xs text-white/50">The best way to reach out to me is X and Email.</p>
                </div>
                <div className="flex flex-col gap-2">
                  {DATA.socials.map(s => (
                    <GlassButton
                      key={s.name}
                      asChild
                      size="sm"
                      className="group !h-auto !w-full !p-3 !text-xs !uppercase !tracking-widest !justify-between"
                    >
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="flex w-full items-center justify-between">
                          <span className="flex items-center gap-2">
                            {s.icon}
                            <span>{s.name}</span>
                          </span>
                          <span className="tracking-normal opacity-50 transition-transform duration-300 group-hover:translate-x-1">-&gt;</span>
                        </span>
                      </a>
                    </GlassButton>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
    </div>
  );
}
