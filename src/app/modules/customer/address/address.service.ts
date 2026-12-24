import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import ApiError from "../../../errors/ApiError";

const getUserAddresses = async (userId: string) => {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
};

const createAddress = async (userId: string, payload: any) => {
  const existingCount = await prisma.address.count({ where: { userId } });
  const shouldBeDefault = payload.isDefault || existingCount === 0;

  return prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        label: payload.label || "Home",
        recipientName: payload.recipientName,
        phone: payload.phone,
        street: payload.street,
        city: payload.city,
        postalCode: payload.postalCode,
        country: payload.country || "Bangladesh",
        isDefault: shouldBeDefault,
      },
    });
  });
};

const updateAddress = async (userId: string, id: string, payload: any) => {
  const existing = await prisma.address.findUnique({ where: { id } });
  if (!existing || existing.userId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Address not found");
  }

  return prisma.$transaction(async (tx) => {
    if (payload.isDefault) {
      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id },
      data: payload,
    });
  });
};

const deleteAddress = async (userId: string, id: string) => {
  const existing = await prisma.address.findUnique({ where: { id } });
  if (!existing || existing.userId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Address not found");
  }

  await prisma.address.delete({ where: { id } });

  if (existing.isDefault) {
    const nextAddress = await prisma.address.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    if (nextAddress) {
      await prisma.address.update({
        where: { id: nextAddress.id },
        data: { isDefault: true },
      });
    }
  }

  return { id };
};

export const AddressService = {
  getUserAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
