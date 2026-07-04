# StudyHub — Project 3: Database Integration

Upgrade of the StudyHub Project 2 codebase to satisfy **DecodeLabs Project 3**
requirements: MongoDB Atlas + Mongoose integration, full CRUD REST APIs, MVC
architecture, validation, error handling, and an admin dashboard.

The existing UI (landing page, courses, enrollment modal, testimonials, FAQ)
is **untouched**. Only the Contact feature was moved from an in-memory array
to a real MongoDB Atlas database, and a new Admin page was added to manage
contact messages.

---

## 1. Folder Structure

```
backend/
│
├── config/
│      db.js                 # MongoDB Atlas connection (Mongoose)
│
├── models/
│      Contact.js             # Mongoose schema: name, email, subject, message, timestamps
│
├── controllers/
│      contactController.js  # CRUD business logic (async/await)
│
├── routes/
│      contactRoutes.js      # /api/contact REST routes
│
├── middleware/
│      asyncHandler.js       # wraps async routes, forwards errors to next()
│      errorHandler.js       # centralized 404 + error-response middleware
│
├── public/                  # frontend (unchanged UI + new admin page)
│      index.html            # main site (added "subject" field + Admin link)
│      style.css             # unchanged
│      script.js             # contact form now POSTs to /api/contact
│      admin.html            # NEW — admin dashboard
│      admin.css             # NEW — styles scoped to admin page only
│      admin.js              # NEW — fetch/edit/delete contacts
│
├── server.js                 # app entry point (composition root)
├── .env                       # your real MongoDB URI (never commit this)
├── .env.example               # template for required environment variables
├── .gitignore
└── package.json
```

---

## 2. What Changed vs. Project 2

| Area | Before | After |
|---|---|---|
| Contact storage | In-memory JS array (lost on restart) | MongoDB Atlas via Mongoose |
| Contact endpoint | `POST /contact` (create only) | Full REST resource at `/api/contact` (Create, Read, Read-one, Update, Delete) |
| Architecture | Everything in one `server.js` | MVC: config / models / controllers / routes / middleware |
| Validation | Manual `if` checks in the route | Mongoose schema validation + manual pre-checks |
| Error handling | Basic try/catch in a couple of places | Centralized `errorHandler` middleware, consistent JSON shape, correct status codes |
| Frontend | Contact form (name, email, message) | Added required `subject` field; fetch call updated; loading + success/error states |
| Admin | None | New `admin.html` page: table view, edit modal, delete with confirmation, notifications |
| Courses / Enrollment | In-memory (Project 2 scope) | **Unchanged** — left exactly as-is, since Project 3 only scopes database integration for the Contact resource |

---

## 3. Environment Setup

### 3.1 Prerequisites
- Node.js 18+
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 3.2 Install dependencies
```bash
cd backend
npm install
```

### 3.3 Configure your `.env`
Copy the example file and fill in your real Atlas connection string:
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/<dbname>?retryWrites=true&w=majority
CLIENT_ORIGIN=
```

> ⚠️ Never commit `.env` to version control — it's already in `.gitignore`.
> The connection string is never hardcoded anywhere in the codebase.

### 3.4 Run the server
```bash
npm start        # production
npm run dev      # auto-restart on file changes (nodemon)
```

You should see:
```
✅ MongoDB Atlas connected: <your-cluster-host>
🚀 StudyHub API running at http://localhost:3000
```

### 3.5 Open the app
- Main site: `http://localhost:3000`
- Admin dashboard: `http://localhost:3000/admin.html`

---

## 4. API Reference

Base URL: `http://localhost:3000/api/contact`

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| POST | `/api/contact` | Create a new contact message | `201` | `400` validation/duplicate |
| GET | `/api/contact` | List all contacts (newest first) | `200` | `500` |
| GET | `/api/contact/:id` | Get one contact by ID | `200` | `404`, `400` (bad id) |
| PUT | `/api/contact/:id` | Update a contact | `200` | `404`, `400` |
| DELETE | `/api/contact/:id` | Delete a contact | `200` | `404` |

### Contact Schema
```js
{
  name:    String  // required, 2–100 chars
  email:   String  // required, valid email format, unique across contacts
  subject: String  // required, 3–150 chars
  message: String  // required, 10–2000 chars
  createdAt, updatedAt // auto-managed timestamps
}
```

### Legacy endpoints (unchanged from Project 2, in-memory, no DB)
```
GET  /api/status
GET  /api/courses
POST /api/enroll
GET  /api/enrollments
```

---

## 5. Testing the CRUD Endpoints

You can use `curl`, Postman, or Insomnia. Examples with `curl`:

**Create (POST)**
```bash
curl -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Ali Khan","email":"ali@example.com","subject":"Course Question","message":"Does this course include a certificate?"}'
```
Expect `201 Created` with the saved document.

**Read all (GET)**
```bash
curl http://localhost:3000/api/contact
```
Expect `200 OK` with `{ success: true, total, data: [...] }`.

**Read one (GET)**
```bash
curl http://localhost:3000/api/contact/<id-from-create-response>
```
Expect `200 OK`, or `404` if the ID doesn't exist, or `400` if the ID is malformed.

**Update (PUT)**
```bash
curl -X PUT http://localhost:3000/api/contact/<id> \
  -H "Content-Type: application/json" \
  -d '{"subject":"Updated subject line"}'
```
Expect `200 OK` with the updated document.

**Delete (DELETE)**
```bash
curl -X DELETE http://localhost:3000/api/contact/<id>
```
Expect `200 OK` with a success message. A second call to the same ID returns `404`.

**Validation checks**
```bash
# Missing fields → 400
curl -X POST http://localhost:3000/api/contact -H "Content-Type: application/json" -d '{}'

# Invalid email format → 400
curl -X POST http://localhost:3000/api/contact -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"not-an-email","subject":"Hi","message":"Hello there!"}'

# Duplicate email → 400
# (run the same POST /api/contact body twice)
```

**Frontend flow**
1. Visit `http://localhost:3000`, scroll to Contact, submit the form.
2. Visit `http://localhost:3000/admin.html` to see the message appear in the table.
3. Click **Edit** to update it via `PUT`, or **Delete** to remove it via `DELETE`.

---

## 6. Troubleshooting: `querySrv ECONNREFUSED _mongodb._tcp.<cluster>.mongodb.net`

If `npm start` shows this error, it is a **DNS problem, not a code or Atlas
configuration problem**. `mongodb+srv://` strings require your machine to
resolve a special SRV DNS record before Mongoose can even attempt a
connection — and many router/ISP DNS servers (very common on Windows)
refuse that specific query type.

**This project now fixes it automatically**: `config/db.js` forces Node to
use Google (`8.8.8.8`) and Cloudflare (`1.1.1.1`) DNS for this lookup,
regardless of your system's configured DNS, and retries up to 3 times on
transient failures.

If it still fails after this fix:

1. **Confirm it's DNS**, outside of Node:
   ```bash
   nslookup -type=SRV _mongodb._tcp.<your-cluster>.mongodb.net
   ```
   If this also fails, your network is blocking DNS SRV queries entirely
   (common on VPNs, corporate/school Wi-Fi, some routers).

2. **Disable VPN / switch network** temporarily to rule out network-level
   blocking of DNS.

3. **Use the standard (non-SRV) connection string** instead — this skips
   SRV lookup completely. In Atlas: **Connect → Drivers → Node.js**, then
   look for the legacy standard format:
   ```
   mongodb://<user>:<pass>@shard-00-00.xxxxx.mongodb.net:27017,shard-00-01.xxxxx.mongodb.net:27017,shard-00-02.xxxxx.mongodb.net:27017/<dbname>?ssl=true&replicaSet=atlas-xxxxx-shard-0&authSource=admin&retryWrites=true&w=majority
   ```
   Put this in `MONGO_URI` instead — no other code changes needed.

4. **Double-check basics** that give different errors but are worth ruling
   out: cluster not paused (Atlas free tier auto-pauses), current IP in
   Network Access, correct username/password (no unencoded special
   characters — URL-encode `@`, `#`, `%`, etc. in your password).



## 7. Project 3 Requirement Checklist

- ✔ Database Integration — MongoDB Atlas connected via `config/db.js`
- ✔ CRUD — full Create/Read/Update/Delete on `/api/contact`
- ✔ MongoDB — Atlas cluster, connection string in `.env`
- ✔ REST APIs — proper HTTP verbs mapped to CRUD operations
- ✔ MVC — config / models / controllers / routes / middleware separation
- ✔ Validation — Mongoose schema validation + email format + duplicate email prevention
- ✔ Error Handling — centralized middleware, correct status codes (200/201/400/404/500)
- ✔ Production-ready structure — async/await, modular files, `.env`-based secrets, CORS, `express.json()`
