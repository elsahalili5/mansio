export { createMaintenanceRequestSchema } from "../../backend/src/modules/maintenance/maintenance.schema.ts";

export type {
  CreateMaintenanceRequestInput,
  UpdateMaintenanceStatusInput,
  AssignMaintenanceRequestInput,
  MaintenanceRequestResponse,
} from "../../backend/src/modules/maintenance/maintenance.types.ts";

export { MaintenancePriority } from "../../backend/src/generated/prisma/enums.ts";
