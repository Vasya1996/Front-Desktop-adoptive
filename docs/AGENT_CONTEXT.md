# AGENT_CONTEXT — TractionEye Frontend

Обновлено: 2026-02-26

## 1) Что это за продукт
- Telegram Mini App для custodial trust management платформы на TON.
- Трейдеры создают стратегии, инвесторы заводят TON в стратегию.
- Торговля сейчас через StonFi (spot), в будущем планируется StormTrade (perps).
- Custody-логика на бэкенде, фронт не хранит seed-фразы.

Источник: `docs/📘 Technical specificationl.TRUST MANAGEMENT PLATFORM.md`

## 2) Финмодель (кратко)
- Deposit: пользователь подписывает tx, backend верифицирует через indexer.
- Withdraw: backend отправляет TON из strategy wallet, газ ~0.05 TON удерживается.
- Claim: только полный available_profit, partial claim запрещён.
- PnL при partial close считается по доле закрытия позиции.
- Распределение прибыли:
  - 15% трейдер
  - 5% платформа (или 2.5% реферер + 2.5% платформа)
  - 80% участникам сделки по долям

## 3) Ключевые сущности (из спеки)
- Investor
- Strategy
- InvestorStrategy
- Deal
- Payment (tentative)

## 4) Инварианты
- Сумма долей в стратегии = 100%
- balances/profit неотрицательные
- Claim только полный
- Trader не инвестирует в чужие стратегии
- Strategy создаётся с initial deposit

## 5) Текущий фронт-код
- Стек: React + TS + Vite + TON Connect + Telegram Mini Apps SDK
- Основные роуты (`src/navigation/routes.tsx`):
  - `/` `my-strategies`
  - `/social-trade`, `/leaderboard`
  - `/social-trade/open-position`
  - `/social-trade/strategy`
  - `/social-trade/create-strategy`
  - `/social-trade/edit-strategy/:strategyId`
  - `/swap`, `/spot`, `/referral`, `/trader-code`

## 6) Документы с UX/flow
PDF-файлы в `docs/`:
- Basic Concepts.pdf
- Investor flow.pdf
- Investor flow. Claim profit.pdf
- Trader flow. Creating strategy.pdf
- Trader flow. Start first trade.pdf
- Trader flow. Claim profit.pdf
- Deposit withdrawal. Same for trader and investor.pdf

## 7) Что уже запущено локально
- dev server: `http://localhost:5173/`
- команда: `npm run dev -- --host 0.0.0.0 --port 5173`

## 8) Ограничения текущего чтения
- Markdown спецификация прочитана полностью.
- PDF-флоу доступны как исходники, но в этом окружении нет встроенного pdf->text конвертера.
- Для максимального удобства принят рабочий формат: этот файл + исходные PDF в `docs/`.

## 9) Рабочий формат на будущее
Для быстрых итераций по desktop-адаптации:
1. Этот `AGENT_CONTEXT.md` как единая точка входа.
2. Все новые решения/правила добавлять сюда отдельными блоками.
3. При необходимости сделаем ручной `FLOW_MAP.md` (экран -> сценарий -> API -> edge cases).
