"use client";

import { useEffect, useRef, ReactNode, CSSProperties, ElementType } from "react";

interface ScrollRevealProps {
    children: ReactNode;
    delay?: number;
    className?: string;
    style?: CSSProperties;
    as?: ElementType;
}

/**
 * Wraps children and fades/slides them in when they enter the viewport.
 * Uses Intersection Observer — zero layout cost, no JS animation loop.
 */
export default function ScrollReveal({
    children,
    delay = 0,
    className,
    style,
    as: Tag = "div",
}: ScrollRevealProps) {
    const ref = useRef<HTMLElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        // Respect prefers-reduced-motion
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReduced) {
            el.style.opacity = "1";
            el.style.transform = "none";
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.style.transitionDelay = `${delay}ms`;
                    el.classList.add("reveal-visible");
                    observer.disconnect();
                }
            },
            { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [delay]);

    return (
        <Tag
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ref={ref as any}
            className={`reveal-hidden ${className ?? ""}`}
            style={style}
        >
            {children}
        </Tag>
    );
}
