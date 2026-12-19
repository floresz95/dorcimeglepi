import { useEffect, useRef, useState } from "react";

// Reorder or add pages here. Files live in /public/pages
const PAGES = Array.from({ length: 48 }, (_, k) => k + 1).map((n) => `/pages/${n}.webp`);
const N = PAGES.length;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const deg = (c: number) => (Math.acos(clamp(c)) * 180) / Math.PI;

// 20-point starburst for the cover sticker
const BURST = Array.from({ length: 40 }, (_, k) => {
  const r = k % 2 ? 86 : 100;
  const a = (k / 40) * Math.PI * 2;
  return `${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

export default function App() {
  const [opened, setOpened] = useState(false);
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [swiped, setSwiped] = useState(false);
  const start = useRef<{ x: number; t: number } | null>(null);
  const width = useRef(window.innerWidth);

  const go = (n: number) => setI(Math.max(0, Math.min(N - 1, n)));
  const audio = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(false);
  const [hasAudio, setHasAudio] = useState(true);
  const open = () => {
    setOpened(true);
    setI(1);
    audio.current?.play().catch(() => {}); // the cover tap is the user gesture iOS needs
  };

  // pause the music when the app is in the background
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.muted = muted;
    const onVis = () => (document.hidden ? a.pause() : opened && !muted && a.play().catch(() => {}));
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [opened, muted]);

  useEffect(() => {
    const onResize = () => (width.current = window.innerWidth);
    const onKey = (e: KeyboardEvent) => {
      if (!opened) return e.key === "Enter" || e.key === "ArrowRight" ? open() : undefined;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [i, opened]);

  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (opened) setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || !opened) return;
    const d = e.clientX - start.current.x;
    if ((d < 0 && i >= N - 1) || (d > 0 && i <= 0)) return setDx(0);
    setDx(Math.max(-width.current, Math.min(width.current, d)));
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!opened) return open(); // tap (or swipe) opens the cover
    setDragging(false);
    const d = e.clientX - s.x;
    const v = Math.abs(d) / Math.max(1, performance.now() - s.t);
    if (Math.abs(d) > width.current * 0.22 || (v > 0.45 && Math.abs(d) > 24)) {
      go(d < 0 ? i + 1 : i - 1);
      setSwiped(true);
    }
    setDx(0);
  };

  const w = width.current;
  // Page angle: 0 = flat on the right, 180 = turned over to the left of the spine
  const angle = (idx: number) => {
    if (dragging && dx < 0 && idx === i && i < N - 1) return deg(1 + dx / w);
    if (dragging && dx > 0 && idx === i - 1 && i > 0) return deg(-1 + dx / w);
    return idx < i ? 180 : 0;
  };
  const turning = (() => {
    const a = angle(i), b = angle(i - 1);
    return a > 0 && a < 180 ? { idx: i, a } : b > 0 && b < 180 ? { idx: i - 1, a: b } : null;
  })();

  return (
    <main className={"app" + (opened ? "" : " closed")}>
      <header className="masthead">
        Barbie Journal ’94
        {opened && hasAudio && (
          <button className="sound" onClick={() => setMuted(!muted)} aria-label={muted ? "Zene be" : "Zene ki"}>
            {muted ? "🔇" : "🔊"}
          </button>
        )}
      </header>
      <audio ref={audio} src="/audio/barbie-song.m4a" loop preload="auto" onError={() => setHasAudio(false)} />

      <section className="stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {PAGES.map((src, idx) => {
          if (idx < i - 1 || idx > i + 1) return null;
          const a = angle(idx);
          const own = turning && turning.idx === idx ? Math.sin((a * Math.PI) / 180) * 0.55 : 0; // darker as it stands up
          const under = turning && turning.idx === idx - 1 && turning.a < 90 ? (1 - turning.a / 90) * 0.4 : 0; // shadow cast on page below
          return (
            <div className="slot" key={src} style={{ zIndex: idx < i ? 200 + idx : 100 - idx }}>
              <div className={"leaf" + (dragging ? " dragging" : "")} style={{ transform: `rotateY(${-a}deg)` }}>
                <img src={src} alt={`Magazine page ${idx + 1}`} draggable={false} decoding="async" />
                <span className="shade" style={{ opacity: own || under }} />
              </div>
            </div>
          );
        })}

        <div className="intro" aria-hidden={opened}>
          <div className="sticker">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <polygon points={BURST} transform="translate(5 6)" fill="#ff2fa0" />
              <polygon points={BURST} fill="#ffe94d" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
            </svg>
            <p className="greet">
              Boldog
              <br />
              Karácsonyt
              <br />
              <b>Dorci!</b>
            </p>
          </div>
          <div className="tap">koppints a megnyitáshoz</div>
        </div>

        {opened && i === 1 && !swiped && <div className="hint">lapozz ➜</div>}
      </section>

      <footer className="footbar" aria-label="Oldalak">
        <button className="nav" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Előző oldal">‹</button>
        <div className="count">
          <span>★ {i + 1} / {N}</span>
          <i style={{ width: `${((i + 1) / N) * 100}%` }} />
        </div>
        <button className="nav" onClick={() => go(i + 1)} disabled={i === N - 1} aria-label="Következő oldal">›</button>
      </footer>
    </main>
  );
}
