import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Connect } from "vite";
import { localApiOrigin } from "./src/services/localApi.ts";

const localPeerOnly: Connect.NextHandleFunction = (request, response, next) => {
  const socket = "socket" in request ? request.socket : undefined;
  const peer =
    socket && typeof socket === "object" && "remoteAddress" in socket
      ? socket.remoteAddress
      : undefined;
  if (
    typeof peer === "string" &&
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer)
  ) {
    next();
    return;
  }
  response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("The workspace preview accepts loopback clients only.");
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "ETL_DEV_");
  const target = localApiOrigin(
    env.ETL_DEV_API_TARGET || "http://127.0.0.1:8000",
  );
  const proxy = { "/api": target, "/health": target };

  return {
    plugins: [
      {
        name: "workspace-loopback",
        configureServer(server) {
          server.middlewares.use(localPeerOnly);
        },
        configurePreviewServer(server) {
          server.middlewares.use(localPeerOnly);
        },
      },
      react(),
      tailwindcss(),
    ],
    server: { proxy },
    preview: { proxy },
  };
});
