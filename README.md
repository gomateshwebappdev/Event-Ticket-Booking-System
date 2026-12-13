# Eventora Full-Stack Event Ticket Booking System

## Ports

- PostgreSQL: `127.0.0.1:5433`
- FastAPI: `http://127.0.0.1:8013`
- Swagger: `http://127.0.0.1:8013/docs`
- React/Vite: `http://127.0.0.1:5173`

## Database

Database name: `event_ticket_booking`

Existing tables are reused:

- `users`
- `events`
- `bookings`

FastAPI applies safe `IF NOT EXISTS` event-table migrations for:

- `description`
- `image_url`
- `status`
- `updated_at`

FastAPI also seeds the 16 Eventora events with `ON CONFLICT (event_code) DO NOTHING`.
It does not drop or recreate existing tables.

## Backend Setup

```powershell
cd "C:\Users\Sanchita Ghali\Downloads\Event Ticket Booking System\backend"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8013 --reload
```

Backend environment file:

```text
backend/.env
```

Required values:

```text
PGHOST=127.0.0.1
PGPORT=5433
PGDATABASE=event_ticket_booking
PGUSER=postgres
PGPASSWORD=your-local-postgres-password
PSQL_PATH=C:\Program Files\PostgreSQL\18\bin\psql.exe
JWT_SECRET_KEY=your-random-secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

## Frontend Setup

```powershell
cd "C:\Users\Sanchita Ghali\Downloads\Event Ticket Booking System\frontend"
npm install
npm run dev
```

Frontend environment file:

```text
frontend/.env
VITE_API_URL=http://127.0.0.1:8013
```

## One-Command Start

From the project root:

```powershell
cd "C:\Users\Sanchita Ghali\Downloads\Event Ticket Booking System"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\start-all.ps1
```

## Admin Login

Open:

```text
http://127.0.0.1:5173/admin/login
```

Credentials:

```text
Email: admin@eventora.com
Password: Admin@1234
```

## Testing

1. Open Swagger at `http://127.0.0.1:8013/docs`.
2. Register a user through `POST /api/auth/register`.
3. Log in through `POST /api/auth/login`.
4. Copy the returned `access_token`.
5. Use Swagger authorization with `Bearer <access_token>`.
6. Test `GET /api/events/`.
7. Test admin event operations under `/api/admin/events`.
8. Test seat inventory under `/api/admin/seats`.
9. Test booking at `POST /api/bookings/`.
10. Cancel a booking at `DELETE /api/bookings/{booking_id}` or `POST /api/bookings/{booking_id}/cancel`.
