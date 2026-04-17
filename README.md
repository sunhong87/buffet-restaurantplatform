# Buffet Restaurant Platform

A full-stack SaaS management platform for buffet restaurants. It covers every operation from the front door to the kitchen — table management, reservations, menu & food-station control, ticket sales, order processing, and daily revenue reporting — with real-time updates via WebSocket and role-based access for all staff types.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Features & Role Permissions](#features--role-permissions)
- [Web View (Desktop)](#web-view-desktop)
- [Mobile View](#mobile-view)
- [Running with Docker](#running-with-docker)
- [Default Accounts](#default-accounts)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Go 1.25 · Gin · GORM · PostgreSQL · JWT · WebSocket |
| Frontend | React 19 · TypeScript · Vite · Tailwind CSS · Axios |
| Infrastructure | Docker Compose · PostgreSQL 16 · Nginx |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Browser / Mobile                    │
│                                                         │
│   ┌──────────────────────┐   ┌────────────────────────┐ │
│   │   Desktop Web App    │   │   Mobile Web App       │ │
│   │   (React + Sidebar)  │   │   (Staff / Counter)    │ │
│   └──────────┬───────────┘   └───────────┬────────────┘ │
└──────────────┼───────────────────────────┼──────────────┘
               │  HTTP + WebSocket          │
               ▼                           ▼
┌──────────────────────────────────────────────────────────┐
│                 Nginx  (port 8081)                       │
│   /             → React SPA                             │
│   /api/*        → proxy → backend:8082                  │
│   /ws           → proxy → backend:8082/ws               │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│              Go Backend  (port 8082)                     │
│                                                          │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │ Controllers│→ │  Datasources │→ │ GORM / PostgreSQL│ │
│  └────────────┘  └──────────────┘  └──────────────────┘ │
│  ┌────────────────────────────────────┐                  │
│  │ WebSocket Hub (real-time events)   │                  │
│  └────────────────────────────────────┘                  │
└──────────────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│              PostgreSQL  (port 5432)                     │
│  Schema: buffet_db                                       │
│  Tables: users · menus · tables · orders · order_items   │
│          tickets · reservations · revenues · tasks       │
│          audit_logs · food_stations · station_dishes     │
└──────────────────────────────────────────────────────────┘
```

---

## Features & Role Permissions

### Feature Map

```
Buffet Restaurant Platform
│
├── Authentication
│   └── JWT login / logout (all roles)
│
├── Manager Dashboard
│   └── Overview: live guests · tables needing cleaning · upcoming bookings
│
├── Floor Plan
│   ├── View all tables with live status (Available / Occupied / Needs_Cleaning)
│   └── Request table cleaning → triggers staff task + WebSocket event
│
├── Menu Management
│   ├── Browse full menu (all roles)
│   └── Create / Edit / Delete items (MANAGER, CHIEF)
│
├── Food Station Management
│   ├── View stations and assigned dishes (all roles)
│   └── Create / Edit / Delete stations · assign or remove dishes (MANAGER, CHIEF)
│
├── Reservations
│   ├── Create reservation with guest info & table assignment
│   ├── Edit, confirm, or cancel reservations
│   └── Query available tables in real time
│
├── Ticket Management
│   ├── Create buffet entry tickets (Adult / Child / Special)
│   └── Set pricing and availability status
│
├── Payment & Order Management
│   ├── Create and manage dine-in orders
│   ├── Add / edit / remove order items
│   ├── Mark orders as paid → auto-updates revenue & table status
│   └── Sell entry tickets (integrated checkout)
│
├── Revenue Report
│   └── Daily revenue totals and ticket counts
│
├── Task Management  (backend-driven)
│   ├── Auto-created on table status change (Clean_Table, Refill_Food)
│   └── Staff marks tasks as Done → table reverts to Available
│
└── Real-time Updates (WebSocket)
    └── Table status changes broadcast to all connected clients
```

### Role Permission Matrix

```
Feature                  │ MANAGER │ STAFF │ COUNTER │ CHIEF
─────────────────────────┼─────────┼───────┼─────────┼───────
Manager Dashboard        │   ✓     │       │         │
Floor Plan               │   ✓     │  ✓    │   ✓     │
Menu (view)              │   ✓     │  ✓    │   ✓     │  ✓
Menu (create/edit/delete)│   ✓     │       │         │  ✓
Food Stations (view)     │   ✓     │  ✓    │   ✓     │  ✓
Food Stations (manage)   │   ✓     │       │         │  ✓
Reservations             │   ✓     │       │   ✓     │
Revenue Report           │   ✓     │       │   ✓     │
Ticket Management        │   ✓     │       │   ✓     │
Payments & Orders        │   ✓     │       │   ✓     │
Task Management          │   ✓     │  ✓    │         │
Mobile Staff View        │   ✓     │  ✓    │   ✓     │  ✓
Mobile Sell Ticket       │   ✓     │       │   ✓     │
```

### Request Flow

```
Client Request
     │
     ▼
[Gin Router]
     │
     ├── POST /api/v1/auth/login ──────────────────► AuthController (public)
     │
     └── /api/v1/* ──► [AuditMiddleware]
                              │
                              ▼
                       [AuthMiddleware]  ← validates JWT
                              │
                              ▼
                       [RequireRole()]   ← checks role
                              │
                              ▼
                         Controller
                              │
                              ▼
                         Datasource  ←→  PostgreSQL
                              │
                    (some operations)
                              ▼
                       WebSocket Hub  →  broadcast to clients
```

---

## Web View (Desktop)

The desktop interface uses a **persistent sidebar** layout accessible at `http://localhost:8081`. Navigation items shown in the sidebar are filtered by the logged-in user's role.

```
┌──────────────┬──────────────────────────────────────────────┐
│              │                                              │
│   Sidebar    │              Main Content Area               │
│              │                                              │
│  Dashboard   │  ┌──────────────────────────────────────┐   │
│  Floor Plan  │  │  Page-specific content renders here  │   │
│  Menu        │  │                                      │   │
│  Stations    │  │  Each page is a full React component │   │
│  Reservations│  │  with its own data fetching,         │   │
│  Tickets     │  │  forms, and tables.                  │   │
│  Payments    │  │                                      │   │
│  Revenue     │  └──────────────────────────────────────┘   │
│              │                                              │
│  [Logout]    │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

| Page | Description |
|---|---|
| **Manager Dashboard** | KPI cards: live guest count, tables needing cleaning, upcoming bookings |
| **Floor Plan** | Visual grid of all tables; click any occupied table to request cleaning |
| **Menu Management** | Card grid of menu items; MANAGER/CHIEF can add, edit, or remove items |
| **Food Station Management** | Manage buffet food stations and the dishes assigned to each station |
| **Reservations** | Table of upcoming bookings; inline create/edit/cancel with table picker |
| **Ticket Management** | List of ticket types with pricing; MANAGER can create or update tickets |
| **Payment Management** | Order list with item-level editing and checkout; integrated ticket sales |
| **Revenue Report** | Chronological table of daily revenue totals and ticket counts |

---

## Mobile View

The platform ships a dedicated **mobile-first interface** at `/staff` — no sidebar, touch-optimized, designed for handheld devices used on the restaurant floor.

```
┌─────────────────────────┐
│   Staff View     Logout │  ← Header with pending task badge
├─────────────────────────┤
│  Tasks │ Tables │Stations│  ← Tab bar (tabs vary by role)
├─────────────────────────┤
│                         │
│   Tab content area      │
│                         │
│   Tasks tab:            │
│   ┌─────────────────┐   │
│   │ Clean T-03   ✓  │   │
│   │ Refill food  ✓  │   │
│   └─────────────────┘   │
│                         │
│   Tables tab:           │
│   Status cards for      │
│   every table           │
│                         │
│   Stations tab:         │
│   Station cards with    │
│   assigned dishes       │
│                         │
└──────────────┬──────────┘
               │  $ (FAB)   ← Floating button → Sell Ticket screen
               ▼
┌─────────────────────────┐
│   Sell Tickets          │
│  ┌───────────────────┐  │
│  │ Adult   ₫150,000  │  │  ← Tap to add to cart
│  │ Child   ₫80,000   │  │
│  └───────────────────┘  │
│  Table:  [dropdown]     │
│  Payment:[Cash/Card/QR] │
│  Total:  ₫230,000       │
│  [Confirm Sale]         │
└─────────────────────────┘
```

| Mobile Route | Roles | Description |
|---|---|---|
| `/staff` | All roles | Tabbed view: pending tasks, live table statuses, food stations |
| `/staff/sell` | MANAGER, COUNTER | Quick ticket sale: pick tickets, assign table, choose payment, confirm |

**Tab visibility by role:**

| Tab | MANAGER | STAFF | COUNTER | CHIEF |
|---|---|---|---|---|
| Tasks | ✓ | ✓ | ✓ | |
| Tables | ✓ | ✓ | ✓ | |
| Stations | ✓ | ✓ | ✓ | ✓ (only tab) |

---

## Running with Docker

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) 24+
- [Docker Compose](https://docs.docker.com/compose/) v2 (bundled with Docker Desktop)

### Start all services

```bash
# Clone the repository (if you haven't already)
git clone <repo-url>
cd buffet-restaurants-platform

# Build images and start all three services in the background
docker compose up --build -d
```

This command:
1. Pulls `postgres:16-alpine` and starts the database
2. Runs `init.sql` to create the `buffet_db` schema
3. Builds the Go binary and starts the backend on port **8082**
4. Builds the React app and serves it via Nginx on port **8081**
5. Seeds all four default user accounts on first startup

### Access the application

| Service | URL |
|---|---|
| Frontend (web app) | http://localhost:8081 |
| Backend API | http://localhost:8082/api/v1 |
| PostgreSQL | localhost:5432 |

### View logs

```bash
# All services
docker compose logs -f

# Single service
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
```

### Stop all services

```bash
docker compose down
```

### Stop and wipe the database volume

```bash
docker compose down -v
```

> **Note:** Removing the volume (`-v`) will delete all data including the seeded accounts. They will be re-created automatically on the next `docker compose up`.

### Rebuild after code changes

```bash
docker compose up --build -d
```

---

## Default Accounts

These accounts are seeded automatically on first startup.

| Username | Password | Role | Access |
|---|---|---|---|
| `admin` | `admin123` | **MANAGER** | Full access to all features |
| `staff1` | `staff123` | **STAFF** | Floor plan, tasks, mobile view |
| `counter1` | `counter123` | **COUNTER** | Reservations, payments, ticket sales, mobile sell |
| `chief1` | `chief123` | **CHIEF** | Menu management, food station management, mobile stations |
