import {
  calculateE1RM,
  calculateVolume,
  calculateWorkoutXp,
} from "../services/workout.service";

describe("Workout business logic", () => {
  it("calculates estimated 1RM and completed-set volume", () => {
    expect(calculateE1RM(100, 10)).toBeCloseTo(133.333, 2);
    const entries = [
      {
        exerciseId: "bench-press",
        exerciseName: "Bench Press",
        order: 0,
        sets: [
          { setNumber: 1, reps: 10, weightKg: 50, completed: true },
          { setNumber: 2, reps: 8, weightKg: 60, completed: false },
        ],
      },
    ];
    expect(calculateVolume(entries)).toBe(500);
  });

  it("uses the session formula and caps XP", () => {
    expect(
      calculateWorkoutXp(
        [{ exerciseId: "x", exerciseName: "X", order: 0, sets: [] }],
        100,
      ),
    ).toBe(35);
    expect(
      calculateWorkoutXp(
        Array.from({ length: 30 }, (_, order) => ({
          exerciseId: String(order),
          exerciseName: "X",
          order,
          sets: [],
        })),
        100000,
      ),
    ).toBe(150);
  });
});
