# Men Clothes Tailor Management System

## 1. Introduction

This system is a **web-based management system** designed for *men’s clothing tailors*. The main purpose of the system is to simplify the management of customers, clothing measurements, orders, and payments.

The system replaces the traditional paper-based method, which is prone to errors, with a modern, reliable, and efficient digital solution.

---

## 2. System Objectives

* To store customer information securely
* To record and manage men’s clothing measurements
* To manage tailoring orders efficiently
* To track the status of each order
* To reduce errors and save time

---

## 3. User Roles

### 3.1 Admin (Tailor / Owner)

* Add and manage customers
* Create and manage orders
* View and update measurements
* Track order status
* Manage payments

### 3.2 Staff (Optional – Future Use)

* View orders
* Update order status

---

## 4. Functional Requirements

### 4.1 Customer Management

* Add new customers
* View customer list
* Update customer details

### 4.2 Measurements Management

The system stores measurements such as:

* Shoulder
* Chest
* Waist
* Length
* Sleeve

Each customer has their own unique set of measurements.

### 4.3 Order Management

* Create new orders
* Select clothing type (Qamis, Suit, Trousers)
* Specify quantity
* Set delivery date

### 4.4 Order Status Tracking

* Pending
* Cutting
* Sewing
* Ready
* Delivered

### 4.5 Payment Management

* Total price
* Paid amount
* Remaining balance
* Payment status (Paid / Unpaid)

---

## 5. Non-Functional Requirements

* The system should be easy to use
* The system should be secure
* The system should work on all modern browsers
* The database should be reliable and scalable

---

## 6. Technology Stack (MERN Stack Only)

This project is implemented using the **MERN Stack**, focusing strictly on **Frontend and Backend development**.

* **Frontend:** React (UI, components, state management)
* **Backend:** Node.js + Express (REST APIs, authentication, business logic)
* **Database:** MongoDB (NoSQL database)
* **Authentication:** JWT-based authentication

The system does not rely on any external or third-party backend services. All logic is handled within the MERN stack architecture.

---

## 7. Database Design (Tables)

### 7.1 Users Table

Stores system users (admin/staff).

| Field Name | Data Type      | Description           |
| ---------- | -------------- | --------------------- |
| id         | INT / ObjectId | Primary key           |
| username   | VARCHAR        | Login username        |
| password   | VARCHAR        | Encrypted password    |
| role       | VARCHAR        | admin / staff         |
| created_at | DATETIME       | Account creation date |

---

### 7.2 Customers Table

Stores customer information.

| Field Name | Data Type      | Description   |
| ---------- | -------------- | ------------- |
| id         | INT / ObjectId | Primary key   |
| full_name  | VARCHAR        | Customer name |
| phone      | VARCHAR        | Phone number  |
| address    | VARCHAR        | Address       |
| created_at | DATETIME       | Date added    |

---

### 7.3 Measurements Table

Stores clothing measurements for each customer.

| Field Name  | Data Type      | Description             |
| ----------- | -------------- | ----------------------- |
| id          | INT / ObjectId | Primary key             |
| customer_id | INT / ObjectId | Foreign key (Customers) |
| shoulder    | FLOAT          | Shoulder size           |
| chest       | FLOAT          | Chest size              |
| waist       | FLOAT          | Waist size              |
| length      | FLOAT          | Clothing length         |
| sleeve      | FLOAT          | Sleeve length           |

---

### 7.4 Orders Table

Stores tailoring orders.

| Field Name    | Data Type      | Description                                    |
| ------------- | -------------- | ---------------------------------------------- |
| id            | INT / ObjectId | Primary key                                    |
| customer_id   | INT / ObjectId | Foreign key (Customers)                        |
| cloth_type    | VARCHAR        | Qamis / Suit / Trousers                        |
| quantity      | INT            | Number of items                                |
| delivery_date | DATE           | Expected delivery                              |
| status        | VARCHAR        | Pending / Cutting / Sewing / Ready / Delivered |
| total_price   | DECIMAL        | Total cost                                     |
| created_at    | DATETIME       | Order date                                     |

---

### 7.5 Payments Table

Stores payment details.

| Field Name       | Data Type      | Description          |
| ---------------- | -------------- | -------------------- |
| id               | INT / ObjectId | Primary key          |
| order_id         | INT / ObjectId | Foreign key (Orders) |
| paid_amount      | DECIMAL        | Amount paid          |
| remaining_amount | DECIMAL        | Balance              |
| payment_status   | VARCHAR        | Paid / Unpaid        |
| payment_date     | DATETIME       | Date of payment      |

---

## 8. Future Enhancements

* WhatsApp / SMS notifications
* Mobile application
* Reports (daily, weekly, monthly)
* Support for multiple tailors

---

## 8. API Endpoints (REST API Design)

Below are the suggested RESTful API endpoints for the Men Clothes Tailor Management System.

---

### 8.1 Authentication APIs

| Method | Endpoint         | Description          |
| ------ | ---------------- | -------------------- |
| POST   | /api/auth/login  | Login admin or staff |
| POST   | /api/auth/logout | Logout user          |

---

### 8.2 Users APIs (Admin only)

| Method | Endpoint       | Description     |
| ------ | -------------- | --------------- |
| POST   | /api/users     | Create new user |
| GET    | /api/users     | Get all users   |
| GET    | /api/users/:id | Get single user |
| PUT    | /api/users/:id | Update user     |
| DELETE | /api/users/:id | Delete user     |

---

### 8.3 Customers APIs

| Method | Endpoint           | Description          |
| ------ | ------------------ | -------------------- |
| POST   | /api/customers     | Add new customer     |
| GET    | /api/customers     | Get all customers    |
| GET    | /api/customers/:id | Get customer details |
| PUT    | /api/customers/:id | Update customer      |
| DELETE | /api/customers/:id | Delete customer      |

---

### 8.4 Measurements APIs

| Method | Endpoint                      | Description               |
| ------ | ----------------------------- | ------------------------- |
| POST   | /api/measurements             | Add measurements          |
| GET    | /api/measurements/:customerId | Get customer measurements |
| PUT    | /api/measurements/:id         | Update measurements       |
| DELETE | /api/measurements/:id         | Delete measurements       |

---

### 8.5 Orders APIs

| Method | Endpoint               | Description         |
| ------ | ---------------------- | ------------------- |
| POST   | /api/orders            | Create new order    |
| GET    | /api/orders            | Get all orders      |
| GET    | /api/orders/:id        | Get order details   |
| PUT    | /api/orders/:id        | Update order        |
| PATCH  | /api/orders/:id/status | Update order status |
| DELETE | /api/orders/:id        | Delete order        |

---

### 8.6 Payments APIs

| Method | Endpoint               | Description          |
| ------ | ---------------------- | -------------------- |
| POST   | /api/payments          | Add payment          |
| GET    | /api/payments/:orderId | Get payment by order |
| PUT    | /api/payments/:id      | Update payment       |

---

### 8.7 Reports APIs (Optional)

| Method | Endpoint             | Description           |
| ------ | -------------------- | --------------------- |
| GET    | /api/reports/daily   | Daily orders report   |
| GET    | /api/reports/monthly | Monthly orders report |

---

## 8. Folder Structure (MERN Stack)

Below is a clean and beginner‑friendly folder structure for the Men Clothes Tailor Management System using **MERN Stack**.

---

### 8.1 Backend (Node.js + Express)

```
backend/
│── server.js
│── package.json
│── .env
│
├── config/
│   ├── db.js            # MongoDB connection
│   └── jwt.js           # JWT configuration
│
├── models/
│   ├── User.js
│   ├── Customer.js
│   ├── Measurement.js
│   ├── Order.js
│   └── Payment.js
│
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── customerController.js
│   ├── measurementController.js
│   ├── orderController.js
│   └── paymentController.js
│
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── customerRoutes.js
│   ├── measurementRoutes.js
│   ├── orderRoutes.js
│   └── paymentRoutes.js
│
├── middleware/
│   ├── authMiddleware.js    # JWT verification
│   └── roleMiddleware.js    # Admin / Staff check
│
└── utils/
    └── generateToken.js
```

---

### 8.2 Frontend (React)

```
frontend/
│── package.json
│── public/
│── src/
│   ├── api/
│   │   └── axios.js
│   │
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Sidebar.jsx
│   │   └── ProtectedRoute.jsx
│   │
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Customers.jsx
│   │   ├── Orders.jsx
│   │   ├── Payments.jsx
│   │   └── Measurements.jsx
│   │
│   ├── context/
│   │   └── AuthContext.jsx
│   │
│   ├── hooks/
│   │   └── useAuth.js
│   │
│   ├── App.jsx
│   └── main.jsx
```

---

## 9. Authentication Flow (JWT Based)

### Step 1: User Login

* Admin/Staff enters **username & password**
* Frontend sends request to:

  * `POST /api/auth/login`

---

### Step 2: Backend Authentication

* Backend checks:

  * User exists
  * Password is correct (hashed)
* If valid:

  * Generate **JWT token**
  * Send token + user info to frontend

---

### Step 3: Store Token (Frontend)

* Token is stored in:

  * `localStorage` or `AuthContext`

---

### Step 4: Protected Routes

* Frontend sends token in headers:

  * `Authorization: Bearer <token>`
* Backend middleware:

  * Verifies JWT
  * Allows or blocks request

---

### Step 5: Role Authorization

* Role middleware checks:

  * Admin → full access
  * Staff → limited access

---

### Step 6: Logout

* Token removed from storage
* User redirected to login page

---

## 10. UI Design Guidelines (Perfect & Professional)

This section describes the **UI/UX design** for the Men Clothes Tailor Management System to ensure it looks modern, clean, and professional.

---

## 10.1 Design Goals

* Simple and easy to use (tailor-friendly)
* Clean and professional look
* Fast navigation
* Minimal learning curve

---

## 10.2 Color Palette

Recommended professional color combination:

* **Primary Color:** Navy Blue `#1E293B`

  * Used for sidebar, navbar, buttons
* **Secondary Color:** Emerald Green `#10B981`

  * Used for success status, active items
* **Accent Color:** Gold `#F59E0B`

  * Used for highlights, important numbers
* **Background:** Light Gray `#F8FAFC`
* **Text Color:** Dark Gray `#111827`

This color set gives a **business + fashion** feeling.

---

## 10.3 Typography (Fonts)

Recommended Google Fonts:

* **Primary Font:** Inter

  * Clean, modern, readable
* **Secondary Font (optional):** Poppins

  * Used for headings

Font usage:

* Headings: 20–28px, semi-bold
* Body text: 14–16px, regular
* Buttons: 14px, medium

---

## 10.4 Layout Structure

### Dashboard Layout

* Left Sidebar (fixed)
* Top Navbar
* Main Content Area

---

### Sidebar Menu Items

* Dashboard
* Customers
* Measurements
* Orders
* Payments
* Reports
* Logout

---

## 10.5 Page-wise UI Design

### Login Page

* Centered login card
* Tailor logo/icon at top
* Input fields:

  * Username
  * Password
* Primary login button (Navy Blue)

---

### Dashboard Page

* Summary cards at top:

  * Total Customers
  * Active Orders
  * Today’s Deliveries
  * Total Revenue
* Cards with soft shadow and rounded corners

---

### Customers Page

* Table view with:

  * Name
  * Phone
  * Actions (View / Edit / Delete)
* Add Customer button (Top right)

---

### Measurements Page

* Clean form layout
* Grouped input fields
* Save button at bottom

---

### Orders Page

* Orders table
* Status badge colors:

  * Pending → Gray
  * Cutting → Blue
  * Sewing → Yellow
  * Ready → Green
  * Delivered → Dark Green

---

### Payments Page

* Order reference
* Total price
* Paid amount
* Remaining balance
* Payment status badge

---

## 10.6 UI Components Style

* Buttons: Rounded (8px)
* Cards: Rounded (12px), soft shadow
* Inputs: Light border, focus outline primary color
* Tables: Zebra rows for readability

---

## 10.7 UX Best Practices

* Confirmation before delete
* Toast notifications (success / error)
* Loading spinners
* Empty state messages

---

## 11. Conclusion

The Men Clothes Tailor Management System is a practical and scalable solution that addresses common problems faced by traditional tailoring businesses. The system improves efficiency, accuracy, customer satisfaction, and overall business management.
