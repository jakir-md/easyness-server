import http from "http";
import { prisma } from "../lib/prisma";
import app from "./app";
import { EnvVars } from "./config/env";
import { seedPrimaryData } from "./shared/seedPrimaryData";

const startServer = async () => {
  let server: http.Server;

  try {
    await prisma.$connect();
    console.log("Database connected successfully");
    await seedPrimaryData();

    server = http.createServer(app);
    server.listen(EnvVars.PORT, () => {
      console.log(`Easyness server running on port ${EnvVars.PORT}`);
    });

    const exitHandler = async () => {
      await prisma.$disconnect();
      if (server) {
        server.close(() => {
          console.log("Server closed gracefully.");
          process.exit(1);
        });
      } else {
        process.exit(1);
      }
    };

    process.on("uncaughtException", (error) => {
      console.error("Uncaught Exception:", error);
      exitHandler();
    });

    process.on("unhandledRejection", (error) => {
      console.error("Unhandled Rejection:", error);
      exitHandler();
    });
  } catch (error) {
    console.error("Error during server startup:", error);
    process.exit(1);
  }
};

startServer();
