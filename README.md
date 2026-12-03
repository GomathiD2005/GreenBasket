# Greencart

Greencart is a full-stack MERN e-commerce application with a customer storefront, secure authentication, Razorpay payments, an AI shopping assistant, and a complete admin CRM for customers, email delivery, complaints, and reviews.

- **Repository:** https://github.com/GomathiD2005/GreenBasket
- **Frontend:** React 18 + Vite 5 + TailwindCSS
- **Backend:** Node.js + Express
- **Database:** MongoDB Atlas + Mongoose
- **Payments:** Razorpay
- **Email:** SMTP primary + Resend fallback

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Admin Access](#admin-access)
- [CRM and Email System](#crm-and-email-system)
- [API Overview](#api-overview)
- [Scripts and Verification](#scripts-and-verification)
- [Deployment](#deployment)
- [Security Notes](#security-notes)
- [License](#license)

---

## Features

### Customer Storefront

- Responsive product catalog with category filtering, search, and sorting
- Product detail pages with reviews, likes, and related products
- Cart and checkout flow with address capture
- Razorpay payment integration
- Order history, order details, and status tracking
- User profile management
- Password reset flow
- Google and GitHub sign-in support through Firebase
- AI-powered shopping assistant and voice ordering
- Image-based product search with Gemini/OCR fallback
- Public contact/complaint form backed by the CRM

### Admin Dashboard

- Sales, revenue, order, and customer analytics
- Product and category management
- Order management with status updates
- Customer/user management
- Ban, unban, role change, and delete actions
- Review moderation
- CRM customer management
- Complaint queue with assignment and resolution workflow
- Email log viewer and campaign composer

### CRM

- Extends the existing `User` collection instead of creating duplicate customer records
- Customer profile fields: WhatsApp, date of birth, gender, marketing consent, tags, CRM notes, last login
- Customer 360 view with:
  - Orders and lifetime spend
  - Active/open complaints
  - Email history
  - Internal notes
  - Activity timeline
- Customer segments:
  - `New`: no orders yet and account created within 30 days
  - `VIP`: lifetime spend of at least Rs. 5,000 or 5+ orders
  - `Active`: ordered within the last 30 days
  - `At Risk`: last order 31-90 days ago
  - `Inactive`: no recent orders or no orders and account older than 30 days

### Email and Automation

- SMTP as the primary email provider
- Resend as an optional fallback
- Every delivery attempt stored in `EmailLog` with `Sent`, `Failed`, or `Skipped` status
- Transactional templates:
  - Welcome
  - Password reset
  - Order confirmation
  - Payment confirmation
  - Order status
  - Complaint acknowledgement
  - Complaint status update
  - Birthday
  - Promotional campaign
  - Manual admin email
- Promotional campaigns with segment, tag, and marketing-consent targeting
- Optional birthday automation via `ENABLE_EMAIL_AUTOMATION`
- Emails are non-blocking: registration, orders, and payments do not fail if email delivery fails

### Complaints and Reviews

- Public complaint intake with optional logged-in user linking
- Complaint fields: ticket ID, category, priority, status, assignment, resolution notes
- Complaint statuses: `Open`, `In Progress`, `Resolved`, `Closed`
- Priorities: `Low`, `Medium`, `High`, `Urgent`
- Admin assignment to another admin
- Product review moderation with deletion

### Orders

Order statuses include:

- `Pending`
- `Processing`
- `Shipped`
- `Out for Delivery`
- `Delivered`
- `Cancelled`

`Out for Delivery` is supported across admin order management, customer order pages, profile order history, dashboard charts, and chatbot messages.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6 |
| Styling | TailwindCSS 3 |
| State | React Context API |
| HTTP | Axios |
| Icons | React Icons |
| Charts | Recharts |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT, bcryptjs |
| Payments | Razorpay |
| Email | Nodemailer SMTP, Resend fallback |
| Firebase | Google/GitHub auth, image upload |
| AI | Gemini, Tesseract OCR fallback |
| Deployment | Vercel frontend, Render backend |

---

## Project Structure

```text
greenbasket/
├── client/
│   ├── src/
│   │   ├── components/        # Shared, admin, cart, chatbot, layout components
│   │   ├── context/           # Auth and cart context
│   │   ├── pages/
│   │   │   ├── Admin/         # Dashboard, CRM, complaints, reviews, email logs
│   │   │   ├── ContactUs.jsx  # CRM-backed complaint form
│   │   │   └── ...            # Storefront, checkout, account pages
│   │   └── utils/             # Axios client, Firebase config, helpers
│   ├── .env.example
│   └── package.json
├── server/
│   ├── api/                   # Vercel serverless entry
│   ├── controllers/           # Auth, admin, order, payment, CRM
│   ├── middleware/            # JWT auth, optional auth, admin guard
│   ├── models/                # User, Product, Order, EmailLog, Complaint
│   ├── routes/                # API route groups
│   ├── services/              # Email, CRM automation, AI services
│   ├── seed/                  # Seed and admin scripts
│   ├── .env.example
│   └── package.json
├── render.yaml
├── vercel.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas account or a local MongoDB instance
- Razorpay test keys for checkout testing
- Optional: SMTP credentials or a Resend API key for email delivery

### 1. Clone the repository

```bash
git clone https://github.com/GomathiD2005/GreenBasket.git
cd GreenBasket
```

### 2. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure environment variables

```bash
cd server
cp .env.example .env

cd ../client
cp .env.example .env
```

Fill in the values described in [Environment Variables](#environment-variables).

### 4. Run locally

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open:

- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/api/health

The Vite development server proxies `/api` requests to `http://localhost:5000`.

### 5. Seed sample accounts

Create or refresh the demo customer and admin accounts:

```bash
cd server
npm run seed:users
```

Sample login credentials:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo@grncart.com` | `Demo@1234` |
| Admin | `admin@grncart.com` | `Admin@1234` |

These accounts are for local and demo use only. Change or remove them before a public production launch.

### 6. Create a custom admin account

Promote an existing user:

```bash
cd server
node promote-admin.js user@example.com
```

Or create a new admin:

```bash
cd server
node seed/adminSeed.js admin@example.com --create "Admin Name" "StrongPassword123"
```

Log out and log back in after changing a role so the new JWT includes the admin role.

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Express port. Defaults to `5000` |
| `NODE_ENV` | No | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random secret for JWT signing |
| `CLIENT_URL` | Yes | Allowed frontend origin(s), comma-separated |
| `RAZORPAY_KEY_ID` | Yes | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Yes | Razorpay secret |
| `GEMINI_API_KEY` | No | Gemini API key for image search |
| `SMTP_HOST` | No | SMTP host. Enables SMTP email delivery |
| `SMTP_PORT` | No | SMTP port. Defaults to `587` |
| `SMTP_SECURE` | No | `true` for implicit TLS, usually port `465` |
| `SMTP_USER` | No | SMTP username |
| `SMTP_PASS` | No | SMTP password |
| `SMTP_REQUIRE_TLS` | No | Set `true` to require STARTTLS |
| `RESEND_API_KEY` | No | Resend fallback API key |
| `EMAIL_FROM` | No | Verified sender, e.g. `Greencart <noreply@yourdomain.com>` |
| `SUPPORT_EMAIL` | No | Support address shown in email templates |
| `ENABLE_EMAIL_AUTOMATION` | No | Set `true` for birthday automation on long-running server |

### Client (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Production | Backend origin without `/api`; leave empty locally |
| `VITE_FIREBASE_API_KEY` | Optional | Firebase configuration |
| `VITE_FIREBASE_AUTH_DOMAIN` | Optional | Firebase configuration |
| `VITE_FIREBASE_PROJECT_ID` | Optional | Firebase configuration |
| `VITE_FIREBASE_STORAGE_BUCKET` | Optional | Firebase configuration |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Optional | Firebase configuration |
| `VITE_FIREBASE_APP_ID` | Optional | Firebase configuration |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional | Firebase Analytics |

### Email behavior

- If `SMTP_HOST` is set, SMTP is tried first.
- If SMTP is not configured or fails and `RESEND_API_KEY` is set, Resend is tried.
- If neither provider is configured, the email is recorded as `Skipped` in `EmailLog`.
- `EMAIL_FROM` should use a sender verified by the selected provider.
- `ENABLE_EMAIL_AUTOMATION` applies to the long-running Node server, not the Vercel serverless entry.

---

## Admin Access

Admin pages are available under `/admin`:

- `/admin/dashboard`
- `/admin/crm`
- `/admin/customers`
- `/admin/complaints`
- `/admin/reviews`
- `/admin/email-logs`
- `/admin/categories`
- `/admin/products`
- `/admin/orders`
- `/admin/users`
- `/admin/analytics`

All admin API routes require a valid JWT and `role: "admin"`.

Use the seeded demo admin for testing: `admin@grncart.com` / `Admin@1234`. For a customer account, use `demo@grncart.com` / `Demo@1234`.

---

## CRM and Email System

### Customer data

CRM data is stored on the existing `User` model. There is no separate `Customer` collection, so customer identity stays consistent with orders and authentication.

CRM fields include:

- `whatsapp`
- `dateOfBirth`
- `gender`
- `marketingConsent`
- `tags`
- `crmNotes`
- `lastLoginAt`

### Email logs

`EmailLog` records every send attempt:

- Recipient and user reference
- Subject and template
- Category
- Status: `Sent`, `Failed`, `Skipped`
- Provider: `SMTP`, `Resend`, or `None`
- Provider message ID or error message
- Attempt metadata

The admin Email Logs page supports search, status/category filtering, pagination, and a promotional campaign composer.

### Birthday automation

When `ENABLE_EMAIL_AUTOMATION=true`, the server runs birthday checks at startup and every 6 hours. Duplicate same-day birthday emails are skipped unless the admin triggers a forced run.

### Complaint flow

1. Customer submits the public contact form.
2. Backend creates a complaint with a ticket ID and sends an acknowledgement email.
3. Admin reviews, prioritizes, and assigns the complaint.
4. Status changes and resolution notes send a status email to the customer.
5. Resolved and closed complaints record `resolvedAt`.

---

## API Overview

All routes are prefixed with `/api`.

### Authentication

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/forgot-password` | Public |
| POST | `/auth/reset-password/:token` | Public |
| POST | `/auth/google` | Public |
| POST | `/auth/github` | Public |
| GET | `/auth/me` | Protected |
| PUT | `/auth/profile` | Protected |
| PUT | `/auth/change-password` | Protected |

### Storefront

| Method | Route | Access |
| --- | --- | --- |
| GET | `/products` | Public |
| GET | `/products/:id` | Public |
| POST | `/products/:id/reviews` | Protected |
| PUT | `/products/:id/reviews/:reviewId/like` | Protected |
| POST | `/products/image-search` | Public |
| GET | `/categories` | Public |
| POST | `/orders/place` | Protected |
| GET | `/orders/my-orders` | Protected |
| GET | `/orders/:orderId` | Protected |
| POST | `/payment/create-order` | Protected |
| POST | `/payment/verify` | Protected |
| POST | `/chatbot` | Public |
| POST | `/chatbot/voice-order` | Public |
| POST | `/complaints` | Public |

### Admin

| Method | Route | Access |
| --- | --- | --- |
| GET | `/admin/stats` | Admin |
| GET | `/admin/charts/piedata` | Admin |
| GET/POST | `/admin/categories` | Admin |
| PUT/DELETE | `/admin/categories/:id` | Admin |
| GET/POST | `/admin/products` | Admin |
| PUT/DELETE | `/admin/products/:id` | Admin |
| GET | `/admin/orders` | Admin |
| PUT | `/admin/orders/:id/status` | Admin |
| DELETE | `/admin/orders/:id` | Admin |
| GET | `/admin/users` | Admin |
| GET | `/admin/users/:id/orders` | Admin |
| PUT | `/admin/users/:id/role` | Admin |
| PUT | `/admin/users/:id/ban` | Admin |
| DELETE | `/admin/users/:id` | Admin |
| GET | `/admin/analytics` | Admin |

### CRM

| Method | Route | Access |
| --- | --- | --- |
| GET | `/admin/crm/stats` | Admin |
| GET | `/admin/crm/customers` | Admin |
| GET | `/admin/crm/customers/:id` | Admin |
| PUT | `/admin/crm/customers/:id` | Admin |
| POST | `/admin/crm/customers/:id/notes` | Admin |
| DELETE | `/admin/crm/customers/:id/notes/:noteId` | Admin |
| POST | `/admin/crm/customers/:id/emails` | Admin |
| GET | `/admin/crm/email-logs` | Admin |
| POST | `/admin/crm/campaigns` | Admin |
| POST | `/admin/crm/automation/birthday` | Admin |
| GET | `/admin/crm/admins` | Admin |
| GET | `/admin/crm/complaints` | Admin |
| PUT | `/admin/crm/complaints/:id` | Admin |
| GET | `/admin/crm/reviews` | Admin |
| DELETE | `/admin/crm/reviews/:productId/:reviewId` | Admin |

---

## Scripts and Verification

### Server

```bash
cd server
npm run dev        # Start with nodemon
npm start          # Start with Node
npm run seed       # Seed products/categories
npm run seed:users # Seed demo customer and admin accounts
```

### Client

```bash
cd client
npm run dev       # Start Vite dev server
npm run build     # Production build
npm run preview   # Preview production build
```

### Manual verification

```bash
cd server
node --check server.js
node --check controllers/crmController.js
node --check services/emailService.js

cd ../client
npm run build
```

Automated Playwright/E2E tests are not included in this repository.

---

## Deployment

### Backend

- `render.yaml` contains the Render service definition.
- Set all required server environment variables in the Render dashboard.
- Set `CLIENT_URL` to the deployed frontend origin.
- For Vercel serverless deployment, use `server/api/index.js` as the entry point.

### Frontend

- `client/vercel.json` contains the Vercel SPA rewrite.
- Set `VITE_API_URL` to the backend origin without `/api`.
- Add the deployed frontend origin to `CLIENT_URL` on the backend.

---

## Security Notes

- Never commit `.env` files or API keys.
- Sample credentials in this README are for demo/testing only. Rotate or remove them before production.
- Keep `JWT_SECRET`, Razorpay secrets, SMTP passwords, and API keys server-side only.
- The public contact form intentionally uses the backend complaint API instead of exposing EmailJS keys in the frontend.
- Admin routes are protected by JWT authentication and an admin role guard.
- Customer CRM data is only available through admin-only APIs.
- Email delivery attempts are logged for audit and troubleshooting.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
