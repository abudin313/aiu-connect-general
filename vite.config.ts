import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isWindows = process.platform === "win32";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: isWindows
      ? [
          {
            name: "disable-lovable-mcp-on-windows",
            enforce: "pre",
            configResolved(config) {
              const idx = config.plugins.findIndex((p) =>
                p.name?.includes("mcp")
              );
              if (idx !== -1) {
                (config.plugins as any[]).splice(idx, 1);
              }
            },
          },
        ]
      : [],
  },
});