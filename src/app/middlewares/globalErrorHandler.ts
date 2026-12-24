import { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import ApiError from "../errors/ApiError";

const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Something went wrong";

  if (err instanceof ZodError) {
    statusCode = 400;
    message = err.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(", ");
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": {
        statusCode = 409;
        const fields = (err.meta?.target as string[]) || [];
        message = fields.length
          ? `Duplicate value for field(s): ${fields.join(", ")}`
          : "A record with this unique value already exists";
        break;
      }
      case "P2025":
        statusCode = 404;
        message = "Requested record was not found";
        break;
      case "P2003":
        statusCode = 400;
        message = "Cannot complete operation due to a related record constraint";
        break;
      default:
        statusCode = 400;
        message = "Database request error";
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = "Invalid database input data";
  } else if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    message = err.message;
  }

  console.error("[API Error]:", err);

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default globalErrorHandler;
