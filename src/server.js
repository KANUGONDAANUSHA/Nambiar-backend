import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import prisma from "../config/db.js";
import employeeRoutes from "./routes/employee.routes.js";
import eventRoutes from "./routes/event.routes.js";
import templateRoutes from "./routes/template.routes.js";
import emailRoutes from "./routes/email.routes.js";
import { startCronJobs } from "./services/cron.service.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend Running 🚀");
});

app.use("/api/employees", employeeRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/emails", emailRoutes);

async function startServer() {
  await prisma.$connect();
  console.log("DB connected");

  startCronJobs();

  app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
  });
}

startServer();