import { Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import ApiError from "../../errors/ApiError";
import { AuthenticatedRequest } from "../../middlewares/auth";
import { uploadFile } from "./upload.service";

const uploadSingle = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "No image file provided");
    }

    const folder = (req.params.folder as string) || "general";
    const result = await uploadFile(
      file.buffer,
      file.originalname,
      folder,
      req.user!.userId,
      file.mimetype,
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "File uploaded successfully",
      data: result,
    });
  },
);

export const UploadController = {
  uploadSingle,
};
