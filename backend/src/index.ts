import "dotenv/config";

import express from "express";
import cors from "cors";

import authRoutes from "@modules/auth/auth.routes.ts";
import userRoutes from "@modules/users/user.routes.ts";
import staffRoutes from "@modules/staff/staff.routes.ts";
import guestRoutes from "@modules/guest/guest.routes.ts";
import invoiceRoutes from "@modules/invoice/invoice.routes.ts";
import paymentRoutes from "@modules/payment/payment.routes.ts";
import reservationRoutes from "@modules/reservation/reservation.routes.ts";
import serviceOrderRoutes from "@modules/serviceOrders/serviceOrders.routes.ts";
import amenityRoutes from "@modules/rooms/amenity/amenity.routes.ts";
import bedRoutes from "@modules/rooms/bed/bed.routes.ts";
import roomRoutes from "@modules/rooms/room/room.routes.ts";
import roomTypeRoutes from "@modules/rooms/roomType/roomType.routes.ts";
import serviceCategoryRoutes from "@modules/extraServices/serviceCategory/serviceCategory.routes.ts";
import extraServiceRoutes from "@modules/extraServices/extraService/extraService.routes.ts";
import cleaningTaskRoutes from "@modules/cleaningTask/cleaningTask.routes.ts";
import maintenanceRoutes from "@modules/maintenance/maintenance.routes.ts";
import reportsRoutes from "@modules/reports/reports.routes.ts";
import analyticsRoutes from "@modules/analytics/analytics.routes.ts";
import eventsRoutes from "@modules/events/events.routes.ts";
import { EventsService } from "@modules/events/events.service.ts";
import reviewRoutes from "@modules/review/review.routes.ts";
import mealPlanRoutes from "@modules/mealPlan/mealPlan.routes.ts";

const DEFAULT_PORT = 5000;

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/guests", guestRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/service-orders", serviceOrderRoutes);
app.use("/api/amenities", amenityRoutes);
app.use("/api/beds", bedRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/room-types", roomTypeRoutes);
app.use("/api/service-categories", serviceCategoryRoutes);
app.use("/api/extra-services", extraServiceRoutes);
app.use("/api/cleaning-tasks", cleaningTaskRoutes);
app.use("/api/maintenance-requests", maintenanceRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/meal-plans", mealPlanRoutes);

const PORT = Number(process.env.PORT) || DEFAULT_PORT;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  void EventsService.start();
});
