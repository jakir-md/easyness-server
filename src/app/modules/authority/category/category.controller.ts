import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { CategoryService } from "./category.service";
import { CreateCategoryDto, UpdateCategoryDto } from "./category.validation";

const getAllCategories = catchAsync(async (req: Request, res: Response) => {
  const includeInactive = req.query.includeInactive === "true";
  const sellerId = req.query.sellerId as string | undefined;
  const result = await CategoryService.getAllCategories(
    includeInactive,
    sellerId,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Categories retrieved successfully",
    data: result,
  });
});

const getSellerCategories = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await CategoryService.getSellerCategories(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Seller categories retrieved successfully",
      data: result,
    });
  },
);

const createCategory = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CreateCategoryDto.parse(req.body);
    const result = await CategoryService.createCategory(
      req.user!.userId,
      req.user!.role,
      parsed,
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Category created successfully",
      data: result,
    });
  },
);

const updateCategory = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateCategoryDto.parse(req.body);
    const result = await CategoryService.updateCategory(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
      parsed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Category updated successfully",
      data: result,
    });
  },
);

const deleteCategory = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await CategoryService.deleteCategory(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Category deleted successfully",
      data: result,
    });
  },
);

export const CategoryController = {
  getAllCategories,
  getSellerCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
