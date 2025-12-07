# 🚀 Blockchain Loan Platform – Sprint 1 (Authentication & Loan Request Foundation)

## 🧭 Overview

**Sprint 1** builds the **core foundation** of the Blockchain Loan Platform.  

It focuses on implementing the **authentication system (register/login/logout)** and the **loan request module** that allows customers to create and store loan applications.

This sprint combines both **UI and functional APIs** with data validation, encryption, session management, and mock database integration.  

It delivers the **first functional MVP** where a customer can log in and submit a loan request that's stored in a mock database.

---

## 🎯 Sprint Goal

> **To deliver a working authentication and loan request module, forming the base for the end-to-end lending flow.**

Specifically:

- Complete UI for **Registration**, **Login**, and **Loan Request**

- Implement mock or real APIs for **authentication** and **loan management**

- Add validation, encryption, and session control

- Save **pending loan requests** in a mock database (JSON / local DB)

- Ensure basic integration testing for a smooth end-to-end flow

---

## 🧩 Sprint Scope

| ID | Task | Description | Deliverable |
|----|------|-------------|-------------|
| **BLC-6** | Design UI for Registration and Login pages | Create responsive UI for register/login using HTML/CSS (or React mock). | `login.html`, `register.html` |
| **BLC-7** | Implement authentication API (register/login/logout) | Create endpoints or mock functions to handle user registration and login/logout. | `auth.js` or `/api/auth` |
| **BLC-8** | Add data validation and encryption for credentials | Validate email/password and encrypt password before saving. | Validation & encryption logic |
| **BLC-9** | Integrate session timeout and access control | Maintain session with JWT/localStorage and auto logout after timeout. | Session handling module |
| **BLC-10** | Design loan application form UI | Create loan request form (amount, duration, purpose, collateral). | `loan_form.html` |
| **BLC-11** | Implement loan request API (create/read) | Mock or real endpoints for loan creation and retrieval. | `/api/loan/create`, `/api/loan/list` |
| **BLC-12** | Validate input fields and calculate loan terms | Validate input (numeric, limits) and show calculated interest, repayment term. | Form logic & calculation script |
| **BLC-13** | Store pending loan requests in database | Save loan request into mock database or file. | `mockDatabase.json` / SQLite / localStorage |
| **BLC-47** | Integration test + minor UI fix | Run full flow test: login → create loan → logout, fix UI details. | MVP ready & bug-free version |

---

## 🧱 Folder Structure

```
blc-sprint1/
├── index.html                  # Login Page
├── register.html               # Registration Page
├── pages/
│   ├── loan_form.html          # Loan Request Form (Customer)
│   ├── dashboard.html          # Optional: dashboard overview
│   └── error.html              # Redirect page for invalid session
├── css/
│   ├── style.css
│   ├── loan.css
│   └── dashboard.css
├── js/
│   ├── auth.js                 # Register/Login/Logout logic
│   ├── session.js              # Handle JWT/localStorage timeout
│   ├── loan.js                 # Loan request form logic
│   ├── api.js                  # Mock API layer
│   └── test.js                 # Integration tests
├── data/
│   ├── mockUsers.json
│   └── mockLoans.json
└── README.md
```

---

## 💾 Mock Data

### **`data/mockUsers.json`**

File này chứa **11 tài khoản mẫu** (10 customer + 1 admin) để test hệ thống:

```json
{
  "users": [
    { "email": "user@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van A" },
    { "email": "user2@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van B" },
    { "email": "user3@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van C" },
    { "email": "user4@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van D" },
    { "email": "user5@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van E" },
    { "email": "user6@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van F" },
    { "email": "user7@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van G" },
    { "email": "user8@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van H" },
    { "email": "user9@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van I" },
    { "email": "user10@mail.com", "password": "123456", "role": "customer", "name": "Nguyen Van J" },
    { "email": "admin1@mail.com", "password": "admin", "role": "admin", "name": "Admin Team" }
  ]
}
```

**Lưu ý:** 
- Tất cả tài khoản customer có cùng password: `123456`
- Tài khoản admin có password: `admin`
- Hệ thống tự động load và merge dữ liệu từ file này với các tài khoản đăng ký mới trong localStorage
- Tài khoản mới đăng ký sẽ được lưu với password đã hash, nhưng vẫn có thể login bình thường

### **`data/mockLoans.json`**

```json
{
  "loans": []
}
```

File này lưu trữ các loan requests được tạo bởi customers.

---

## ⚙️ Mock API Endpoints

These can be implemented using **Node.js/Express**, **JSON Server**, or simple **JS functions** inside `api.js`.

| Endpoint           | Method | Description                                       |
| ------------------ | ------ | ------------------------------------------------- |
| `/api/register`    | POST   | Register new user and encrypt password            |
| `/api/login`       | POST   | Validate credentials, return JWT or session token |
| `/api/logout`      | POST   | Clear user session                                |
| `/api/loan/create` | POST   | Add a new loan request to mock database           |
| `/api/loan/list`   | GET    | Fetch list of all pending/approved loans          |

---

## 🔐 Validation Rules

**User Credentials**

* Email format check (`example@mail.com`)
* Email must be unique (checked during registration)
* Password ≥ 6 characters
* Password encryption: 
  - New registrations: Password is hashed before saving
  - Existing mockUsers.json: Plain text passwords supported for backward compatibility
  - Login handles both plain text and hashed passwords automatically

**Loan Request**

* Loan amount: numeric, > 0

* Duration: between 1 and 36 months

* Interest rate: calculated automatically (e.g., 8%–12%)

* Purpose field required

---

## 🧮 Loan Calculation Example

```js
function calculateLoanTerms(amount, months, rate = 0.1) {
  const interest = amount * rate * (months / 12);
  const totalPayable = amount + interest;
  return {
    interest,
    totalPayable,
    monthlyInstallment: totalPayable / months
  };
}
```

---

## 🧠 Logic Flow

### **Authentication Flow**

```
1️⃣ Load mockUsers.json → Merge with localStorage users
   - Existing users from file (plain text passwords)
   - Newly registered users (hashed passwords)

2️⃣ Register → Hash password → Save to localStorage
   - Password is hashed before storage
   - New user can login immediately after registration

3️⃣ Login → Validate credentials
   - Supports both plain text (mockUsers.json) and hashed (new registrations)
   - Case-insensitive email matching
   - Store session in localStorage

4️⃣ Redirect based on role:
   - Customer → loan_form.html
   - Admin → dashboard_admin.html
```

### **Loan Request Flow**

```
1️⃣ Customer fills loan form → calculate terms → submit

2️⃣ Loan data stored in localStorage (mockLoans structure)
   { id, userId, amount, duration, status: "Pending", ... }

3️⃣ Customer can view their loans in dashboard

4️⃣ Admin can view all loans in admin dashboard
```

### **Data Persistence**

- **Users:** Stored in localStorage, synced with `mockUsers.json on load
- **Loans:** Stored in localStorage, can be exported to `mockLoans.json`
- **Session:** Managed via localStorage with timeout handling

---

## ✅ MVP Definition of Done (DoD)

Sprint 1 is **considered DONE** when all the following are met:

| Area                        | Criteria                                                           |
| --------------------------- | ------------------------------------------------------------------ |
| **Authentication**          | Users can register, log in, and log out successfully.              |
| **Validation & Encryption** | Form inputs validated; passwords encrypted before saving.          |
| **Session Management**      | Session persists; user auto-logout after timeout.                 |
| **Loan Form**               | Customer can input and calculate loan terms (mock interest logic). |
| **Loan Storage**            | New loan request is saved into mock DB with status = "Pending".   |
| **API / Mock API**          | Endpoints work correctly or simulated via JS.                      |
| **Integration Test**        | Full flow passes without errors (BLC-47).                          |
| **UI Polish**               | Consistent layout and basic responsiveness.                       |

---

## 🧩 Sprint Deliverables

* Working Login + Register + Logout system

* Loan request form functional with validation

* Mock API endpoints for user and loan management

* Mock databases (`mockUsers.json`, `mockLoans.json`)

* Integration test script verifying all flows

* Clean UI & consistent style

---

## 🧱 MVP Output (What You Can Demo)

### **Available Test Accounts**

**Customer Accounts (10 accounts):**
- Email: `user@mail.com` → Password: `123456` (Nguyen Van A)
- Email: `user2@mail.com` → Password: `123456` (Nguyen Van B)
- Email: `user3@mail.com` → Password: `123456` (Nguyen Van C)
- Email: `user4@mail.com` → Password: `123456` (Nguyen Van D)
- Email: `user5@mail.com` → Password: `123456` (Nguyen Van E)
- Email: `user6@mail.com` → Password: `123456` (Nguyen Van F)
- Email: `user7@mail.com` → Password: `123456` (Nguyen Van G)
- Email: `user8@mail.com` → Password: `123456` (Nguyen Van H)
- Email: `user9@mail.com` → Password: `123456` (Nguyen Van I)
- Email: `user10@mail.com` → Password: `123456` (Nguyen Van J)

**Admin Account (1 account):**
- Email: `admin1@mail.com` → Password: `admin` (Admin Team)

### **Login Flow**

**Customer Login:**
```
Email: user@mail.com (hoặc bất kỳ user2@mail.com đến user10@mail.com)
Password: 123456
→ Redirect to loan_form.html (Loan Request Form)
```

**Admin Login:**
```
Email: admin1@mail.com
Password: admin
→ Redirect to dashboard_admin.html (Admin Dashboard)
```

### **Registration Flow**

```
1. Go to register.html
2. Fill in: Name, Email, Password (min 6 chars), Confirm Password
3. Select role: Customer or Admin
4. Submit → Account created with hashed password
5. Auto-redirect to login page
6. Login immediately with new credentials
```

### **Loan Form**

```
1. Login as customer
2. Fill loan form:
   - Amount: 5000
   - Duration: 12 months
   - Purpose: Personal
   - Collateral type (if any)
3. Calculate terms → Submit
4. Loan stored in localStorage (mockLoans.json structure)
   { id: timestamp, amount: 5000, duration: 12, status: "Pending" }
```

### **Logout**

```
Click "Logout" → Clear session → Back to Login Page
```

---

## 🧩 Integration Test Summary (BLC-47)

| Step                                | Expected Result                               |
| ----------------------------------- | --------------------------------------------- |
| Register new user                   | Success, user appears in mockUsers.json       |
| Login with valid credentials        | Redirects to Loan Form                        |
| Submit Loan Request                 | Appears in mockLoans.json with status Pending |
| Logout                              | Session cleared, redirect to Login            |
| Login timeout after idle (optional) | Auto logout                                   |

---

## 📈 Sprint Metrics

| Metric            | Value                    |
| ----------------- | ------------------------ |
| Story Points      | 25                       |
| Duration          | 2 weeks (3 Nov – 14 Nov) |
| Team Members      | 4                        |
| Velocity          | 12–15 SP per week        |
| Completion Target | 100% MVP coverage        |

---

## 🧩 Next Sprint Preview (Sprint 2)

| Sprint       | Goal                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Sprint 2** | Implement **Admin Loan Approval** workflow (Approve/Reject loans) and display transaction mock events. |

---

## 🧠 Notes for Cursor AI

> "Generate a web application using HTML/CSS/JS (or React) that includes authentication (register/login/logout), form validation, and a mock loan request module.

> Use the endpoints and mock JSON data described above.

> Simulate session handling and data persistence with localStorage or JSON files.

> Include integration tests for login → loan request → logout flow."

Cursor will:

* Auto-generate all UI pages (login/register/form)

* Create `mockUsers.json` & `mockLoans.json`

* Build logic for validation, encryption, and session control

* Implement mock API functions

* Ensure flow passes integration test automatically

---

## ✅ Summary

**Sprint 1** delivers a **fully functional base** for the Blockchain Loan Platform:

Users can register, authenticate, and create loan requests that are securely stored and retrievable.

This foundation enables **Sprint 2** to expand into **admin approval, blockchain mock integration**, and event tracking.

---
