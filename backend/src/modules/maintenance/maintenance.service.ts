import { prisma } from "@lib/prisma.ts";
import { HttpError } from "@lib/http-error.ts";
import { ROLES } from "@lib/roles.ts";
import type { AuthUser } from "@lib/types.ts";
import { TaskStatus } from "@generated/prisma/enums.ts";
import type {
  AssignMaintenanceRequestInput,
  CreateMaintenanceRequestInput,
  UpdateMaintenanceStatusInput,
} from "./maintenance.types.ts";

const MAINTENANCE_ERRORS = {
  NOT_FOUND: new HttpError({ status: 404, message: "Maintenance request not found" }),
  ROOM_NOT_FOUND: new HttpError({ status: 404, message: "Room not found" }),
  STAFF_NOT_FOUND: new HttpError({ status: 404, message: "Staff member not found" }),
  NOT_YOUR_REQUEST: new HttpError({
    status: 403,
    message: "You can only update requests assigned to you",
  }),
  ALREADY_COMPLETED: new HttpError({
    status: 400,
    message: "Cannot reassign a completed request",
  }),
  INVALID_TRANSITION: ({ from, to }: { from: TaskStatus; to: TaskStatus }) =>
    new HttpError({ status: 400, message: `Cannot change status from ${from} to ${to}` }),
};

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  [TaskStatus.PENDING]: [TaskStatus.IN_PROGRESS],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.COMPLETED],
  [TaskStatus.COMPLETED]: [],
};

const userNameSelect = { id: true, first_name: true, last_name: true };

const maintenanceSelect = {
  id: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  created_at: true,
  finished_at: true,
  room: { select: { id: true, room_number: true, floor: true } },
  staff: { select: { id: true, user: { select: userNameSelect } } },
  reported_by: { select: userNameSelect },
};

const getRequestOrThrow = async (id: number) => {
  const request = await prisma.maintenanceRequest.findUnique({ where: { id } });
  if (!request) throw MAINTENANCE_ERRORS.NOT_FOUND;
  return request;
};

const canManageRequests = (user: AuthUser) =>
  user.user_roles.some(
    ({ role }) => role.name === ROLES.ADMIN || role.name === ROLES.MANAGER,
  );

export const MaintenanceService = {
  getAll: async () => {
    return prisma.maintenanceRequest.findMany({
      orderBy: { created_at: "desc" },
      select: maintenanceSelect,
    });
  },

  create: async ({
    data,
    reportedById,
  }: {
    data: CreateMaintenanceRequestInput;
    reportedById: number;
  }) => {
    const room = await prisma.room.findUnique({ where: { id: data.room_id } });
    if (!room) throw MAINTENANCE_ERRORS.ROOM_NOT_FOUND;

    return prisma.maintenanceRequest.create({
      data: {
        ...data,
        description: data.description || null,
        reported_by_id: reportedById,
      },
      select: maintenanceSelect,
    });
  },

  updateStatus: async ({
    id,
    data,
    user,
  }: {
    id: number;
    data: UpdateMaintenanceStatusInput;
    user: AuthUser;
  }) => {
    const request = await getRequestOrThrow(id);

    const isAssignee =
      !!user.staff_profile && user.staff_profile.id === request.staff_id;
    if (!isAssignee && !canManageRequests(user)) {
      throw MAINTENANCE_ERRORS.NOT_YOUR_REQUEST;
    }

    if (!ALLOWED_TRANSITIONS[request.status].includes(data.status)) {
      throw MAINTENANCE_ERRORS.INVALID_TRANSITION({
        from: request.status,
        to: data.status,
      });
    }

    return prisma.maintenanceRequest.update({
      where: { id },
      data: {
        status: data.status,
        finished_at: data.status === TaskStatus.COMPLETED ? new Date() : null,
      },
      select: maintenanceSelect,
    });
  },

  assign: async ({ id, data }: { id: number; data: AssignMaintenanceRequestInput }) => {
    const request = await getRequestOrThrow(id);
    if (request.status === TaskStatus.COMPLETED) {
      throw MAINTENANCE_ERRORS.ALREADY_COMPLETED;
    }

    if (data.staff_id !== null) {
      const staff = await prisma.staff.findUnique({ where: { id: data.staff_id } });
      if (!staff) throw MAINTENANCE_ERRORS.STAFF_NOT_FOUND;
    }

    return prisma.maintenanceRequest.update({
      where: { id },
      data: { staff_id: data.staff_id },
      select: maintenanceSelect,
    });
  },

  delete: async (id: number) => {
    await getRequestOrThrow(id);
    await prisma.maintenanceRequest.delete({ where: { id } });
  },
};
