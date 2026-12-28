import { emptyPoints, needNames } from "../src/happiness";

// Split synthetic margins evenly across needs for the report tests.
export function sampleResult(score: number, people = 2500) {
  const happinessPoints = emptyPoints();
  for (const key of needNames) happinessPoints[key] = score * 10;
  return { score, happinessPoints, averageHappiness: (score * 100) / people };
}
