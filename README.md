# Campus Marketplace

A full-stack college marketplace web application with role-based authentication (**Admin**, **Buyer**, and **Seller**), built with **React.js**, **Node.js**, **Express.js**, and **MySQL**.

## Folder Structure

- `backend/` — Express API, MySQL connection pool, JWT + bcryptjs auth, role-based middleware, product image uploads, and database initialization script (`scripts/initDb.js`).
- `frontend/` — React + Vite SPA using React Router, AuthContext, reusable role-selection & login components, student registration, and dedicated Admin, Buyer, and Seller dashboards.

## Setup & Running Locally

### 1. Start MySQL
Ensure MySQL is running on `localhost:3306` (e.g., via XAMPP Control Panel -> Start MySQL).
Configure `backend/.env` if your MySQL username or password differs from the defaults (`root` / empty password).

### 2. Initialize Database & Seed Accounts
```bash
cd backend
npm install
npm run init-db
npm start
```
Backend API runs on `http://localhost:5000`.

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## Seeded Accounts (MySQL)

| Role | Login Identifier | Password | Redirect Target |
| --- | --- | --- | --- |
| Admin | `admin` or `admin@campusmarket.edu` | `Admin@123` | `/admin/dashboard` |
| Buyer | `REG2026001` or `aarav.menon@campus.edu` | `Buyer@123` | `/buyer/dashboard` |
| Seller | `REG2026002` or `priya.nair@campus.edu` | `Seller@123` | `/seller/dashboard` |

New students can register as **Buyer** or **Seller** via `/register`. Admin accounts can only be provisioned by an existing authorized administrator.
