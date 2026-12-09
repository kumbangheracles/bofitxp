import { useWindowDimensions, View } from "react-native";
import Svg, {
  Circle,
  Line,
  Path,
  Text as SvgText,
} from "react-native-svg";
import { Fonts } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";

export type ProgressPoint = {
  date: string;
  bestWeightKg: number;
  bestE1rm: number;
  volumeKg: number;
};

type ChartMetric = "bestE1rm" | "bestWeightKg" | "volumeKg";

type Props = {
  points: ProgressPoint[];
  metric?: ChartMetric;
  height?: number;
};

const PADDING = { top: 16, right: 16, bottom: 26, left: 40 };

const formatDay = (value: string) => value.slice(5) || value;

export default function ProgressChart({
  points,
  metric = "bestE1rm",
  height = 190,
}: Props) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();

  const chartWidth = Math.max(240, width - 64);
  const innerWidth = chartWidth - PADDING.left - PADDING.right;
  const innerHeight = height - PADDING.top - PADDING.bottom;

  const values = points.map((point) => point[metric]);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 0;
  const range = maxValue - minValue || 1;

  const x = (index: number) =>
    PADDING.left +
    (points.length <= 1 ? innerWidth / 2 : (index / (points.length - 1)) * innerWidth);
  const y = (value: number) =>
    PADDING.top + (1 - (value - minValue) / range) * innerHeight;

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(point[metric])}`)
    .join(" ");
  const baseline = PADDING.top + innerHeight;
  const areaPath =
    points.length > 1
      ? `${linePath} L ${x(points.length - 1)} ${baseline} L ${x(0)} ${baseline} Z`
      : "";

  return (
    <View>
      <Svg width={chartWidth} height={height}>
        {[0, 0.5, 1].map((ratio) => {
          const lineY = PADDING.top + ratio * innerHeight;
          return (
            <Line
              key={ratio}
              x1={PADDING.left}
              x2={chartWidth - PADDING.right}
              y1={lineY}
              y2={lineY}
              stroke={theme.border}
              strokeWidth={1}
            />
          );
        })}

        {points.length > 1 && (
          <Path d={areaPath} fill={theme.primary} opacity={0.14} />
        )}

        {points.length > 1 && (
          <Path
            d={linePath}
            fill="none"
            stroke={theme.primary}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {points.map((point, index) => (
          <Circle
            key={`${point.date}-${index}`}
            cx={x(index)}
            cy={y(point[metric])}
            r={points.length === 1 ? 4 : 3}
            fill={theme.primary}
          />
        ))}

        <SvgText
          x={4}
          y={PADDING.top + 4}
          fill={theme.textHint}
          fontSize={10}
          fontFamily={Fonts.mono}
        >
          {Math.round(maxValue)}
        </SvgText>
        <SvgText
          x={4}
          y={baseline}
          fill={theme.textHint}
          fontSize={10}
          fontFamily={Fonts.mono}
        >
          {Math.round(minValue)}
        </SvgText>

        {points.length > 0 && (
          <>
            <SvgText
              x={PADDING.left}
              y={height - 6}
              fill={theme.textHint}
              fontSize={10}
              fontFamily={Fonts.mono}
            >
              {formatDay(points[0].date)}
            </SvgText>
            <SvgText
              x={chartWidth - PADDING.right}
              y={height - 6}
              fill={theme.textHint}
              fontSize={10}
              fontFamily={Fonts.mono}
              textAnchor="end"
            >
              {formatDay(points[points.length - 1].date)}
            </SvgText>
          </>
        )}
      </Svg>
    </View>
  );
}
