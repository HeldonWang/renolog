import { exec } from "node:child_process";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createVite } from "vite";
import { listRemoteModels } from "../agent/provider.ts";
import { AGENT_NAME } from "../agent/placeholder.ts";
import { handleAgentApi } from "./agent-api.ts";
import { ROOT, readEnvFile, saveSettingsPatch } from "./env.ts";
import { publicSettings } from "./settings.ts";

const WEB_ROOT = path.join(ROOT, "web");
const LISTEN_HOST = process.env.HOST || "0.0.0.0";
const OPEN_HOST = "127.0.0.1";

function isHomeLan(address: string): boolean {
  return (
    address.startsWith("192.168.") ||
    address.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(address)
  );
}

function lanUrls(port: number): string[] {
  const urls: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list || []) {
      const family = String(item.family);
      if ((family === "IPv4" || family === "4") && !item.internal && isHomeLan(item.address)) {
        urls.push(`http://${item.address}:${port}/`);
      }
    }
  }
  return urls;
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c as Buffer));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(data)
  });
  res.end(data);
}

async function handleApi(req: http.IncomingMessage, res: http.ServerResponse): Promise<boolean> {
  const url = new URL(req.url || "/", `http://${OPEN_HOST}`);
  if (!url.pathname.startsWith("/api/")) return false;
  if (url.pathname === "/api/health") {
    const settings = publicSettings(readEnvFile());
    json(res, 200, { ok: true, name: "灯光助手", agent: settings.agentStatus, expert: AGENT_NAME });
    return true;
  }
  if (url.pathname === "/api/settings" && req.method === "GET") {
    json(res, 200, publicSettings(readEnvFile()));
    return true;
  }
  if (url.pathname === "/api/settings/models" && req.method === "GET") {
    const settings = readEnvFile();
    if (!settings.apiKey) {
      json(res, 200, { models: [], error: "还没填 Key，只能用常见模型列表。" });
      return true;
    }
    try {
      const models = await listRemoteModels({ baseUrl: settings.baseUrl, apiKey: settings.apiKey });
      json(res, 200, { models });
    } catch (err) {
      json(res, 200, {
        models: [],
        error: err instanceof Error ? err.message : "这家接口没有给出模型列表"
      });
    }
    return true;
  }
  if (url.pathname === "/api/settings" && (req.method === "PUT" || req.method === "POST")) {
    try {
      const patch = JSON.parse((await readBody(req)) || "{}") as {
        baseUrl?: string;
        apiKey?: string;
        model?: string;
      };
      const saved = saveSettingsPatch(patch);
      json(res, 200, publicSettings(saved));
    } catch (err) {
      json(res, 400, { error: err instanceof Error ? err.message : "无法保存设置" });
    }
    return true;
  }
  if (await handleAgentApi(req, res, url, () => readBody(req))) return true;
  json(res, 404, { error: "没有这个接口" });
  return true;
}

export async function start(): Promise<http.Server> {
  const port = Number(process.env.PORT || 9030);
  const vite = await createVite({
    configFile: path.join(ROOT, "vite.config.ts"),
    root: WEB_ROOT,
    server: { middlewareMode: true, host: LISTEN_HOST },
    appType: "mpa"
  });
  const server = http.createServer((req, res) => {
    handleApi(req, res).then((hit) => {
      if (hit) return;
      vite.middlewares(req, res);
    }).catch((err) => {
      json(res, 500, { error: err instanceof Error ? err.message : "服务器出错" });
    });
  });
  await new Promise<void>((resolve) => {
    server.listen(port, LISTEN_HOST, () => resolve());
  });
  const local = `http://${OPEN_HOST}:${port}/`;
  console.log(`灯光助手已打开  ${local}`);
  for (const lan of lanUrls(port)) console.log(`同一 WiFi 手机  ${lan}`);
  console.log("模型接口在本机 .env。不要把端口映射到公网。");
  return server;
}

if (process.argv[1] && path.normalize(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start().then((server) => {
    const address = server.address();
    if (address && typeof address === "object") {
      exec(`open "http://${OPEN_HOST}:${address.port}/"`);
    }
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
