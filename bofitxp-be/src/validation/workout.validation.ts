import * as yup from "yup";

export const workoutSessionSchema = yup
  .object({
    clientId: yup.string().trim().min(1).required(),
    routineId: yup.string().trim().nullable().optional(),
    startedAt: yup.date().required(),
    endedAt: yup.date().required(),
    entries: yup
      .array()
      .of(
        yup.object({
          exerciseId: yup.string().trim().min(1).required(),
          exerciseName: yup.string().trim().min(1).required(),
          order: yup.number().integer().min(0).required(),
          sets: yup
            .array()
            .of(
              yup.object({
                setNumber: yup.number().integer().min(1).required(),
                reps: yup.number().integer().min(1).max(100).required(),
                weightKg: yup
                  .number()
                  .min(0)
                  .max(500)
                  .test(
                    "half-step",
                    "Weight must use 0.5 kg increments",
                    (value) =>
                      value === undefined ||
                      Math.abs(value * 2 - Math.round(value * 2)) < 0.0001,
                  )
                  .required(),
                completed: yup.boolean().required(),
              }),
            )
            .min(1)
            .max(20)
            .required(),
        }),
      )
      .min(1)
      .max(30)
      .required(),
  })
  .test(
    "ended-after-started",
    "endedAt must be after startedAt",
    function (value) {
      if (!value.startedAt || !value.endedAt) return true;
      return value.endedAt.getTime() > value.startedAt.getTime();
    },
  )
  .test(
    "completed-set",
    "At least one set must be completed",
    function (value) {
      return Boolean(
        value.entries?.some((entry) =>
          entry.sets?.some((set) => set.completed),
        ),
      );
    },
  );
