import { useEffect, useRef, useState } from "react";

// Reorder or add pages here. Files live in /public/pages
const PAGES = [1, 2, 3, 4, 5, 6, 7].map((n) => `/pages/${n}.webp`);

export default function App() {
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const start = useRef<{ x: number; y: number; t: number; locked: boolean } | null>(null);
  const width = useRef(window.innerWidth);

  const go = (n: number) => setI(Math.max(0, Math.min(PAGES.length - 1, n)));

  useEffect(() => {
    const onResize = () => (width.current = window.innerWidth);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [i]);

  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), locked: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    let d = e.clientX - s.x;
    if ((i === 0 && d > 0) || (i === PAGES.length - 1 && d < 0)) d *= 0.25; // rubber band
    setDx(d);
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    setDragging(false);
    if (!s) return;
    const d = e.clientX - s.x;
    const v = Math.abs(d) / Math.max(1, performance.now() - s.t);
    if (Math.abs(d) > width.current * 0.18 || (v > 0.45 && Math.abs(d) > 24)) {
      go(d < 0 ? i + 1 : i - 1);
      setTouched(true);
    }
    setDx(0);
  };

  return (
    <main className="app">
      <header className="masthead">Barbie Journal ’94</header>

      <section
        className="stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {PAGES.map((src, idx) => {
          const p = idx - i + dx / width.current; // position in pages
          if (Math.abs(idx - i) > 1) return null;
          const turn = Math.max(-1, Math.min(1, p));
          return (
            <div
              key={src}
              className={"page" + (dragging ? " dragging" : "")}
              style={{
                transform: `translate3d(${p * 100}%,0,0) rotateY(${turn * -22}deg) scale(${1 - Math.abs(turn) * 0.06})`,
                transformOrigin: turn < 0 ? "100% 50%" : "0% 50%",
                zIndex: 10 - Math.round(Math.abs(p) * 2),
              }}
            >
              <img src={src} alt={`Magazine page ${idx + 1}`} draggable={false} />
            </div>
          );
        })}
        {i === 0 && !touched && <div className="hint">swipe ➜</div>}
      </section>

      <footer className="dots" aria-label="Page">
        {PAGES.map((_, idx) => (
          <button
            key={idx}
            className={"star" + (idx === i ? " on" : "")}
            onClick={() => go(idx)}
            aria-label={`Go to page ${idx + 1}`}
          >
            ★
          </button>
        ))}
      </footer>
    </main>
  );
}
