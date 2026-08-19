/**
 * dsh-network-mode — host half (Node side)
 *
 * @author CN_ZM
 *
 * Provides a REST surface for switching the DSH webserver bind between
 * localhost (127.0.0.1) and LAN (0.0.0.0), and injects a crypto.randomUUID
 * polyfill into the served index.html so the Web GUI works from a non-secure
 * LAN origin (http://<lan-ip>:3080), where crypto.randomUUID is unavailable.
 *
 * How the switch works:
 *  - The DSH CLI intentionally rejects `--host 0.0.0.0` for safety, but the
 *    webserver schema accepts it. We bypass the CLI by overriding the
 *    `webserver` row's config in the profile's user patch layer
 *    (~/.dsh/profiles/web/cordis.patch.yml). Because a loader patch replaces
 *    the whole config, we always restate BOTH host and port (port keeps the
 *    bundle layer's !!js expression so `--port` still works).
 *  - The change takes effect on the next DSH restart.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir, networkInterfaces } from "node:os";

/** Stable Cordis plugin name. */
export const name = "dsh-network-mode";
/** Services required before routes can mount. */
export const inject = ["webServer"];
/** REST prefix (community convention: /api2 is plugin-owned, bypasses the gateway). */
export const ROUTE_PREFIX = "/api2/network-mode";

/* ── paths ─────────────────────────────────────────────── */

function dshHomePath() {
  return process.env.DSH_HOME ? process.env.DSH_HOME : join(homedir(), ".dsh");
}
function configPath() {
  return join(dshHomePath(), "network-mode.json");
}
function patchFilePath() {
  return join(dshHomePath(), "profiles", "web", "cordis.patch.yml");
}

/* ── config read/write ─────────────────────────────────── */

/** Current mode, defaulting to localhost when unreadable/absent. */
function readConfig() {
  try {
    const raw = readFileSync(configPath(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed.mode === "lan" || parsed.mode === "localhost") return parsed.mode;
  } catch {
    /* fall through to default */
  }
  return "localhost";
}

function writeConfig(mode) {
  mkdirSync(dirname(configPath()), { recursive: true });
  writeFileSync(configPath(), JSON.stringify({ mode }, null, 2), "utf8");
}

/* ── LAN addresses ─────────────────────────────────────── */

/** All non-internal IPv4 addresses of this host. */
function getLanAddresses() {
  const out = [];
  const ifaces = networkInterfaces();
  for (const [ifname, nets] of Object.entries(ifaces)) {
    for (const net of nets ?? []) {
      if (net.family === "IPv4" && !net.internal) {
        out.push({ name: ifname, address: net.address });
      }
    }
  }
  return out;
}

/* ── patch management ──────────────────────────────────── */

/**
 * The webserver override block. The patch layer replaces the whole config of
 * the targeted row, so port MUST be restated or the webserver schema
 * (port required) rejects the row and DSH fails to boot.
 */
function webserverBlock(mode) {
  const host = mode === "lan" ? "0.0.0.0" : "127.0.0.1";
  return (
    "- id: webserver\n" +
    "  config:\n" +
    `    host: '${host}'\n` +
    "    port: !!js ctx.webStartup.port ?? 3080\n"
  );
}

/** Insert/replace the webserver block in the profile's user patch layer. */
function updatePatch(mode) {
  const path = patchFilePath();
  const block = webserverBlock(mode);
  mkdirSync(dirname(path), { recursive: true });
  let content = "";
  if (existsSync(path)) content = readFileSync(path, "utf8");

  const lines = content.split("\n");
  const idx = lines.findIndex((line) => /^\s*- id: webserver\s*$/.test(line));
  if (idx >= 0) {
    // Replace from the webserver row up to (but excluding) the next `- id:` row.
    let end = idx + 1;
    while (end < lines.length && !/^\s*- id: /.test(lines[end])) end++;
    lines.splice(idx, end - idx, ...block.trimEnd().split("\n"));
    content = lines.join("\n");
  } else {
    content = content.trimEnd() + "\n# dsh-network-mode: network mode override\n" + block;
  }
  writeFileSync(path, content, "utf8");
}

/** Full status snapshot for the settings UI. */
function getStatus(trustedHosts = [], bindHost) {
  const mode = readConfig();
  const lanAddresses = getLanAddresses();
  const trusted = Array.isArray(trustedHosts) ? trustedHosts : [];
  // 只有服务实际绑定 0.0.0.0（局域网运行态）才存在"换网未重启 → /api 403"的问题；
  // 本机模式（127.0.0.1）只监听回环，局域网 IP 本来就不通，不该报信任提示。
  const isLanBind = bindHost === "0.0.0.0";
  const untrusted = isLanBind
    ? lanAddresses.map((a) => a.address).filter((ip) => !trusted.includes(ip))
    : [];
  return {
    mode,
    host: isLanBind ? "0.0.0.0" : "127.0.0.1",
    lanAddresses,
    trustedHosts: trusted,
    trustMismatch: untrusted.length > 0,
    untrusted,
    patchPath: patchFilePath(),
    configPath: configPath(),
  };
}

/* ── index.html polyfill (crypto.randomUUID) ───────────── */

/**
 * crypto.randomUUID only exists in secure contexts; a LAN origin reached over
 * plain http is not one. Inject a standards-compatible polyfill built on
 * crypto.getRandomValues (available everywhere) ahead of the app bundle.
 */
const RANDOM_UUID_POLYFILL =
  '<script>if(typeof crypto!=="undefined"&&typeof crypto.randomUUID!=="function"){try{crypto.randomUUID=function(){var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h=Array.prototype.map.call(b,function(x){return x.toString(16).padStart(2,"0")}).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20)}}catch(e){}}</script>';

/** Inject the polyfill into an index.html body (idempotent). */
function injectPolyfill(html) {
  if (html.includes("dsh-network-mode-polyfill")) return html;
  const marker = `<script id="dsh-network-mode-polyfill">`;
  const injected = marker + RANDOM_UUID_POLYFILL.slice(RANDOM_UUID_POLYFILL.indexOf(">") + 1);
  // Put it right after <head> so it runs before any bundle script.
  return html.replace(/<head[^>]*>/i, (m) => m + injected);
}

/* ── REST handlers ─────────────────────────────────────── */

/** Read a JSON request body (bounded). */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error("request body too large"));
        req.destroy?.();
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
    req.on("error", reject);
  });
}

/** Write a JSON response. */
function sendJson(res, status, value) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

/** Mount REST routes; returns the route disposer. */
export function registerRoutes(ctx) {
  const server = ctx.get("webServer");
  if (server === undefined) return () => {};

  // DSH 启动时采样的浏览器信任名单（webRuntime.trustedHosts）。
  const trustedHosts = ctx.get("webRuntime")?.trustedHosts ?? [];
  // 服务实际绑定地址（0.0.0.0 = 局域网运行态；127.0.0.1 = 本机运行态）。
  const bindHost = server.host;

  const statusHandler = async (_req, res) => {
    sendJson(res, 200, { ok: true, value: getStatus(trustedHosts, bindHost) });
  };

  const switchHandler = async (req, res) => {
    try {
      const body = await readJsonBody(req);
      const mode = typeof body.mode === "string" ? body.mode.trim() : "";
      if (mode !== "lan" && mode !== "localhost") {
        sendJson(res, 400, { ok: false, error: { code: "bad-request", message: "mode must be 'lan' or 'localhost'" } });
        return;
      }
      writeConfig(mode);
      updatePatch(mode);
      // 返回完整状态快照（含 trust 信息），前端切换后无需再发一次 status 请求。
      const status = getStatus(trustedHosts, bindHost);
      sendJson(res, 200, {
        ok: true,
        value: {
          ...status,
          restartNeeded: true,
          message: mode === "lan"
            ? "已切换到局域网模式（0.0.0.0）。重启 DSH 服务后，手机可通过 http://<本机IP>:3080 访问。"
            : "已切换到本机模式（127.0.0.1）。重启 DSH 服务后，仅本机可访问。",
        },
      });
    } catch (error) {
      sendJson(res, 400, {
        ok: false,
        error: { code: "bad-request", message: error instanceof Error ? error.message : String(error) },
      });
    }
  };

  const disposers = [
    server.register({ kind: "exact", path: `${ROUTE_PREFIX}/status`, handler: statusHandler }),
    server.register({ kind: "exact", path: `${ROUTE_PREFIX}/switch`, handler: switchHandler }),
  ];
  return () => {
    for (const dispose of disposers) dispose();
  };
}

/** Plugin entry. */
export function apply(ctx) {
  ctx.inject(["webServer", "webRuntime"], (webCtx) => {
    // 启动提示：换网后未重启时，当前网卡 IP 不在 DSH 信任名单 → /api 会被 403。
    try {
      const trusted = webCtx.get("webRuntime")?.trustedHosts ?? [];
      const server = webCtx.get("webServer");
      const status = getStatus(trusted, server?.host);
      if (status.trustMismatch) {
        console.warn(
          `[dsh-network-mode] 检测到当前 IP 不在 DSH 信任名单: ${status.untrusted.join(", ")}。` +
            "换网后请重启 DSH 服务，否则这些地址访问 /api 会被 403 拒绝。"
        );
      }
    } catch {
      /* trust detection is best-effort */
    }

    webCtx.effect(() => {
      const disposers = [];
      // index.html transform: crypto.randomUUID polyfill for non-secure LAN origins.
      const server = webCtx.get("webServer");
      if (server !== undefined && typeof server.tapIndex === "function") {
        const disposeTap = server.tapIndex(injectPolyfill);
        disposers.push(disposeTap);
      }
      // REST surface.
      const disposeRoutes = registerRoutes(webCtx);
      disposers.push(disposeRoutes);
      return () => {
        for (const dispose of disposers) dispose();
      };
    }, "dsh-network-mode: mounts");
  });

  // Keep the user patch layer in sync with the config on boot.
  try {
    updatePatch(readConfig());
  } catch (error) {
    ctx.logger?.warn?.("[dsh-network-mode] patch sync failed: " + (error instanceof Error ? error.message : String(error)));
  }
}
