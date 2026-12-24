import { Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import pick from "../../../../shared/pick";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { OrderService } from "./order.service";
import { CheckoutDto, UpdateOrderStatusDto } from "./order.validation";

const checkout = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CheckoutDto.parse(req.body);
    const result = await OrderService.checkout(req.user!.userId, parsed);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Order created. Redirecting to SSLCommerz payment gateway.",
      data: result,
    });
  },
);

const retryPayment = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await OrderService.retryPayment(
      req.params.id as string,
      req.user!.userId,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Payment session created",
      data: result,
    });
  },
);

const getMyOrders = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const filters = pick(req.query, ["status", "searchTerm"]);
    const paginationOptions = pick(req.query, ["page", "limit"]);
    const result = await OrderService.getCustomerOrders(
      req.user!.userId,
      filters,
      paginationOptions,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Orders retrieved successfully",
      meta: result.meta,
      data: result.data,
    });
  },
);

const getSellerOrders = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const filters = pick(req.query, ["status", "searchTerm"]);
    const paginationOptions = pick(req.query, ["page", "limit"]);
    const result = await OrderService.getSellerOrders(
      req.user!.userId,
      filters,
      paginationOptions,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Seller orders retrieved successfully",
      meta: result.meta,
      data: result.data,
    });
  },
);

const getAllOrders = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const filters = pick(req.query, ["status", "paymentStatus", "searchTerm"]);
    const paginationOptions = pick(req.query, ["page", "limit"]);
    const result = await OrderService.getAllOrdersAdmin(
      filters,
      paginationOptions,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "All orders retrieved successfully",
      meta: result.meta,
      data: result.data,
    });
  },
);

const getOrderById = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await OrderService.getOrderById(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Order details retrieved successfully",
      data: result,
    });
  },
);

const updateOrderStatus = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateOrderStatusDto.parse(req.body);
    const result = await OrderService.updateOrderStatus(
      req.params.id as string,
      req.user!.userId,
      req.user!.role,
      parsed.status,
      parsed.trackingNote,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Order status updated to ${parsed.status}`,
      data: result,
    });
  },
);

export const OrderController = {
  checkout,
  retryPayment,
  getMyOrders,
  getSellerOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
