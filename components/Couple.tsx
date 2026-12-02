"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { COUPLE_CONTENT } from "@/lib/constants";
import { Reveal } from "./Reveal";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI0VBRTVFMCIvPjwvc3ZnPg==";

type CoupleMember =
  | (typeof COUPLE_CONTENT)["groom"]
  | (typeof COUPLE_CONTENT)["bride"];

function Person({
  person,
  role,
  x,
  offset,
}: {
  person: CoupleMember;
  role: string;
  x: number;
  offset: string;
}) {
  return (
    <Reveal x={x} y={0} className={`w-[78%] sm:w-[62%] ${offset}`}>
      <div className="rounded-t-full relative aspect-[3/4] overflow-hidden border border-sage-400/60 bg-cream-200 p-1.5 shadow-editorial">
        <div className="rounded-t-full relative h-full w-full overflow-hidden">
          <Image
            src={person.image}
            alt={person.alt}
            fill
            sizes="(max-width:640px) 80vw, 400px"
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className="object-cover object-top"
          />
        </div>
      </div>

      <p className="mt-5 text-[11px] uppercase tracking-widest text-sage-500">
        {role}
      </p>
      <h2 className="mt-2 font-serif text-3xl font-light text-sage-800">
        {person.name}
      </h2>
      <p className="mx-auto mt-2 max-w-[260px] text-[0.7rem] leading-relaxed tracking-[0.18em] text-sage-600">
        {person.parents}
      </p>
    </Reveal>
  );
}

export function Couple() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="couple"
      className="bg-cream-50/70 px-6 py-24 text-center"
    >
      <div className="mx-auto flex max-w-xl flex-col items-center">
        <Person
          person={COUPLE_CONTENT.groom}
          role="the groom"
          x={-60}
          offset="self-start"
        />

        <motion.span
          initial={prefersReducedMotion ? false : { scale: 0, rotate: -20 }}
          whileInView={{ scale: 1, rotate: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ type: "spring", stiffness: 140 }}
          className="my-8 font-script text-6xl text-sage-400 select-none"
          aria-hidden="true"
        >
          &amp;
        </motion.span>

        <Person
          person={COUPLE_CONTENT.bride}
          role="the bride"
          x={60}
          offset="self-end"
        />
      </div>
    </section>
  );
}

export default Couple;
