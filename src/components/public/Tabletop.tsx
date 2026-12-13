import type { ReactNode } from "react";

/**
 * A table seen from above: two halves with white edge lines and a net between them. Portrait on
 * phones, landscape on wide screens. This is the one signature element of the site (docs/07 §2.1).
 */
export function Tabletop({ near, far }: { near: ReactNode; far: ReactNode }) {
  return (
    <div className="bg-table text-line lg:grid lg:grid-cols-[minmax(0,1fr)_14px_minmax(0,1fr)]">
      <div className="p-1.5 pb-0 lg:pr-0 lg:pb-1.5">
        <div className="h-full border-2 border-b-0 border-line p-4 sm:p-6 lg:border-r-0 lg:border-b-2">
          {near}
        </div>
      </div>
      <div
        aria-hidden
        className="net -mx-2.5 h-3.5 border-t-4 lg:mx-0 lg:-my-2.5 lg:h-auto lg:border-t-0 lg:border-l-4"
      />
      <div className="p-1.5 pt-0 lg:pt-1.5 lg:pl-0">
        <div className="h-full border-2 border-t-0 border-line p-4 sm:p-6 lg:border-t-2 lg:border-l-0">
          {far}
        </div>
      </div>
    </div>
  );
}
