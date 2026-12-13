import "dotenv/config";

import express from "express";
import cors from "cors";

import authRoutes from "@modules/auth/auth.routes.ts";
import userRoutes from "@modules/users/user.routes.ts";

const DEFAULT_PORT = 5000;

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

const PORT = Number(process.env.PORT) || DEFAULT_PORT;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
