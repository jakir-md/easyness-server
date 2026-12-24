import { Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { CartService } from "./cart.service";
import { AddToCartDto, UpdateCartItemDto } from "./cart.validation";

const getCart = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await CartService.getCart(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Cart retrieved successfully",
      data: result,
    });
  },
);

const addToCart = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = AddToCartDto.parse(req.body);
    const result = await CartService.addToCart(req.user!.userId, parsed);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Item added to cart",
      data: result,
    });
  },
);

const updateCartItem = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateCartItemDto.parse(req.body);
    const result = await CartService.updateCartItem(
      req.user!.userId,
      req.params.itemId as string,
      parsed.quantity,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Cart updated",
      data: result,
    });
  },
);

const removeCartItem = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await CartService.removeCartItem(
      req.user!.userId,
      req.params.itemId as string,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Item removed from cart",
      data: result,
    });
  },
);

const clearCart = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await CartService.clearCart(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Cart cleared",
      data: result,
    });
  },
);

export const CartController = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
