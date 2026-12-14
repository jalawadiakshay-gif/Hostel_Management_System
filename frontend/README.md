# KLE Hostel Portal Frontend

React single-page application for the KLE Hostel Maintenance Portal. See the repository [README](../README.md) for full setup instructions.

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The app uses `/api` by default. Vite proxies that path to the local backend; set `VITE_API_URL` in `.env` when the backend is hosted separately.
