import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { ReviewService } from "./review.service";
import { CreateReviewDto } from "./review.validation";

const getProductReviews = catchAsync(async (req: Request, res: Response) => {
  const result = await ReviewService.getProductReviews(
    req.params.productId as string,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Reviews retrieved successfully",
    data: result,
  });
});

const createReview = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CreateReviewDto.parse(req.body);
    const result = await ReviewService.createReview(req.user!.userId, parsed);
    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Review published successfully",
      data: result,
    });
  },
);

export const ReviewController = {
  getProductReviews,
  createReview,
};
