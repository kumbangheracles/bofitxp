import { NextFunction, Request, Response } from "express";
import { IReqUser } from "./auth.middleware";
import { planService } from "../services/plan.service";
import { Role } from "../generated/prisma/enums";
export async function requireAiCoach(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = (req as IReqUser).user;
  if (!user?.id)
    return res.status(403).json({ message: "Unauthorized", data: null });

  const plan = await planService.getPlan(user.id, user?.role as Role);
  if (!plan.aiCoach) {
    return res
      .status(403)
      .json({ message: "Pro plan required!.", data: { code: "PRO_REQUIRED" } });
  }
  next();
}
