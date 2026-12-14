import { z } from "zod";

const pointsSchema = z
  .array(
    z.object({
      id: z.string(),
      number: z.number().int(),
      label: z.string().catch(""),
    }),
  )
  .catch([]);

const visitSchema = z.object({
  test_plan: z.object({ id: z.string() }).nullable().catch(null),
  points: pointsSchema,
  plan: z
    .object({ id: z.string(), points: pointsSchema })
    .nullable()
    .catch(null),
});

const EMPTY = { test_plan: null, points: [], plan: null };

const parse = (data: unknown) => visitSchema.catch(EMPTY).parse(data ?? {});

export function planIdOf(data: unknown): string | null {
  const visit = parse(data);
  return visit.test_plan?.id ?? visit.plan?.id ?? null;
}

export function plannedPoints(
  data: unknown,
  results: { point_id: string | null; ended_at: string }[],
) {
  const visit = parse(data);
  const points = visit.plan?.points ?? visit.points;
  return points.flatMap((point) => {
    const first = results.find((result) => result.point_id === point.id);
    if (!first) return [];
    return [
      {
        id: point.id,
        kind: "planned" as const,
        number: point.number,
        label: point.label || `Point ${point.number}`,
        taken_at: first.ended_at,
        lat: null,
        lon: null,
        accuracy_m: null,
        distance_m: null,
      },
    ];
  });
}
// The facts a session upload takes from its stored visit: the test plan's ID and the planned points the session reached.
