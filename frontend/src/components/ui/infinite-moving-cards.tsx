"use client";

import { cn } from "@/lib/utils";
import React, { useEffect, useState } from "react";

export const InfiniteMovingCards = ({
  items,
  direction = "left",
  speed = "fast",
  pauseOnHover = true,
  className,
}: {
  items: {
    quote: string;
    name: string;
    title: string;
  }[];
  direction?: "left" | "right";
  speed?: "fast" | "normal" | "slow";
  pauseOnHover?: boolean;
  className?: string;
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLUListElement>(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const scroller = scrollerRef.current;
    if (!container || !scroller) return;

    const clonedNodes: Node[] = [];
    const existingOriginals = Array.from(scroller.children).filter(
      (el) => el.getAttribute("data-cloned") !== "true"
    );

    existingOriginals.forEach((item) => {
      const duplicatedItem = item.cloneNode(true) as HTMLElement;
      duplicatedItem.setAttribute("data-cloned", "true");
      duplicatedItem.setAttribute("aria-hidden", "true");
      scroller.appendChild(duplicatedItem);
      clonedNodes.push(duplicatedItem);
    });

    container.style.setProperty(
      "--animation-direction",
      direction === "left" ? "forwards" : "reverse"
    );
    container.style.setProperty(
      "--animation-duration",
      speed === "fast" ? "20s" : speed === "normal" ? "40s" : "80s"
    );
    setStart(true);

    return () => {
      clonedNodes.forEach((node) => {
        if (node.parentNode === scroller) {
          scroller.removeChild(node);
        }
      });
    };
  }, [direction, speed, items]);
  return (
    <div
      ref={containerRef}
      className={cn(
        "scroller relative z-20 w-full max-w-7xl overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_20%,white_80%,transparent)]",
        className
      )}
    >
      <ul
        ref={scrollerRef}
        className={cn(
          " flex min-w-full shrink-0 gap-4 py-4 w-max flex-nowrap",
          start && "animate-scroll ",
          pauseOnHover && "hover:[animation-play-state:paused]"
        )}
      >
        {items.map((item) => (
          <li
            className="w-[300px] sm:w-[400px] max-w-[85vw] relative rounded-2xl border border-white/[0.08] flex-shrink-0 px-6 sm:px-8 py-6 sm:py-8 md:w-[520px]"
            style={{
              background: "linear-gradient(135deg, rgba(1,44,24,0.8) 0%, rgba(0,10,5,0.9) 100%)",
              backdropFilter: "blur(12px)",
            }}
            
            key={item.name}
          >
            <blockquote>
              <div
                aria-hidden="true"
                className="user-select-none -z-1 pointer-events-none absolute -left-0.5 -top-0.5 h-[calc(100%_+_4px)] w-[calc(100%_+_4px)]"
              ></div>
              {/* Quote icon */}
              <svg className="w-8 h-8 text-brand-gold/30 mb-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>
              <span className="relative z-20 text-base leading-[1.8] text-white/80 font-light block">
                {item.quote}
              </span>
              <div className="relative z-20 mt-6 flex flex-row items-center gap-3 pt-4 border-t border-white/[0.06]">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-gold to-brand-orange flex items-center justify-center text-brand-green font-bold text-sm">
                  {item.name.charAt(0)}
                </div>
                <span className="flex flex-col gap-0.5">
                  <span className="text-base leading-[1.4] text-white font-semibold">
                    {item.name}
                  </span>
                  <span className="text-sm leading-[1.4] text-brand-gold/70 font-mono">
                    {item.title}
                  </span>
                </span>
              </div>
            </blockquote>
          </li>
        ))}
      </ul>
    </div>
  );
};
