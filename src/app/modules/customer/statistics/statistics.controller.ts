import { Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { StatisticsService } from "./statistics.service";

const getCustomerStats = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await StatisticsService.getCustomerStats(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Customer statistics retrieved successfully",
      data: result,
    });
  },
);

const getSellerStats = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await StatisticsService.getSellerStats(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Seller statistics retrieved successfully",
      data: result,
    });
  },
);

const getAdminStats = catchAsync(async (_req, res: Response) => {
  const result = await StatisticsService.getAdminStats();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Admin statistics retrieved successfully",
    data: result,
  });
});

export const StatisticsController = {
  getCustomerStats,
  getSellerStats,
  getAdminStats,
};
