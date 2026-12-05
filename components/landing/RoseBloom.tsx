"use client";

import {
  m,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";
import {
  LEAF_PATH,
  ROSE_RINGS,
  petalPath,
  type RoseRing,
} from "./rose-geometry";

/**
 * Rose qui s'épanouit au scroll : chaque couronne de pétales grandit et tourne
 * (transform + opacité uniquement), de l'extérieur vers le cœur.
 */
export function RoseBloom({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "center 45%"],
  });

  return (
    <div ref={ref} className={className}>
      <svg
        viewBox="-70 -70 140 140"
        className="size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <Leaves progress={scrollYProgress} reduce={!!reduce} />
        {ROSE_RINGS.map((ring, r) => (
          <Ring
            key={r}
            ring={ring}
            index={r}
            progress={scrollYProgress}
            reduce={!!reduce}
          />
        ))}
        <circle r="5" fill="#7A0F2B" />
      </svg>
    </div>
  );
}

function Leaves({
  progress,
  reduce,
}: {
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  const scale = useTransform(progress, [0, 0.35], reduce ? [1, 1] : [0.2, 1]);
  const opacity = useTransform(progress, [0, 0.25], reduce ? [1, 1] : [0, 1]);
  return (
    <m.g style={{ scale, opacity }}>
      <path
        d={LEAF_PATH}
        fill="#3F5E3A"
        transform="translate(-18 30) rotate(-130)"
      />
      <path
        d={LEAF_PATH}
        fill="#4E7346"
        transform="translate(20 32) rotate(125)"
      />
    </m.g>
  );
}

function Ring({
  ring,
  index,
  progress,
  reduce,
}: {
  ring: RoseRing;
  index: number;
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  // Les couronnes extérieures s'ouvrent d'abord, le cœur en dernier.
  const start = 0.05 + index * 0.12;
  const end = Math.min(start + 0.45, 1);
  const scale = useTransform(
    progress,
    [start, end],
    reduce ? [1, 1] : [0.15, 1],
  );
  const rotate = useTransform(
    progress,
    [start, end],
    reduce ? [0, 0] : [-40 - index * 10, 0],
  );
  const opacity = useTransform(
    progress,
    [start, start + 0.12],
    reduce ? [1, 1] : [0, 1],
  );

  return (
    <m.g style={{ scale, rotate, opacity }}>
      {Array.from({ length: ring.count }, (_, i) => {
        const angle = ring.offset + (360 / ring.count) * i;
        return (
          <g key={i} transform={`rotate(${angle})`}>
            <path d={petalPath(ring.length, ring.width)} fill={ring.fill} />
            <path
              d={petalPath(ring.length * 0.55, ring.width * 0.6)}
              fill={ring.shade}
              opacity="0.55"
            />
          </g>
        );
      })}
    </m.g>
  );
}
