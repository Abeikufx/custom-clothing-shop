"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type CartIconProps = {
  count: number;
};

export function CartIcon({ count }: CartIconProps) {
  const [animate, setAnimate] = useState(false);
  const prevCountRef = useRef(count);

  useEffect(() => {
    // Only animate when the count actually increases (an item was added)
    if (count > prevCountRef.current) {
      setAnimate(true);
      const timer = setTimeout(() => setAnimate(false), 600);
      prevCountRef.current = count;
      return () => clearTimeout(timer);
    }
    prevCountRef.current = count;
  }, [count]);

  return (
    <Link
      href="/bag"
      aria-label={`Shopping cart with ${count} items`}
      className="group inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-[#29251f] transition hover:bg-[#eee8dd]"
    >
      <span
        className={`relative inline-flex transition-transform duration-300 ${
          animate ? "scale-125 -rotate-6" : "scale-100 rotate-0"
        }`}
      >
        {/* Shopping Cart SVG */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
          className="h-6 w-6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
          />
        </svg>

        {/* Orange/Terracotta Count Badge */}
        {count > 0 && (
          <span
            className={`absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e67e22] px-1 text-[11px] font-bold leading-none text-white shadow-sm transition-transform duration-300 ${
              animate ? "scale-125" : "scale-100"
            }`}
          >
            {count}
          </span>
        )}
      </span>
      <span className="transition group-hover:text-[#967c5c]">Cart</span>
    </Link>
  );
}