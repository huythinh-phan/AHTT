"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Props = {
  base: string;
  label: string;
  /** Path under `base` ("" for the first page) and its label. */
  tabs: readonly (readonly [path: string, label: string])[];
};

export function TabNav({ base, label, tabs }: Props) {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);
  // On a phone the current tab may be past the edge of the row.
  useEffect(() => {
    list.current
      ?.querySelector("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname, tabs.length]);
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4">
      <ul ref={list} className="flex min-w-max gap-5 border-b-2 border-net">
        {tabs.map(([path, text]) => {
          const href = base + path;
          const current = path === "" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={path}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`-mb-0.5 inline-flex min-h-11 items-center border-b-4 ${
                  current
                    ? "border-ball font-extrabold"
                    : "border-transparent text-table hover:border-net"
                }`}
              >
                {text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
