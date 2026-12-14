export { onMockControlsChanged } from "@/lib/mock/mock-changes";
export {
  ERROR_FIXTURES,
  type ProblemFixture,
  problemFixtures,
} from "@/lib/mock/problem.fixtures";
export { mockContentHash } from "@/lib/mock/mock-hash";
export { MOCK_SLOW_MS, type MockShapes, runMock } from "@/lib/mock/run-mock";
// The public entry of lib/mock for mock services: one mock call, its problem fixtures and the toolbar's change signal.
