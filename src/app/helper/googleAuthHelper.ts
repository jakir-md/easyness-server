import { OAuth2Client } from "google-auth-library";
import httpStatus from "http-status";
import { EnvVars } from "../../config/env";
import ApiError from "../errors/ApiError";

const client = new OAuth2Client(
  EnvVars.GOOGLE_CLIENT_ID,
  EnvVars.GOOGLE_CLIENT_SECRET,
  EnvVars.GOOGLE_REDIRECT_URI,
);

export const verifyGoogleIdToken = async (idToken: string) => {
  if (!EnvVars.GOOGLE_CLIENT_ID) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Google login is not configured on the server",
    );
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience: EnvVars.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid Google token");
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split("@")[0],
    avatarUrl: payload.picture || null,
  };
};
