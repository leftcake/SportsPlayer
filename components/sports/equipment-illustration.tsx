import { useId } from "react";
import RacketPreview from "../../features/table-tennis/racket-preview";
import { sportById } from "../../lib/sports/registry";
import type { SportId } from "../../lib/sports/domain";
export default function EquipmentIllustration({ id }: { id: SportId }) {
  const uid = useId().replace(/:/g, ""),
    sport = sportById(id);
  if (id === "tt") return <RacketPreview split />;
  const outlines: Partial<Record<SportId, string>> = {
    bike: "M76 138a31 31 0 1 0 .1 0 M223 138a31 31 0 1 0 .1 0 M76 168l50-62 32 62H76l32-75m17 13 80-8-47 70m65 0-30-91h20m-117 14h29",
    skate:
      "M50 117q8 25 41 25h122q28 0 41-25 M89 153a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M199 153a10 10 0 1 0 20 0a10 10 0 1 0-20 0",
    inline:
      "M95 68h51l9 42 58 23q17 9 5 20H90Zm0 95h118 M95 177a9 9 0 1 0 18 0a9 9 0 1 0-18 0m33 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0m33 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0m33 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0",
    golf: "M194 38 129 176q-4 9-14 8l-34-5q-10-20 8-22l36 7 M188 35l10 5-15 33-10-5Z",
    run: "M52 129 66 92q30 30 56 6l21-19 31 46 55 20q18 8 15 23-55 16-98 2l-91-15Z M56 145q100 33 179 15m-87-61-23 11m35 3-23 11",
    football:
      "M52 129 66 92q30 30 56 6l21-19 31 46 55 20q18 8 15 23-55 16-98 2l-91-15Z M66 159v12m27-7v12m107-5v10m24-11v10",
    snow: "M65 167 193 46q25-19 36-1t-4 28L98 194q-23 16-33 0t0-27Z M115 132l16 16m19-51 16 16",
  };
  return (
    <svg viewBox="0 0 300 220" role="img" aria-label={sport.name + "器材示意"}>
      <defs>
        <pattern id={uid} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 0H5M0 0V5" stroke="#283a37" strokeWidth=".65" />
        </pattern>
      </defs>
      {id === "tennis" || id === "badminton" ? (
        <g transform="translate(148 102) rotate(38)">
          <path
            d="M-20 8 -3 55h6L20 8"
            fill="none"
            stroke="#263a35"
            strokeWidth={id === "tennis" ? 5 : 2}
          />
          <path d="M0 32v68" stroke="#263a35" strokeWidth="4" />
          <path d="M0 67v43" stroke="#27352f" strokeWidth="11" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={"M-5 " + (68 + i * 7) + "l10 4"}
              stroke="#b1b992"
              strokeWidth="1.5"
            />
          ))}
          <ellipse
            cy="-27"
            rx={id === "tennis" ? 39 : 32}
            ry="51"
            fill={"url(#" + uid + ")"}
            stroke="#263a35"
            strokeWidth="7"
          />
          <ellipse
            cy="-27"
            rx={id === "tennis" ? 39 : 32}
            ry="51"
            fill="none"
            stroke={sport.color}
            strokeWidth="3"
            strokeDasharray="112 18 90 12"
          />
        </g>
      ) : (
        <path
          d={outlines[id]}
          fill="none"
          stroke={sport.color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
