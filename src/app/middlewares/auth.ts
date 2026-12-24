import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import ApiError from "../errors/ApiError";
import { ITokenPayload, verifyToken } from "../helper/jwtHelper";
import { prisma } from "../../../lib/prisma";

export type AuthenticatedRequest = Request & {
  user?: ITokenPayload;
};

/**
 * Verifies JWT from Authorization header or HTTP-only accessToken cookie,
 * confirms the account is still active (not blocked), and enforces allowed roles.
 */
export const auth =
  (...authRoles: string[]) =>
  async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      let token: string | undefined =
        req.headers.authorization || req.cookies?.accessToken;

      if (!token) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          "Unauthorized: No token provided",
        );
      }

      if (token.startsWith("Bearer ")) {
        token = token.split(" ")[1];
      }

      if (!token || typeof token !== "string") {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          "Unauthorized: Invalid token format",
        );
      }

      const verifiedUser = verifyToken(token);
      if (!verifiedUser) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          "Unauthorized: Token is invalid or expired",
        );
      }

      // Check live account status & role so admin block/role changes take effect immediately
      const dbUser = await prisma.user.findUnique({
        where: { id: verifiedUser.userId },
        select: { id: true, email: true, role: true, status: true },
      });

      if (!dbUser) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "User account not found");
      }

      if (dbUser.status === "BLOCKED") {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "Your account has been suspended by an administrator",
        );
      }

      req.user = {
        ...verifiedUser,
        role: dbUser.role,
        roles: [dbUser.role],
      };

      if (authRoles.length > 0 && !authRoles.includes(dbUser.role)) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "Forbidden: Insufficient permissions for this resource",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };

export const verifyAdmin = auth("ADMIN");
export const verifySeller = auth("SELLER", "ADMIN");
export const verifyCustomer = auth("CUSTOMER", "SELLER", "ADMIN");
