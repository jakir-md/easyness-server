import nodemailer from "nodemailer";
import { EnvVars } from "../../../config/env";
import ApiError from "../../errors/ApiError";

export const sendMessageByEmail = async (
  email: string,
  subject: string,
  html: string,
) => {
  const hasSmtp = Boolean(
    EnvVars.SMTP_HOST && EnvVars.SMTP_USER && EnvVars.SMTP_PASS,
  );

  if (!hasSmtp) {
    if (EnvVars.NODE_ENV === "production") {
      throw new ApiError(
        503,
        "Email verification service is not configured. Please set SMTP settings.",
      );
    }
    console.warn(
      `[Email Fallback - SMTP not configured] To: ${email} | Subject: ${subject}`,
    );
    return { delivered: false, fallbackLogged: true };
  }

  const port = Number(EnvVars.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: EnvVars.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: EnvVars.SMTP_USER,
      pass: EnvVars.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `"Easyness" <${EnvVars.SMTP_FROM || EnvVars.SMTP_USER}>`,
    to: email,
    subject,
    html,
  });

  return { delivered: true, fallbackLogged: false };
};
