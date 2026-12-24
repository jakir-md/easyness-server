import { Prisma, UserRole, UserStatus } from "@prisma/client";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { IPaginationOptions } from "../../../../interfaces/pagination";
import ApiError from "../../../errors/ApiError";
import { paginationHelpers } from "../../../helper/paginationHelper";
import { generateSlug } from "../../../../utils/slugGenerator";
import { IUserFilters } from "./user.interface";

const getAllUsers = async (
  filters: IUserFilters,
  options: IPaginationOptions,
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm, role, status } = filters;

  const andConditions: Prisma.UserWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
        { phone: { contains: searchTerm, mode: "insensitive" } },
        { shopName: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (role && ["CUSTOMER", "SELLER", "ADMIN"].includes(role)) {
    andConditions.push({ role: role as UserRole });
  }

  if (status && ["ACTIVE", "BLOCKED"].includes(status)) {
    andConditions.push({ status: status as UserStatus });
  }

  const whereConditions: Prisma.UserWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const allowedSortFields = ["createdAt", "name", "email", "role", "status"];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

  const [users, total, totalUsers, totalSellers, totalBlocked] =
    await Promise.all([
      prisma.user.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy: { [safeSortBy]: sortOrder },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          role: true,
          status: true,
          shopName: true,
          createdAt: true,
          _count: {
            select: {
              products: true,
              orders: true,
            },
          },
        },
      }),
      prisma.user.count({ where: whereConditions }),
      prisma.user.count(),
      prisma.user.count({ where: { role: "SELLER" } }),
      prisma.user.count({ where: { status: "BLOCKED" } }),
    ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    stats: {
      totalUsers,
      totalSellers,
      totalCustomers: Math.max(0, totalUsers - totalSellers),
      totalBlocked,
    },
    data: users,
  };
};

const updateUserRole = async (
  targetUserId: string,
  actingAdminId: string,
  role: UserRole,
) => {
  if (targetUserId === actingAdminId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Administrators cannot change their own role",
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
  });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const nextShopName =
    role === "SELLER" && !existing.shopName
      ? `${existing.name} Studio`
      : existing.shopName;
  const nextShopSlug =
    role === "SELLER" && !existing.shopSlug
      ? generateSlug(nextShopName || existing.name, true)
      : existing.shopSlug;

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: {
      role,
      ...(role === "SELLER"
        ? { shopName: nextShopName, shopSlug: nextShopSlug }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      shopName: true,
      shopSlug: true,
    },
  });

  return updated;
};

const updateUserStatus = async (
  targetUserId: string,
  actingAdminId: string,
  status: UserStatus,
) => {
  if (targetUserId === actingAdminId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Administrators cannot block their own account",
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
  });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { status },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
    },
  });

  return updated;
};

export const UserManagementService = {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
};
