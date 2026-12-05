# Backend

`npm test` ثم `npm start` (المنفذ 8787، البيانات في `data/`). أو `docker build -t api . && docker run -p 8787:8787 -v apidata:/data api`.
انشره خلف HTTPS على أي استضافة تدعم Node مع قرص دائم، ثم ضع الرابط في التطبيق: الحساب ← الخادم السحابي.

| Method | Path | |
|---|---|---|
| GET | /api/health | |
| POST | /api/auth/register · /api/auth/login | `{u,p}` → `{token}` |
| POST | /api/sync | `{ops:[...]}` (Bearer) |
| GET | /api/sync?since=N | (Bearer) |
| PUT / GET | /api/media/{id} | رفع (Bearer) / قراءة |
