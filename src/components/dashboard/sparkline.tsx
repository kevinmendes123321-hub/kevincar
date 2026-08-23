import { useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

interface SparklineProps {
  data: { valor: number }[];
  color?: string;
  height?: number;
}

export function Sparkline({ data, color = "#22C55E", height = 40 }: SparklineProps) {
  const chartData = useMemo(() => {
    // Se não houver dados, criar uma linha flat
    if (!data.length) return Array(10).fill({ valor: 0 });
    // Se houver poucos dados, preencher para visualização
    if (data.length < 5) {
      return [...Array(5 - data.length).fill({ valor: 0 }), ...data];
    }
    return data;
  }, [data]);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="valor"
            stroke={color}
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#gradient-${color})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
