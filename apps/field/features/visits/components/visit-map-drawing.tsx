import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";

import { useThemeColors } from "@/lib/theme/colors";

import type { VisitCell, VisitPlan } from "../schemas/visit";

const VIEW = "-800 -450 1600 900";
const REACH = 320;
const SPREAD = 30;
const MARK = 40;

function wedge(azimuth: number): string {
  const at = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${Math.sin(radians) * REACH} ${-Math.cos(radians) * REACH}`;
  };
  return `M 0 0 L ${at(azimuth - SPREAD)} A ${REACH} ${REACH} 0 0 1 ${at(azimuth + SPREAD)} Z`;
}

type VisitMapDrawingProps = { cells: VisitCell[]; plan: VisitPlan | null };

export function VisitMapDrawing({ cells, plan }: VisitMapDrawingProps) {
  const colors = useThemeColors();
  const points = plan?.points ?? [];
  const start = points[0];
  const end = points[points.length - 1];
  const route =
    plan?.mode === "route" && start && end && start !== end
      ? { start, end }
      : null;
  return (
    <Svg width="100%" height="100%" viewBox={VIEW}>
      {cells.map((cell) => {
        const stroke = cell.open_issue ? colors.critical : colors.muted;
        const fill = cell.open_issue ? colors.critical : colors.border;
        return cell.azimuth_deg === null ? (
          <Circle
            key={cell.id}
            r={REACH / 2}
            stroke={stroke}
            fill={fill}
            fillOpacity={0.2}
            strokeWidth={6}
          />
        ) : (
          <Path
            key={cell.id}
            d={wedge(cell.azimuth_deg)}
            stroke={stroke}
            fill={fill}
            fillOpacity={0.2}
            strokeWidth={6}
          />
        );
      })}
      <Circle r={MARK / 2} fill={colors.text} />
      {route ? (
        <Line
          x1={route.start.east}
          y1={-route.start.north}
          x2={route.end.east}
          y2={-route.end.north}
          stroke={colors.primary}
          strokeWidth={10}
        />
      ) : null}
      {points.map((point) => (
        <G key={point.id} x={point.east} y={-point.north}>
          <Circle r={MARK} fill={colors.primary} />
          <SvgText
            fill={colors.onInverse}
            fontSize={MARK}
            fontWeight="600"
            textAnchor="middle"
            y={MARK / 3}
          >
            {String(point.number)}
          </SvgText>
        </G>
      ))}
    </Svg>
  );
}
// K3's map drawn from the visit's own data on the plain surface: cells as sectors at their azimuths, the site, points or the route.
