# AgroMarket — Vercel full-stack
Инструкция запуска и деплоя: [VERCEL.md](VERCEL.md). React и API размещаются в одном проекте.

# AgroMarket v1.2.0 — итоговый full-stack проект
React + Vite, Express 5, PostgreSQL, JWT, Zod, Vitest, MSW, Playwright.
Сохраняет корзину, заказы, фермерский кабинет из ЛР13. Новая фича — отзывы после оформления неотменённого заказа; проверка права в момент публикации, последующая отмена не удаляет исторический отзыв. Рейтинг вычисляется из БД.
## Запуск
Node 22+, Docker/PostgreSQL 16. В корне: docker compose up -d.
В agromarket-server: npm ci, скопировать .env.example в .env, задать случайный JWT_SECRET >=32 символов. Затем npm run migrate (все SQL по порядку), npm run seed, npm start.
В корне: npm ci, npm run dev. localhost:5173. API localhost:3000/api. Локальный фермер: farmer@agromarket.kz / Farmer-demo-123. Покупатель регистрируется сам.
## Проверка
Клиент: npm test && npm run build.
API: создать отдельную локальную agromarket_test (docker compose exec db createdb -U agro agromarket_test), задать DATABASE_URL на неё, npm run migrate дважды, npm test. Никогда не направлять тесты на Neon.
E2E: запустить API с базой разработки, клиент, npx playwright install chromium, npm run e2e. Для production только npm run e2e:smoke с E2E_BASE_URL.
## Контракт
См. ISSUE-FINAL.md и docs/Postman.json. API заказов: README-LAB13.md.
## GitHub / релиз
В одном архиве клиент и API. Для двух репозиториев отдельно загрузить содержимое agromarket-server (включая .github); из клиентского удалить вложенный сервер и jobs api и e2e из CI (E2E запускать локально с обоими репозиториями). Создать feat/reviews, issue и draft PR; согласовать с преподавателем. После зелёного CI и ревью создать снимок Neon, применить 014_reviews.sql, затем API Render, затем Vercel. CORS_ORIGINS — точный URL фронта, VITE_API_URL — HTTPS URL API с /api. JWT_SECRET и DATABASE_URL только в окружении. Smoke, затем тег и релиз v1.2.0. При откате кода не удалять таблицу reviews.
## Честность
ИИ использован для подготовки кода, тестов, анализа и документации. Реальные PR, ревью, продакшен и релиз должны быть выполнены владельцами аккаунтов; не выдаются за завершённые. См. docs/DEFENSE.md.
