import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { Server } from "socket.io";

export default defineConfig({
  plugins: [
    tailwindcss(), 
    reactRouter(),
    {
      name: "socket-io-plugin",
      configureServer(server) {
        if (!server.httpServer) return;
        const io = new Server(server.httpServer);
        (global as any).io = io;
      },
    },
  ],
  resolve: {
    tsconfigPaths: true,
  },
});