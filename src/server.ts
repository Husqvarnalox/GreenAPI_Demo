import express, { Request, Response } from "express";
import path from "path";
import axios, { AxiosError } from "axios";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5173;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

type Creds = {
  idInstance: string;
  apiTokenInstance: string;
};

type SendMessageBody = Creds & {
  chatId?: string;
  message?: string;
};

type SendFileBody = Creds & {
  chatId?: string;
  urlFile?: string;
  fileName?: string;
};

function requireCreds(body: any): Creds {
  const idInstance = String(body?.idInstance || "").trim();
  const apiTokenInstance = String(body?.apiTokenInstance || "").trim();
  if (!idInstance || !apiTokenInstance) {
    throw new Error("idInstance и apiTokenInstance обязательны");
  }
  return { idInstance, apiTokenInstance };
}

function buildUrl(method: string, creds: Creds) {
  return `https://api.green-api.com/waInstance${creds.idInstance}/${method}/${creds.apiTokenInstance}`;
}

async function forwardRequest<T>(
  method: string,
  creds: Creds,
  payload?: Record<string, unknown>,
) {
  const url = buildUrl(method, creds);
  const response = await axios.request<T>({
    url,
    method: payload ? "POST" : "GET",
    data: payload,
    headers: { "Content-Type": "application/json" },
  });
  return { data: response.data, status: response.status };
}

function handleError(res: Response, error: unknown) {
  const err = error as AxiosError<{ message?: string }>;
  const status = err.response?.status || 500;
  const payload =
    err.response?.data ||
    err.message ||
    "Неизвестная ошибка при обращении к GREEN-API";
  res.status(status).json(payload);
}

app.post("/api/getSettings", async (req: Request, res: Response) => {
  try {
    const creds = requireCreds(req.body);
    const result = await forwardRequest("getSettings", creds);
    res.status(result.status).json(result.data);
  } catch (error) {
    handleError(res, error);
  }
});

app.post("/api/getStateInstance", async (req: Request, res: Response) => {
  try {
    const creds = requireCreds(req.body);
    const result = await forwardRequest("getStateInstance", creds);
    res.status(result.status).json(result.data);
  } catch (error) {
    handleError(res, error);
  }
});

app.post("/api/sendMessage", async (req: Request, res: Response) => {
  try {
    const creds = requireCreds(req.body);
    const { chatId, message } = req.body as SendMessageBody;
    if (!chatId || !message) {
      return res
        .status(400)
        .json({ message: "chatId (или номер) и message обязательны" });
    }
    const result = await forwardRequest("sendMessage", creds, {
      chatId,
      message,
    });
    res.status(result.status).json(result.data);
  } catch (error) {
    handleError(res, error);
  }
});

app.post("/api/sendFileByUrl", async (req: Request, res: Response) => {
  try {
    const creds = requireCreds(req.body);
    const { chatId, urlFile, fileName } = req.body as SendFileBody;
    if (!chatId || !urlFile) {
      return res
        .status(400)
        .json({ message: "chatId (или номер) и urlFile обязательны" });
    }
    const result = await forwardRequest("sendFileByUrl", creds, {
      chatId,
      urlFile,
      fileName: fileName || "file",
    });
    res.status(result.status).json(result.data);
  } catch (error) {
    handleError(res, error);
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`GREEN-API demo server listening on http://localhost:${PORT}`);
});
