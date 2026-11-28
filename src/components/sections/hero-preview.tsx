"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const DOT_COUNT = 1900;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const POINTS = Array.from({ length: DOT_COUNT }, (_, index) => {
  const y = 1 - 2 * (index + .5) / DOT_COUNT;
  const distance = Math.sqrt(1 - y * y);
  const angle = GOLDEN_ANGLE * index;
  return { x: Math.cos(angle) * distance, y, z: Math.sin(angle) * distance };
});
const links = [
  { label: "Technology", slug: "technology" },
  { label: "Productivity", slug: "productivity" },
  { label: "Education", slug: "education" },
];

export function HeroPreview() {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    const stage = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !stage || !context) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let angle = 0.7;
    let pitch = -0.26;
    let pointerX = 0;
    let pointerY = 0;
    let frame = 0;
    let previous = 0;
    let visible = false;

    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      const centerX = width / 2;
      const centerY = height * .47;
      const radius = Math.min(width, height) * .36;

      const halo = context.createRadialGradient(centerX, centerY, radius * .15, centerX, centerY, radius * 1.5);
      halo.addColorStop(0, "#a8d26330");
      halo.addColorStop(.68, "#b2d48010");
      halo.addColorStop(1, "#b2d48000");
      context.fillStyle = halo;
      context.fillRect(0, 0, width, height);

      context.save();
      context.translate(centerX, centerY);
      context.setLineDash([2, 7]);
      context.strokeStyle = "#d7f3a46b";
      for (const [tilt, thickness] of [[-.45, .38], [.42, .47], [-.14, .60]]) {
        context.beginPath();
        context.ellipse(0, 0, radius * 1.4, radius * thickness, tilt, 0, Math.PI * 2);
        context.stroke();
      }
      context.setLineDash([]);

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      for (const point of POINTS) {
        const x = point.x * cosA + point.z * sinA;
        const z = point.z * cosA - point.x * sinA;
        const y = point.y * cosP - z * sinP;
        const depth = z * cosP + point.y * sinP;
        const perspective = 1 / (1 - depth * .18);
        const light = Math.max(0, depth * .68 + .31 - x * .25 - y * .17);
        const size = .55 + light * 1.15;
        context.globalAlpha = .12 + light * .79;
        context.fillStyle = depth > 0 ? "#d9f99d" : "#8ca965";
        context.beginPath();
        context.arc(x * radius * perspective, y * radius * perspective, size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      for (const [phase, tilt, ratio] of [[0, -.45, .38], [2.1, .42, .47], [4.4, -.14, .60]]) {
        const dotX = Math.cos(angle * 1.35 + phase) * radius * 1.4;
        const dotY = Math.sin(angle * 1.35 + phase) * radius * ratio;
        const x = dotX * Math.cos(tilt) - dotY * Math.sin(tilt);
        const y = dotX * Math.sin(tilt) + dotY * Math.cos(tilt);
        context.shadowColor = "#c7f581";
        context.shadowBlur = 15;
        context.fillStyle = "#dfffa6";
        context.beginPath();
        context.arc(x, y, 3.1, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }

    function tick(timestamp: number) {
      frame = 0;
      const delta = previous ? Math.min(32, timestamp - previous) : 16;
      previous = timestamp;
      angle += delta * (.00023 + pointerX * .00013);
      pitch += (-.26 + pointerY * .24 - pitch) * .045;
      draw();
      schedule();
    }

    function schedule() {
      if (frame === 0 && visible && !motion.matches && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    }

    function resize() {
      if (!stage || !canvas || !context) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      draw();
    }

    function updateMotion() {
      if ((!visible || motion.matches || document.hidden) && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = 0;
      }
      schedule();
    }

    function pointer(event: PointerEvent) {
      const rect = stage?.getBoundingClientRect();
      if (!rect || event.pointerType === "touch") return;
      pointerX = (event.clientX - rect.left) / rect.width * 2 - 1;
      pointerY = (event.clientY - rect.top) / rect.height * 2 - 1;
    }

    const clearPointer = () => { pointerX = 0; pointerY = 0; };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    });
    const resizeObserver = new ResizeObserver(resize);
    intersection.observe(stage);
    resizeObserver.observe(stage);
    stage.addEventListener("pointermove", pointer);
    stage.addEventListener("pointerleave", clearPointer);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateMotion);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resizeObserver.disconnect();
      stage.removeEventListener("pointermove", pointer);
      stage.removeEventListener("pointerleave", clearPointer);
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateMotion);
    };
  }, []);

  return (
    <div className="orbit-stage animate-fade-in">
      <canvas ref={surface} aria-hidden="true" />
      <p className="orbit-label studio-kicker text-primary">Explore by category</p>
      <div className="orbit-links">
        {links.map(({ label, slug }) => (
          <Link key={slug} href={`/problems?category=${slug}`} className="orbit-link">
            {label}<ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

