import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { Build, performance } from "../../lib/table-tennis/engine";
export default function PerformanceRadar({ b }: { b: Build }) {
  return (
    <figure>
      <RadarChart
        width={268}
        height={210}
        data={performance(b)}
        outerRadius={67}
      >
        <PolarGrid />
        <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
        <PolarAngleAxis dataKey="name" tick={{ fontSize: 11, fill: "#888" }} />
        <Radar
          dataKey="value"
          fill="#c8453d"
          stroke="#c8453d"
          fillOpacity={0.28}
        />
      </RadarChart>
      <figcaption>系统估算，仅供器材搭配参考</figcaption>
    </figure>
  );
}
