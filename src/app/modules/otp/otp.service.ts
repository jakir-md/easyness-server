import crypto from "crypto";
import ApiError from "../../errors/ApiError";

type OtpType = "email" | "password_reset";

interface OtpEntry {
  code: string;
  expiresAt: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const otpStore = new Map<string, OtpEntry>();
const rateLimitStore = new Map<string, RateLimitEntry>();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 3;

export const OtpService = {
  createOtp: async (type: OtpType, identifier: string): Promise<string> => {
    const normalized = identifier.trim().toLowerCase();
    const now = Date.now();
    const rateKey = `rate_limit:otp:${type}:${normalized}`;

    const rateEntry = rateLimitStore.get(rateKey);
    if (!rateEntry || rateEntry.resetAt <= now) {
      rateLimitStore.set(rateKey, {
        count: 1,
        resetAt: now + RATE_LIMIT_WINDOW_MS,
      });
    } else if (rateEntry.count >= MAX_REQUESTS_PER_WINDOW) {
      throw new ApiError(429, "Too many OTP requests. Please wait 1 minute.");
    } else {
      rateEntry.count += 1;
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const key = `otp:${type}:${normalized}`;

    otpStore.set(key, {
      code: otp,
      expiresAt: now + OTP_TTL_MS,
    });

    console.log(`[OTP Created]: Key=${key}, OTP=${otp}`);
    return otp;
  },

  verifyOtp: async (
    type: OtpType,
    identifier: string,
    inputOtp: string,
  ): Promise<boolean> => {
    const normalized = identifier.trim().toLowerCase();
    const key = `otp:${type}:${normalized}`;
    const entry = otpStore.get(key);

    if (!entry || entry.expiresAt <= Date.now()) {
      otpStore.delete(key);
      return false;
    }

    if (entry.code !== inputOtp.trim()) {
      return false;
    }

    // Single-use OTP: delete immediately after successful verification
    otpStore.delete(key);
    return true;
  },
};
