# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A buffet restaurant management platform (SaaS) with a Go backend and React frontend. The system handles POS operations, table management, reservations, menu management, ticketing, and revenue reporting.

## Repository Structure

```
buffet-restaurants-platform/
├── server/          # Go backend (Gin + GORM + PostgreSQL)
└── front-end/       # React + TypeScript + Vite frontend
```

## Backend (Go)

### Commands (run from `server/`)

```bash
go run main.go          # Start server on :8082
go test ./tests/...     # Run all tests
go test ./tests/ -run TestCreateMenu  # Run a single test
go build ./...          # Build
```

### Architecture

The backend follows a 3-layer pattern: **Controller → Datasource → Database**

- `main.go` — wires everything together: DB connection, GORM auto-migration, datasource/controller initialization, Gin router setup
- `database/` — GORM PostgreSQL connection singleton (`ConnectDB`, `GetDB`)
- `models/` — GORM model structs (Menu, Order, OrderItem, Reservation, Revenue, Table, Ticket)
- `datasources/` — DB query layer, one struct per domain (e.g. `MenuDatasource`)
- `controllers/` — HTTP handlers, injected with datasource dependencies
- `tests/` — integration-style tests using `testify`, connect against a real Postgres instance

**Default DB**: `host=localhost user=postgres password=postgres dbname=postgres search_path=buffet_db port=5432 sslmode=disable`
Override with `DATABASE_URL` env var.

**API base path**: `/api/v1`

Key cross-domain dependencies:
- `OrderController` holds references to `OrderDS`, `RevenueDS`, and `TableDS` (paying an order updates revenue and table status)
- `PaymentController` handles ticket sales, touching `OrderDS`, `RevenueDS`, `TicketDS`
- `ReservationController` uses `TableDS` to query and reserve available tables

## Frontend (React)

### Commands (run from `front-end/`)

```bash
npm run dev      # Dev server (Vite)
npm run build    # TypeScript check + Vite build
npm run lint     # ESLint
npm run preview  # Preview production build
```

### Architecture

Single-page app with React Router. All pages live in `src/pages/`, shared UI in `src/components/`.

- `src/services/apiClient.ts` — Axios instance pointed at `VITE_API_URL` (defaults to `http://localhost:8082/api/v1`)
- Pages: `ManagerDashboard`, `FloorPlan`, `MenuManagement`, `PaymentManagement`, `Reservations`, `RevenueReport`, `TicketManagement`
- Styling: Tailwind CSS with `clsx` + `tailwind-merge`

Set `VITE_API_URL` in a `.env` file to point the frontend at a different backend.
