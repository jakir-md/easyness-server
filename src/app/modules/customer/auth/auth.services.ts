import bcrypt from "bcryptjs";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { EnvVars } from "../../../../config/env";
import ApiError from "../../../errors/ApiError";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../../../helper/jwtHelper";
import { verifyGoogleIdToken } from "../../../helper/googleAuthHelper";
import { sendMessageByEmail } from "../../../lib/otp/sendMessageByEmail";
import { OtpService } from "../../otp/otp.service";

import { generateSlug } from "../../../../utils/slugGenerator";

const buildLoginOtpEmailHtml = (otp: string) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; border: 1px solid #eceef4; border-radius: 16px; background: #ffffff;">
    <div style="text-align: center; margin-bottom: 20px;">
      <span style="display: inline-block; padding: 8px 16px; border-radius: 10px; background: #e11d74; color: #ffffff; font-weight: 700; font-size: 18px; letter-spacing: 0.5px;">Easyness</span>
    </div>
    <h2 style="color: #18181b; text-align: center; margin: 0 0 12px;">Your Verification Code</h2>
    <p style="color: #52525b; font-size: 15px; line-height: 1.6; text-align: center; margin: 0 0 24px;">
      Use the 6-digit one-time code below to verify your email and sign in to your Easyness account.
    </p>
    <div style="text-align: center; margin: 24px 0;">
      <span style="display: inline-block; font-size: 32px; font-weight: 700; color: #e11d74; letter-spacing: 8px; padding: 14px 26px; background: #fff0f7; border: 1px solid #fbcfe8; border-radius: 12px;">${otp}</span>
    </div>
    <p style="color: #71717a; font-size: 13px; text-align: center; margin: 20px 0 0;">
      This code expires in <strong>5 minutes</strong>. If you didn&apos;t request this login, you can safely ignore this email.
    </p>
  </div>
`;

const deriveDisplayNameFromEmail = (email: string) => {
  const local = email.split("@")[0] || "Customer";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  if (!cleaned) return "Customer";
  return cleaned
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
    .slice(0, 60);
};

const sanitizeUser = (user: any) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatarUrl: user.avatarUrl,
  role: user.role,
  roles: [user.role],
  status: user.status,
  shopName: user.shopName,
  shopSlug: user.shopSlug,
  shopBio: user.shopBio,
  shopLogoUrl: user.shopLogoUrl,
  shopBannerUrl: user.shopBannerUrl,
  shopBannerTitle: user.shopBannerTitle,
  shopBannerSubtitle: user.shopBannerSubtitle,
  hasPassword: Boolean(user.passwordHash),
  createdAt: user.createdAt,
});

const registerService = async (payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "CUSTOMER" | "SELLER";
  shopName?: string;
  shopBio?: string;
}) => {
  const email = payload.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "An account with this email already exists",
    );
  }

  const passwordHash = await bcrypt.hash(
    payload.password,
    EnvVars.BCRYPT_SALT_ROUND,
  );

  const resolvedShopName =
    payload.role === "SELLER"
      ? payload.shopName || `${payload.name} Studio`
      : null;

  let resolvedShopSlug: string | null = null;
  if (resolvedShopName) {
    const candidate = generateSlug(resolvedShopName);
    const exists = await prisma.user.findUnique({ where: { shopSlug: candidate } });
    resolvedShopSlug = exists ? generateSlug(resolvedShopName, true) : candidate;
  }

  const user = await prisma.user.create({
    data: {
      name: payload.name,
      email,
      passwordHash,
      phone: payload.phone || null,
      role: payload.role,
      shopName: resolvedShopName,
      shopSlug: resolvedShopSlug,
      shopBio: payload.role === "SELLER" ? payload.shopBio || null : null,
      shopBannerTitle:
        payload.role === "SELLER"
          ? `${resolvedShopName} — Everyday Elevated Wear`
          : null,
    },
  });

  const accessToken = generateAccessToken(user.id, user.email, user.role);
  const refreshToken = generateRefreshToken(user.id, user.email, user.role);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

const sendLoginOtpToEmail = async (email: string) => {
  const generatedOtp = await OtpService.createOtp("email", email);
  await sendMessageByEmail(
    email,
    "Easyness — Your Login Verification Code",
    buildLoginOtpEmailHtml(generatedOtp),
  );
  return {
    nextStep: "OTP" as const,
    message: `We sent a 6-digit verification code to ${email}`,
  };
};

const loginService = async (payload: {
  step?: "IDENTIFIER" | "PASSWORD" | "OTP" | "REQUEST_OTP";
  identifier?: string;
  email?: string;
  password?: string;
  otp?: string;
}) => {
  const email = (payload.identifier || payload.email || "").trim().toLowerCase();
  if (!email) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email address is required");
  }

  // Backwards-compatible default: if step omitted and password supplied, treat as PASSWORD step
  const step = payload.step || (payload.password ? "PASSWORD" : "IDENTIFIER");

  // =========================================================
  // STEP 1: IDENTIFIER (Find or Create Customer -> PASSWORD or OTP)
  // =========================================================
  if (step === "IDENTIFIER") {
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      try {
        user = await prisma.user.create({
          data: {
            name: deriveDisplayNameFromEmail(email),
            email,
            role: "CUSTOMER",
            status: "ACTIVE",
          },
        });
      } catch (error: any) {
        if (error.code === "P2002") {
          user = await prisma.user.findUnique({ where: { email } });
        } else {
          throw error;
        }
      }
    }

    if (!user) {
      throw new ApiError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Unable to sign in with this email address",
      );
    }

    if (user.status === "BLOCKED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    if (user.passwordHash) {
      return {
        nextStep: "PASSWORD" as const,
        message: "Enter your password to sign in",
      };
    }

    // New or passwordless email account -> sign in immediately without OTP
    const accessToken = generateAccessToken(user.id, user.email, user.role);
    const refreshToken = generateRefreshToken(user.id, user.email, user.role);

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  // =========================================================
  // STEP 1B: EXPLICIT EMAIL OTP REQUEST / RESEND
  // =========================================================
  if (step === "REQUEST_OTP") {
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: deriveDisplayNameFromEmail(email),
          email,
          role: "CUSTOMER",
          status: "ACTIVE",
        },
      });
    }

    if (user.status === "BLOCKED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    return sendLoginOtpToEmail(email);
  }

  // =========================================================
  // STEP 2: PASSWORD LOGIN
  // =========================================================
  if (step === "PASSWORD") {
    if (!payload.password) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Password is required");
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
    }

    if (user.status === "BLOCKED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    const isPasswordValid = await bcrypt.compare(
      payload.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
    }

    const accessToken = generateAccessToken(user.id, user.email, user.role);
    const refreshToken = generateRefreshToken(user.id, user.email, user.role);

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  // =========================================================
  // STEP 3: EMAIL OTP VERIFICATION LOGIN
  // =========================================================
  if (step === "OTP") {
    const otp = (payload.otp || "").trim();
    if (!otp || otp.length !== 6) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Please enter the 6-digit verification code",
      );
    }

    const isValid = await OtpService.verifyOtp("email", email, otp);
    if (!isValid) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Invalid or expired verification code",
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new ApiError(httpStatus.NOT_FOUND, "Account not found");
    }

    if (user.status === "BLOCKED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    const accessToken = generateAccessToken(user.id, user.email, user.role);
    const refreshToken = generateRefreshToken(user.id, user.email, user.role);

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  throw new ApiError(httpStatus.BAD_REQUEST, "Invalid login step");
};

const googleLoginService = async (idToken: string) => {
  const googleProfile = await verifyGoogleIdToken(idToken);

  let user = await prisma.user.findUnique({
    where: { email: googleProfile.email },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: googleProfile.name,
        email: googleProfile.email,
        googleId: googleProfile.googleId,
        avatarUrl: googleProfile.avatarUrl,
        role: "CUSTOMER",
      },
    });
  } else {
    if (user.status === "BLOCKED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    if (!user.googleId || (!user.avatarUrl && googleProfile.avatarUrl)) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? googleProfile.googleId,
          avatarUrl: user.avatarUrl ?? googleProfile.avatarUrl,
        },
      });
    }
  }

  const accessToken = generateAccessToken(user.id, user.email, user.role);
  const refreshToken = generateRefreshToken(user.id, user.email, user.role);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

const getMeService = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }
  return sanitizeUser(user);
};

const updateProfileService = async (
  userId: string,
  payload: {
    name?: string;
    phone?: string | null;
    avatarUrl?: string | null;
    shopName?: string | null;
    shopBio?: string | null;
  },
) => {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
      ...(payload.avatarUrl !== undefined
        ? { avatarUrl: payload.avatarUrl || null }
        : {}),
      ...(payload.shopName !== undefined ? { shopName: payload.shopName } : {}),
      ...(payload.shopBio !== undefined ? { shopBio: payload.shopBio } : {}),
    },
  });

  return sanitizeUser(updated);
};

const changePasswordService = async (
  userId: string,
  payload: { currentPassword: string; newPassword: string },
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  if (user.passwordHash) {
    const valid = await bcrypt.compare(
      payload.currentPassword,
      user.passwordHash,
    );
    if (!valid) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Current password is incorrect",
      );
    }
  }

  const newHash = await bcrypt.hash(
    payload.newPassword,
    EnvVars.BCRYPT_SALT_ROUND,
  );
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });
};

const becomeSellerService = async (
  userId: string,
  payload: {
    shopName: string;
    phone?: string;
    shopBio?: string | null;
    shopBannerUrl?: string | null;
    shopLogoUrl?: string | null;
  },
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  if (user.role === "SELLER") {
    throw new ApiError(httpStatus.BAD_REQUEST, "You already have a seller shop");
  }

  if (user.role === "ADMIN") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Administrator accounts cannot be converted into seller shops",
    );
  }

  const candidateSlug = generateSlug(payload.shopName);
  const slugConflict = await prisma.user.findFirst({
    where: { shopSlug: candidateSlug, id: { not: userId } },
  });
  const shopSlug = slugConflict
    ? generateSlug(payload.shopName, true)
    : candidateSlug;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      role: "SELLER",
      shopName: payload.shopName,
      shopSlug,
      phone: payload.phone || user.phone,
      shopBio: payload.shopBio || null,
      shopBannerUrl: payload.shopBannerUrl || null,
      shopLogoUrl: payload.shopLogoUrl || null,
      shopBannerTitle: `${payload.shopName} — Signature Wearables`,
    },
  });

  const accessToken = generateAccessToken(updated.id, updated.email, updated.role);
  const refreshToken = generateRefreshToken(updated.id, updated.email, updated.role);

  return {
    user: sanitizeUser(updated),
    accessToken,
    refreshToken,
  };
};

export const AuthServices = {
  registerService,
  loginService,
  googleLoginService,
  getMeService,
  updateProfileService,
  changePasswordService,
  becomeSellerService,
};
