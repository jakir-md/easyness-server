import jwt, {
  type JwtPayload,
  type Secret,
  type SignOptions,
} from "jsonwebtoken";
import { EnvVars } from "../../config/env";

export interface ITokenPayload extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  roles: string[];
}

export const generateAccessToken = (
  userId: string,
  email: string,
  role: string,
) => {
  return jwt.sign(
    { userId, email, role, roles: [role] },
    EnvVars.JWT_ACCESS_TOKEN_SECRET as Secret,
    {
      expiresIn: EnvVars.JWT_ACCESS_TOKEN_EXPIRES,
    } as SignOptions,
  );
};

export const generateRefreshToken = (
  userId: string,
  email: string,
  role: string,
) => {
  return jwt.sign(
    { userId, email, role, roles: [role] },
    EnvVars.JWT_REFRESH_TOKEN_SECRET as Secret,
    {
      expiresIn: EnvVars.JWT_REFRESH_TOKEN_EXPIRES,
    } as SignOptions,
  );
};

export const verifyToken = (token: string): ITokenPayload | null => {
  try {
    return jwt.verify(
      token,
      EnvVars.JWT_ACCESS_TOKEN_SECRET as Secret,
    ) as ITokenPayload;
  } catch {
    return null;
  }
};

export const verifyRefreshToken = (token: string): ITokenPayload | null => {
  try {
    return jwt.verify(
      token,
      EnvVars.JWT_REFRESH_TOKEN_SECRET as Secret,
    ) as ITokenPayload;
  } catch {
    return null;
  }
};
