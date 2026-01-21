const API_BASE = "/api";

const idInput = document.getElementById("idInstance");
const tokenInput = document.getElementById("apiTokenInstance");
const stateBtn = document.getElementById("btnState");
const settingsBtn = document.getElementById("btnSettings");
const sendMessageBtn = document.getElementById("btnSendMessage");
const sendFileBtn = document.getElementById("btnSendFile");
const responseBox = document.getElementById("responseBox");
const copyBtn = document.getElementById("copyResponse");
const clearResponseBtn = document.getElementById("clearResponse");
const statusText = document.getElementById("statusText");

const chatIdInput = document.getElementById("chatId");
const messageInput = document.getElementById("messageText");

const fileChatIdInput = document.getElementById("fileChatId");
const fileUrlInput = document.getElementById("fileUrl");

const STORAGE_KEY = "greenApiCredentials";

function loadCredentials() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const parsed = JSON.parse(stored);
    idInput.value = parsed.idInstance || "";
    tokenInput.value = parsed.apiTokenInstance || "";
    updateStatus();
  } catch (err) {
    console.warn("Unable to read saved credentials", err);
  }
}

function saveCredentials() {
  const data = {
    idInstance: idInput.value.trim(),
    apiTokenInstance: tokenInput.value.trim(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  updateStatus();
}

function requireCreds() {
  const idInstance = idInput.value.trim();
  const apiTokenInstance = tokenInput.value.trim();
  if (!idInstance || !apiTokenInstance) {
    throw new Error("Заполните idInstance и ApiTokenInstance");
  }
  return { idInstance, apiTokenInstance };
}

function updateStatus(text) {
  if (!statusText) return;
  statusText.textContent = text || "";
}

async function callApi(endpoint, payload = {}) {
  const creds = requireCreds();
  const body = { ...creds, ...payload };
  const res = await fetch(`${API_BASE}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (err) {
    data = text;
  }

  if (!res.ok) {
    const err = new Error(
      data?.message || data?.error || `Ошибка ${res.status}`,
    );
    err.status = res.status;
    err.payload = data;
    throw err;
  }

  return { data, status: res.status };
}

function setLoading(btn, isLoading, label) {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.label = btn.textContent;
    btn.textContent = label || "Выполняется…";
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.label || btn.textContent;
    btn.disabled = false;
  }
}

function buildTarget(value) {
  const trimmed = value.trim();
  if (!trimmed) return {};
  if (trimmed.includes("@")) return { chatId: trimmed };
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return {};
  // Автоформат: если введен только номер, отправляем как chatId с @c.us
  return { chatId: `${digits}@c.us` };
}

function deriveFileName(urlValue, fallback = "file") {
  try {
    const u = new URL(urlValue);
    const name = u.pathname.split("/").filter(Boolean).pop();
    return name || fallback;
  } catch {
    const rough = urlValue.split("/").filter(Boolean).pop();
    return rough || fallback;
  }
}

function prependResponse(label, payload, meta = {}) {
  const time = new Date().toLocaleTimeString();
  const status = meta.status ? ` (HTTP ${meta.status})` : "";
  const body =
    typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  const next = `[${time}] ${label}${status}\n${body}\n\n${responseBox.value}`;
  responseBox.value = next.trim();
}

async function handleGetState() {
  try {
    setLoading(stateBtn, true, "Получаю...");
    const { data, status } = await callApi("getStateInstance");
    prependResponse("getStateInstance", data, { status });
    updateStatus(data.stateInstance || "Статус получен");
  } catch (err) {
    prependResponse("getStateInstance — ошибка", err.payload || err.message, {
      status: err.status,
    });
    updateStatus("Ошибка запроса");
  } finally {
    setLoading(stateBtn, false);
  }
}

async function handleGetSettings() {
  try {
    setLoading(settingsBtn, true, "Получаю...");
    const { data, status } = await callApi("getSettings");
    prependResponse("getSettings", data, { status });
    updateStatus("Настройки получены");
  } catch (err) {
    prependResponse("getSettings — ошибка", err.payload || err.message, {
      status: err.status,
    });
    updateStatus("Ошибка запроса");
  } finally {
    setLoading(settingsBtn, false);
  }
}

async function handleSendMessage() {
  try {
    setLoading(sendMessageBtn, true, "Отправка...");
    const target = buildTarget(chatIdInput.value);
    const message = messageInput.value.trim();
    if (!Object.keys(target).length) {
      throw new Error("Введите chatId (с @c.us) или номер телефона");
    }
    if (!message) {
      throw new Error("Введите текст сообщения");
    }
    const payload = { ...target, message };
    const { data, status } = await callApi("sendMessage", payload);
    prependResponse("sendMessage", data, { status });
    updateStatus("Сообщение отправлено");
  } catch (err) {
    prependResponse("sendMessage — ошибка", err.payload || err.message, {
      status: err.status,
    });
    updateStatus("Ошибка запроса");
  } finally {
    setLoading(sendMessageBtn, false);
  }
}

async function handleSendFile() {
  try {
    setLoading(sendFileBtn, true, "Отправка...");
    const target = buildTarget(fileChatIdInput.value);
    const urlFile = fileUrlInput.value.trim();
    if (!Object.keys(target).length) {
      throw new Error("Введите chatId (с @c.us) или номер телефона");
    }
    if (!urlFile) {
      throw new Error("Укажите URL файла");
    }
    const fileName = deriveFileName(urlFile, "file");
    const payload = {
      ...target,
      urlFile,
      fileName,
    };
    const { data, status } = await callApi("sendFileByUrl", payload);
    prependResponse("sendFileByUrl", data, { status });
    updateStatus("Файл отправлен");
  } catch (err) {
    prependResponse("sendFileByUrl — ошибка", err.payload || err.message, {
      status: err.status,
    });
    updateStatus("Ошибка запроса");
  } finally {
    setLoading(sendFileBtn, false);
  }
}

function copyResponse() {
  if (!responseBox.value.trim()) return;
  navigator.clipboard
    .writeText(responseBox.value)
    .then(() => updateStatus("Ответ скопирован"))
    .catch(() => updateStatus("Не удалось скопировать"));
}

function clearResponse() {
  responseBox.value = "";
}

// Event wiring
stateBtn.addEventListener("click", handleGetState);
settingsBtn.addEventListener("click", handleGetSettings);
sendMessageBtn.addEventListener("click", handleSendMessage);
sendFileBtn.addEventListener("click", handleSendFile);
copyBtn.addEventListener("click", copyResponse);
clearResponseBtn.addEventListener("click", clearResponse);

idInput.addEventListener("input", saveCredentials);
tokenInput.addEventListener("input", saveCredentials);

loadCredentials();
updateStatus();
