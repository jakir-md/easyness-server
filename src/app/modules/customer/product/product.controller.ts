import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import pick from "../../../../shared/pick";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { productFilterableFields } from "./product.constant";
import { ProductService } from "./product.service";
import { CreateProductDto, UpdateProductDto } from "./product.validation";

const getAllProducts = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, productFilterableFields);
  const paginationOptions = pick(req.query, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);

  const result = await ProductService.getAllProducts(
    filters,
    paginationOptions,
    false,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Products retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAdminProducts = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, productFilterableFields);
  const paginationOptions = pick(req.query, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);

  const result = await ProductService.getAllProducts(
    filters,
    paginationOptions,
    true,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All products retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSellerProducts = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const filters = pick(req.query, productFilterableFields);
    const paginationOptions = pick(req.query, [
      "page",
      "limit",
      "sortBy",
      "sortOrder",
    ]);

    const result = await ProductService.getAllProducts(
      { ...filters, sellerId: req.user!.userId },
      paginationOptions,
      true,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Seller products retrieved successfully",
      meta: result.meta,
      data: result.data,
    });
  },
);

const getProductBySlugOrId = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.getProductBySlugOrId(
    req.params.slugOrId as string,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Product retrieved successfully",
    data: result,
  });
});

const createProduct = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CreateProductDto.parse(req.body);
    const result = await ProductService.createProduct(req.user!.userId, parsed);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Product created successfully",
      data: result,
    });
  },
);

const updateProduct = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateProductDto.parse(req.body);
    const result = await ProductService.updateProduct(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
      parsed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Product updated successfully",
      data: result,
    });
  },
);

const deleteProduct = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await ProductService.deleteProduct(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: result.archived
        ? "Product has existing orders and was archived instead of permanently deleted"
        : "Product deleted successfully",
      data: result,
    });
  },
);

export const ProductController = {
  getAllProducts,
  getAdminProducts,
  getSellerProducts,
  getProductBySlugOrId,
  createProduct,
  updateProduct,
  deleteProduct,
};
