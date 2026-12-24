import type { Request, Response } from "express";
import httpStatus from "http-status";
import { EnvVars } from "../../../../config/env";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import ApiError from "../../../errors/ApiError";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../../helper/jwtHelper";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { prisma } from "../../../../../lib/prisma";
import { AuthServices } from "./auth.services";
import {
  BecomeSellerDto,
  ChangePasswordDto,
  GoogleLoginDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from "./auth.validation";

const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  const isProd = EnvVars.NODE_ENV === "production";

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 30 * 60 * 1000, // 30 minutes
    path: "/",
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  });
};

const register = catchAsync(async (req: Request, res: Response) => {
  const parsed = RegisterDto.parse(req.body);
  const { user, accessToken, refreshToken } =
    await AuthServices.registerService(parsed);

  setAuthCookies(res, accessToken, refreshToken);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Account created successfully",
    data: { user },
  });
});

const login = catchAsync(async (req: Request, res: Response) => {
  const parsed = LoginDto.parse(req.body);
  const result = await AuthServices.loginService(parsed);

  // Step 1 / Request OTP: instruct frontend to show PASSWORD or OTP step
  if ("nextStep" in result) {
    return sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: result.message || `Please proceed to ${result.nextStep}`,
      data: { nextStep: result.nextStep },
    });
  }

  const { user, accessToken, refreshToken } = result;
  setAuthCookies(res, accessToken, refreshToken);

  return sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Login successful",
    data: { user },
  });
});

const googleLogin = catchAsync(async (req: Request, res: Response) => {
  const parsed = GoogleLoginDto.parse(req.body);
  const { user, accessToken, refreshToken } =
    await AuthServices.googleLoginService(parsed.idToken);

  setAuthCookies(res, accessToken, refreshToken);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Google login successful",
    data: { user },
  });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "No refresh token found");
  }

  const decoded = verifyRefreshToken(token);
  if (!decoded) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Invalid or expired refresh token",
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!dbUser || dbUser.status === "BLOCKED") {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Account is unavailable or suspended",
    );
  }

  const newAccessToken = generateAccessToken(
    dbUser.id,
    dbUser.email,
    dbUser.role,
  );
  const newRefreshToken = generateRefreshToken(
    dbUser.id,
    dbUser.email,
    dbUser.role,
  );

  setAuthCookies(res, newAccessToken, newRefreshToken);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Tokens refreshed successfully",
    data: { accessToken: newAccessToken },
  });
});

const logout = catchAsync(async (_req: Request, res: Response) => {
  const isProd = EnvVars.NODE_ENV === "production";

  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Logged out successfully",
    data: null,
  });
});

const getMe = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
  const user = await AuthServices.getMeService(req.user!.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User profile fetched successfully",
    data: user,
  });
});

const updateProfile = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateProfileDto.parse(req.body);
    const user = await AuthServices.updateProfileService(
      req.user!.userId,
      parsed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  },
);

const changePassword = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = ChangePasswordDto.parse(req.body);
    await AuthServices.changePasswordService(req.user!.userId, parsed);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Password updated successfully",
      data: null,
    });
  },
);

const becomeSeller = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = BecomeSellerDto.parse(req.body);
    const { user, accessToken, refreshToken } =
      await AuthServices.becomeSellerService(req.user!.userId, parsed);

    // Issue fresh tokens containing the new SELLER role immediately
    setAuthCookies(res, accessToken, refreshToken);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Your seller shop is now live!",
      data: { user },
    });
  },
);

export const AuthController = {
  register,
  login,
  googleLogin,
  refreshToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
  becomeSeller,
};
