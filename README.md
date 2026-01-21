# GREEN-API demo page

Node.js (Express + TypeScript) сервер, который отдает простую страницу проверки методов GREEN-API. Поддержаны вызовы `getSettings`, `getStateInstance`, `sendMessage`, `sendFileByUrl`. Вводите `idInstance` и `ApiTokenInstance`, нажимайте кнопки и смотрите ответ справа.

## Локальный запуск (Node.js + TS)

```bash
npm install
npm run dev   # ts-node-dev, по умолчанию порт 5173
# или для сборки: npm run build && npm start
```

Затем откройте http://localhost:5173 — страница отдается из `public/`, все запросы идут через локальный сервер на GREEN-API.

## Деплой

- Vercel/Render/Fly/другой Node-хостинг: соберите (`npm run build`) и запустите `npm start`.
- Если нужен чистый фронтенд, можно раздавать `/public` как статику и поменять endpoint в `public/app.js` с `/api/...` на прямой вызов GREEN-API (как было раньше).

## Примечания

- Данные инстанса сохраняются только в `localStorage` браузера.
- Для `sendMessage` и `sendFileByUrl` можно вводить `chatId` (с `@c.us`) или телефон — цифры автоматически форматируются в `<digits>@c.us`.
- `sendFileByUrl` должен получать публичный URL файла; имя файла берется из URL.
