"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const workout_service_1 = require("../services/workout.service");
describe("Workout business logic", () => {
    it("calculates estimated 1RM and completed-set volume", () => {
        expect((0, workout_service_1.calculateE1RM)(100, 10)).toBeCloseTo(133.333, 2);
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
        expect((0, workout_service_1.calculateVolume)(entries)).toBe(500);
    });
    it("uses the session formula and caps XP", () => {
        expect((0, workout_service_1.calculateWorkoutXp)([{ exerciseId: "x", exerciseName: "X", order: 0, sets: [] }], 100)).toBe(35);
        expect((0, workout_service_1.calculateWorkoutXp)(Array.from({ length: 30 }, (_, order) => ({
            exerciseId: String(order),
            exerciseName: "X",
            order,
            sets: [],
        })), 100000)).toBe(150);
    });
});
