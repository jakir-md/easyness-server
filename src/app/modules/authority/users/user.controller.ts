import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../shared/catchAsync";
import pick from "../../../../shared/pick";
import sendResponse from "../../../../shared/sendResponse";
import { AuthenticatedRequest } from "../../../middlewares/auth";
import { userFilterableFields } from "./user.constant";
import { UserManagementService } from "./user.service";
import { UpdateUserRoleDto, UpdateUserStatusDto } from "./user.validation";

const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, userFilterableFields);
  const paginationOptions = pick(req.query, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);

  const result = await UserManagementService.getAllUsers(
    filters,
    paginationOptions,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Users retrieved successfully",
    meta: result.meta,
    data: {
      stats: result.stats,
      users: result.data,
    },
  });
});

const updateUserRole = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const { role } = UpdateUserRoleDto.parse(req.body);
    const result = await UserManagementService.updateUserRole(
      req.params.id as string,
      req.user!.userId,
      role,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `User role updated to ${role}`,
      data: result,
    });
  },
);

const updateUserStatus = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const { status } = UpdateUserStatusDto.parse(req.body);
    const result = await UserManagementService.updateUserStatus(
      req.params.id as string,
      req.user!.userId,
      status,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message:
        status === "BLOCKED"
          ? "User has been blocked"
          : "User has been unblocked",
      data: result,
    });
  },
);

export const UserManagementController = {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
};
