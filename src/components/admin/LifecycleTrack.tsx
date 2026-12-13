import { TOURNAMENT_STATUSES, type TournamentStatus } from "@/domain/lifecycle";
import { STATUS_LABEL } from "@/lib/copy";

/** The tournament's six stages as one line, with the ball resting on the current one. */
export function LifecycleTrack({ status }: { status: TournamentStatus }) {
  const current = TOURNAMENT_STATUSES.indexOf(status);
  return (
    <ol className="flex flex-col sm:flex-row">
      {TOURNAMENT_STATUSES.map((step, i) => {
        const isCurrent = i === current;
        const done = i < current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className="relative flex min-h-10 gap-3 sm:min-h-0 sm:flex-1 sm:flex-col sm:gap-2"
          >
            {i < TOURNAMENT_STATUSES.length - 1 && (
              <span
                aria-hidden
                className={`absolute top-3 left-[11px] h-full w-0.5 sm:left-3 sm:h-0.5 sm:w-full ${done ? "bg-table" : "bg-edge"}`}
              />
            )}
            <span aria-hidden className="relative grid size-6 shrink-0 place-items-center">
              <span
                className={`rounded-full ${
                  isCurrent
                    ? "size-6 bg-ball"
                    : done
                      ? "size-3 bg-table"
                      : "size-3 border-2 border-edge bg-line"
                }`}
              />
            </span>
            <span
              className={`text-sm sm:pr-2 ${isCurrent ? "font-extrabold" : done ? "text-table" : "text-ink-soft"}`}
            >
              {STATUS_LABEL[step]}
              {isCurrent && <span className="sr-only"> (hiện tại)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
