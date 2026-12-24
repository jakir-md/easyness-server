import crypto from "crypto";

export const generateTransactionId = (): string => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EZTXN-${stamp}-${rand}`;
};

export const generateOrderNumber = (): string => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `EZ-${datePart}-${rand}`;
};
