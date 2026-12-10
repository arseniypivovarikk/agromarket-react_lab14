# AgroMarket API v1.2.0
Express 5 + PostgreSQL; Node 22. npm ci; скопировать .env.example в .env, установить DATABASE_URL и случайный JWT_SECRET ≥32 символов. npm run migrate (все миграции); npm run seed (только локально); npm start.
GET /api/health; GET /api/products; POST /api/auth/register и /login; GET /api/auth/me; POST /api/orders; GET /api/orders/my и /incoming; POST /api/orders/:id/cancel.
GET/POST /api/products/:id/reviews; GET /api/products/:id/reviews/me; PATCH/DELETE /api/reviews/:id. POST/PATCH: {rating: 1–5, text: 1–1000 символов}. JWT и роль buyer для записи; покупка обязательна при создании; UNIQUE и проверка автора.
Тесты: DATABASE_URL на отдельную локальную agromarket_test, npm run migrate дважды, npm test. CI включает чистый PostgreSQL.
Render: npm ci, npm start, DATABASE_URL, JWT_SECRET и CORS_ORIGINS в окружении; сначала миграция Neon, затем код. ИИ использован для исходников, тестов и документации. Реальное ревью и релиз не выполнены.
