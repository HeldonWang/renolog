import { $, mountChrome, toast } from "./nav.ts";

mountChrome("expert");

const ROOM_KEY = "lighting.roomContext";
const SESSION_KEY = "lighting.sessionId";

type RoomContext = {
  lengthM: number;
  widthM: number;
  ceilingM: number;
  room: string;
  summary?: string;
};

const log = $("log");
const statusLine = $("statusLine");
const input = $<HTMLInputElement>("chatInput");
const sendBtn = $<HTMLButtonElement>("sendBtn");
const form = $<HTMLFormElement>("chatForm");

let sessionId = sessionStorage.getItem(SESSION_KEY) || "";
let roomContext: RoomContext | undefined;
let busy = false;

function addBubble(role: "user" | "assistant" | "status", text: string): HTMLElement {
  const el = document.createElement("div");
  el.className = `chat-bubble chat-${role}`;
  el.textContent = text;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function addWaitingBubble(): HTMLElement {
  const el = document.createElement("div");
  el.className = "chat-bubble chat-assistant is-waiting";
  el.setAttribute("aria-busy", "true");
  el.setAttribute("aria-label", "灯师傅正在想");
  el.innerHTML = '<span class="chat-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function readRoom(): RoomContext | undefined {
  try {
    const raw = sessionStorage.getItem(ROOM_KEY);
    if (!raw) return undefined;
    return JSON.parse(raw) as RoomContext;
  } catch {
    return undefined;
  }
}

async function boot(): Promise<void> {
  const settings = await fetch("/api/settings").then((r) => r.json());
  roomContext = readRoom();
  if (!settings.hasKey) {
    statusLine.textContent = "还没填 API Key。去设置页粘贴后就能聊。计算器现在就能用。";
    input.disabled = true;
    sendBtn.disabled = true;
    return;
  }
  if (roomContext?.summary) {
    statusLine.textContent = `带着这一间来的：${roomContext.summary}`;
    addBubble("status", `可以追问「再暗一点」或「只要吸顶行不行」。`);
  } else {
    statusLine.textContent = "灯师傅在。问某一间怎么亮、色温怎么选。";
  }
}

async function send(): Promise<void> {
  const text = input.value.trim();
  if (!text || busy) return;
  busy = true;
  sendBtn.disabled = true;
  input.value = "";
  addBubble("user", text);
  const assistant = addWaitingBubble();
  try {
    const res = await fetch("/api/agent/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, sessionId, roomContext })
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "灯师傅没接上");
    }
    const reader = res.body?.getReader();
    if (!reader) throw new Error("没有流式回复");
    const decoder = new TextDecoder();
    let buffer = "";
    let acc = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const block of parts) {
        const ev = block.match(/^event: (\w+)/m)?.[1];
        const dataLine = block.split("\n").find((line) => line.startsWith("data: "));
        if (!ev || !dataLine) continue;
        const data = JSON.parse(dataLine.slice(6)) as {
          sessionId?: string;
          text?: string;
          message?: string;
        };
        if (ev === "session" && data.sessionId) {
          sessionId = data.sessionId;
          sessionStorage.setItem(SESSION_KEY, sessionId);
        }
        if (ev === "token" && data.text) {
          if (assistant.classList.contains("is-waiting")) {
            assistant.classList.remove("is-waiting");
            assistant.removeAttribute("aria-busy");
            assistant.removeAttribute("aria-label");
            assistant.textContent = "";
          }
          acc += data.text;
          assistant.textContent = acc;
          log.scrollTop = log.scrollHeight;
        }
        if (ev === "error") throw new Error(data.message || "灯师傅这次没接上。");
      }
    }
    if (!acc) assistant.textContent = "我没听清。请再说一次这一间怎么亮。";
    assistant.classList.remove("is-waiting");
    assistant.removeAttribute("aria-busy");
  } catch (ex) {
    assistant.classList.remove("is-waiting");
    assistant.removeAttribute("aria-busy");
    assistant.textContent = ex instanceof Error ? ex.message : "灯师傅这次没接上。";
  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  void send();
});

$("newChat").addEventListener("click", () => {
  sessionId = "";
  sessionStorage.removeItem(SESSION_KEY);
  log.innerHTML = "";
  toast("已开新对话");
  statusLine.textContent = roomContext?.summary ? `还带着：${roomContext.summary}` : "新对话。问某一间怎么亮。";
});

void boot();
