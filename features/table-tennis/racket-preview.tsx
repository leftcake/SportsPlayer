import { useId } from "react";
export default function RacketPreview({
  split = false,
  color = "#c53538",
  short = false,
  wood = "#c89b64",
  gap = 0,
  straight = false,
  blade = true,
}: {
  split?: boolean;
  color?: string;
  short?: boolean;
  wood?: string;
  gap?: number;
  straight?: boolean;
  blade?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const head =
    "M -30 54 C -38 30 -92 23 -96 -48 C -100 -120 -57 -149 0 -149 C 66 -149 100 -105 96 -47 C 92 14 44 34 30 54 Z";
  return (
    <svg viewBox="0 0 520 370" role="img" aria-label="球拍结构预览">
      <defs>
        <pattern
          id={id + "dots"}
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".65" fill="white" opacity=".25" />
        </pattern>
        <pattern
          id={id + "wood"}
          width="7"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <path d="M1 0 Q4 5 2 9" fill="none" stroke="#613e24" opacity=".3" />
        </pattern>
      </defs>
      <g transform="translate(260 190) rotate(39) skewX(-10) scale(1 .87)">
        {(split ? [-1, 0, 1] : [0, 1]).map((n) => (
          <g
            key={n}
            transform={
              "translate(" +
              n * (split ? 56 : 0) +
              " " +
              n * (split ? -29 : -4) +
              ")"
            }
          >
            {n === 0 && blade ? (
              <>
                <path d={head} fill={wood} stroke="#886340" strokeWidth="6" />
                <path d={head} fill={"url(#" + id + "wood)"} />
                <path
                  d={
                    "M-21 27 Q-23 62 -18 80 L-" +
                    (straight ? 19 : 25) +
                    " " +
                    (short ? 141 : 168) +
                    " Q0 " +
                    (short ? 150 : 179) +
                    " 25 " +
                    (short ? 141 : 168) +
                    " L18 80 Q23 62 21 27Z"
                  }
                  fill="#775139"
                  stroke="#4d3324"
                  strokeWidth="3"
                />
                <path
                  d={
                    "M-9 31 L-9 " +
                    (short ? 143 : 169) +
                    " M7 31 L7 " +
                    (short ? 143 : 169)
                  }
                  stroke="#c8a079"
                  strokeWidth="5"
                />
              </>
            ) : (
              n !== 0 && (
                <g
                  transform={
                    "translate(0 " +
                    -gap / 2 +
                    ") scale(1 " +
                    (1 - gap / 200) +
                    ")"
                  }
                >
                  <path
                    d={head}
                    fill={n < 0 ? "#272b2a" : color}
                    stroke={n < 0 ? "#171917" : "#713c35"}
                    strokeWidth="4"
                  />
                  <path d={head} fill={"url(#" + id + "dots)"} />
                </g>
              )
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
