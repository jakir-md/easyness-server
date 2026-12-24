import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { BannerService } from "./banner.service";
import { CreateBannerDto, UpdateBannerDto } from "./banner.validation";

const getBanners = catchAsync(async (req: Request, res: Response) => {
  const includeInactive = req.query.includeInactive === "true";
  const position = req.query.position as string | undefined;
  const result = await BannerService.getBanners(includeInactive, position);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Banners retrieved successfully",
    data: result,
  });
});

const createBanner = catchAsync(async (req: Request, res: Response) => {
  const parsed = CreateBannerDto.parse(req.body);
  const result = await BannerService.createBanner(parsed);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Banner created successfully",
    data: result,
  });
});

const updateBanner = catchAsync(async (req: Request, res: Response) => {
  const parsed = UpdateBannerDto.parse(req.body);
  const result = await BannerService.updateBanner(
    req.params.id as string,
    parsed,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Banner updated successfully",
    data: result,
  });
});

const deleteBanner = catchAsync(async (req: Request, res: Response) => {
  const result = await BannerService.deleteBanner(req.params.id as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Banner deleted successfully",
    data: result,
  });
});

export const BannerController = {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner,
};
