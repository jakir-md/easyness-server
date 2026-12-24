import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import pick from "../../../../shared/pick";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { ShopService } from "./shop.service";
import { UpdateShopStorefrontDto } from "./shop.validation";

const getAllPublicShops = catchAsync(async (req: Request, res: Response) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 12);
  const searchTerm =
    typeof req.query.searchTerm === "string"
      ? req.query.searchTerm.trim()
      : undefined;
  const result = await ShopService.getAllPublicShops(page, limit, searchTerm);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shops retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getShopBySlug = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, [
    "searchTerm",
    "category",
    "minPrice",
    "maxPrice",
    "inStock",
  ]);
  const paginationOptions = pick(req.query, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);

  const result = await ShopService.getShopBySlug(
    req.params.shopSlug as string,
    filters,
    paginationOptions,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shop storefront retrieved successfully",
    meta: result.meta,
    data: {
      shop: result.shop,
      categories: result.categories,
      products: result.products,
    },
  });
});

const getMyShopStorefront = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await ShopService.getMyShopStorefront(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Storefront settings retrieved",
      data: result,
    });
  },
);

const updateMyShopStorefront = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateShopStorefrontDto.parse(req.body);
    const result = await ShopService.updateMyShopStorefront(
      req.user!.userId,
      parsed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Shop storefront updated successfully",
      data: result,
    });
  },
);

export const ShopController = {
  getAllPublicShops,
  getShopBySlug,
  getMyShopStorefront,
  updateMyShopStorefront,
};
