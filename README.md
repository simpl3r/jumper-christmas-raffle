# Jumper Christmas Raffle — Ticket Calculator & Wallet Checker

Лёгкий веб-калькулятор и проверщик кошелька для миссии [Jumper Christmas Raffle](https://jumper.xyz/missions/jumper-christmas-raffle) без зависимостей и сборки.

## Возможности
- **Проверка кошелька (Live API):** загружает завершённые (`DONE`) EVM-транзакции кошелька за период кампании из публичного `https://li.quest/v2/analytics/transfers`, фильтрует по `integrator`, исключает Wrap/Unwrap, Earn/Perps и не-EVM сети, классифицирует транзакции (`1x / 3x / 5x`).
- **Ручной калькулятор (What-If):** симулятор уровня Jumper Pass и объёмов по категориям + быстрая загрузка официального примера со страницы миссии (40 билетов).
- **Аудит транзакций и экспорт JSON:** таблица всех найденных транзакций со ссылками на LI.FI Scan и выгрузка отчёта в JSON.
- **Счётчик использований и проверенных адресов (Prod Analytics):**
  - `POST /api/track` — автоматически (неблокирующе) записывает каждую проверку кошелька: адрес, дату, объёмы (`stable / nonStable / rwa / eligible`), множитель и число транзакций.
  - `GET /api/stats` — закрытый админ-эндпоинт для просмотра и скачивания статистики в JSON.

## Запуск локально
```bash
cd /Users/simpl3rmac/.gemini/antigravity/scratch/jumper-raffle-calculator
python3 server.py
```
- Калькулятор: `http://localhost:8080`
- Локальная статистика: `http://localhost:8080/api/stats` (хранится в `.local_stats.json`)

## Деплой в Prod на Vercel + Upstash Redis
1. Залейте папку проекта в GitHub-репозиторий и импортируйте его в **Vercel** (Framework Preset: `Other`, Build Command: пусто, Output Directory: `.`).
2. В настройках проекта Vercel → **Storage** (или **Marketplace**) подключите **Upstash Redis** — Vercel автоматически добавит переменные:
   - `UPSTASH_REDIS_REST_URL` (или `KV_REST_API_URL`)
   - `UPSTASH_REDIS_REST_TOKEN` (или `KV_REST_API_TOKEN`)
3. В Vercel → **Settings → Environment Variables** добавьте секретный токен для админ-эндпоинта:
   - `STATS_ADMIN_TOKEN` = длинная случайная строка (например, сгенерированная через `openssl rand -hex 24`).
4. После деплоя статистика доступна только с токеном:
   - Просмотр JSON:
     `GET https://<your-domain>/api/stats?token=<STATS_ADMIN_TOKEN>`
     (или с заголовком `Authorization: Bearer <STATS_ADMIN_TOKEN>`)
   - Сортировка кошельков: `&sort=recent` (по умолчанию), `&sort=checks` (по числу проверок), `&sort=volume` (по eligible-объёму).
   - Скачать как файл: `&download=1`.
