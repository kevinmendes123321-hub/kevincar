import { useMemo } from "react";
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

interface SparklineProps {
  data: { valor: number }[];
  color?: string;
  height?: number;
}

export function Sparkline({ data, color = "#22C55E", height = 40 }: SparklineProps) {
  const chartData = useMemo(() => {
    if (!data.length) return Array(10).fill({ valor: 0 });
    if (data.length < 5) {
      return [...Array(5 - data.length).fill({ valor: 0 }), ...data];
    }
    return data;
  }, [data]);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line
            type="monotone"
            dataKey="valor"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
