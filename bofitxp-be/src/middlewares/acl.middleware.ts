import { Response, NextFunction } from "express";
import { Role } from "../generated/prisma/enums";
import response from "../utils/response";
import { IReqUser } from "./auth.middleware";

export default (roles: Role[]) => {
  return (req: IReqUser, res: Response, next: NextFunction) => {
    const role = req.user?.role;

    if (!role || !roles.includes(role)) {
      return response.unauthorized(res, "forbidden");
    }
    next();
  };
};
