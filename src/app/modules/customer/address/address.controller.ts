import { Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { AddressService } from "./address.service";
import { CreateAddressDto, UpdateAddressDto } from "./address.validation";

const getMyAddresses = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await AddressService.getUserAddresses(req.user!.userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Addresses retrieved successfully",
      data: result,
    });
  },
);

const createAddress = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CreateAddressDto.parse(req.body);
    const result = await AddressService.createAddress(req.user!.userId, parsed);
    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Address saved successfully",
      data: result,
    });
  },
);

const updateAddress = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateAddressDto.parse(req.body);
    const result = await AddressService.updateAddress(
      req.user!.userId,
      req.params.id as string,
      parsed,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Address updated successfully",
      data: result,
    });
  },
);

const deleteAddress = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await AddressService.deleteAddress(
      req.user!.userId,
      req.params.id as string,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Address deleted successfully",
      data: result,
    });
  },
);

export const AddressController = {
  getMyAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
