# Workshop Booking API

A RESTful API for managing community workshops, user authentication, staff authorization, and workshop bookings.

Built with **Node.js, Express, MongoDB, and Mongoose**.

## 1. Features

- User registration and login.
- Password hashing with bcrypt.
- JWT-based authentication.
- Role-based authorization (`member` and `staff`).
- Public workshop listing and details.
- Staff-only workshop creation and updates.
- Member-only workshop bookings.
- Booking ownership protection.
- Duplicate booking prevention.
- Workshop capacity management.
- Booking cancellation with automatic seat release.
- Input validation and appropriate HTTP error responses.

## 2. Technologies

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- bcrypt
- JSON Web Token
- dotenv
- Nodemon (development)

## 3. Project Structure

```text
workshop-booking-api/
│
├── config/
│   ├── db.js
│   └── syncBookingCounts.js
│
├── controllers/
│   ├── authController.js
│   ├── workshopController.js
│   └── bookingController.js
│
├── middleware/
│   └── authMiddleware.js
│
├── models/
│   ├── User.js
│   ├── Workshop.js
│   └── Booking.js
│
├── routes/
│   ├── authRoutes.js
│   ├── workshopRoutes.js
│   └── bookingRoutes.js
│
├── scripts/
│   └── syncBookingCounts.js
│
├── .env
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

### Application architecture

The application separates responsibilities into different modules:

- **Configuration:** Handles environment configuration and database connection.
- **Models:** Define the MongoDB schemas and relationships.
- **Routes:** Map HTTP methods and URLs to controller functions.
- **Middleware:** Handles authentication and role-based authorization.
- **Controllers:** Contain request validation and application logic.
- **app.js:** Configures Express and mounts the API routes.
- **server.js:** Loads environment variables, connects to MongoDB, and starts the server.

Requests follow this general flow:

`Client → Routes → Middleware → Controllers → Models → MongoDB`

Authentication middleware verifies the JWT before protected operations. Staff and member permissions are checked separately.

## 4. Installation and Setup

### Prerequisites

- Node.js and npm installed.
- A MongoDB Atlas account or a local MongoDB instance.
- An API client such as Postman or Thunder Client.

### Install dependencies

Clone or download the project, open its directory in a terminal, and run:

```bash
npm install
```

### Environment configuration

Create a `.env` file in the project root using `.env.example` as a template.

Required environment variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_signing_key
JWT_EXPIRES_IN=1d
```

Replace the placeholder values with your own configuration.

**Important:** Never commit the `.env` file, database credentials, or JWT signing secret. The `.env.example` file should contain placeholders only.

### Start the application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

By default, the API runs at:

`http://localhost:5000`

A successful startup confirms that the database connection was established and the server is listening.

## 5. Data Models

### User

Stores account information:

- `name`: Required user name.
- `email`: Required, unique, normalized email address.
- `passwordHash`: Bcrypt password hash; excluded from normal query results.
- `role`: Either `member` or `staff`.

Public registration always creates a `member` account. A client cannot assign itself the staff role.

Passwords must contain at least **8 characters**.

### Workshop

Stores workshop information:

- `title`: Workshop title.
- `description`: Workshop description.
- `date`: Scheduled start date.
- `location`: Workshop location.
- `capacity`: Positive whole number representing available seats.
- `bookedSeats`: Number of active bookings.
- `createdBy`: Reference to the staff account that created the workshop.

### Booking

Connects one member to one workshop:

- `user`: Reference to the member.
- `workshop`: Reference to the workshop.
- `bookingDate`: Booking creation date.

A unique database index prevents the same member from booking the same workshop more than once.

Cancelling a booking removes its record and releases the reserved seat.

## 6. Authentication

### Registration

`POST /api/auth/register`

**Access:** Public

Creates a member account.

Required fields:

- `name`
- `email`
- `password`

Expected responses:

- `201 Created`: Account successfully registered.
- `400 Bad Request`: Missing or invalid input.
- `409 Conflict`: Email already registered.

Passwords are hashed before storage. The response contains safe account information only.

### Login

`POST /api/auth/login`

**Access:** Public

Authenticates an existing account.

Required fields:

- `email`
- `password`

Expected responses:

- `200 OK`: Successful login; returns a JWT and safe user information.
- `400 Bad Request`: Invalid or missing input.
- `401 Unauthorized`: Invalid email or password.

Unknown email addresses and incorrect passwords return the same generic authentication error.

### Using the JWT

For protected endpoints, include the token in the HTTP request header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Missing, malformed, invalid, or expired tokens result in `401 Unauthorized`.

## 7. API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a member |
| POST | `/api/auth/login` | Public | Authenticate and obtain a token |
| GET | `/api/workshops` | Public | Browse workshops |
| GET | `/api/workshops/:id` | Public | View workshop details |
| POST | `/api/workshops` | Staff | Create a workshop |
| PATCH | `/api/workshops/:id` | Staff | Update a workshop |
| POST | `/api/workshops/:id/bookings` | Member | Book a workshop |
| GET | `/api/bookings/mine` | Member | View personal bookings |
| DELETE | `/api/bookings/:id` | Booking owner | Cancel a booking |

### Workshop management

**POST `/api/workshops`**

Creates a workshop. Requires staff authentication.

Required fields: `title`, `description`, `date`, `location`, and `capacity`.

**PATCH `/api/workshops/:id`**

Updates an existing workshop. Requires staff authentication.

The API prevents reducing capacity below the number of active bookings.

Expected errors include:

- `400`: Invalid input or workshop ID.
- `401`: Missing or invalid authentication.
- `403`: Authenticated user is not staff.
- `404`: Workshop not found.
- `409`: Requested capacity is below the current booking count.

### Booking management

**POST `/api/workshops/:id/bookings`**

Books one available place for the authenticated member.

The member ID is obtained from the verified authentication context, never from client input.

Expected errors include:

- `400`: Invalid workshop ID.
- `401`: Missing or invalid authentication.
- `403`: User does not have member permissions.
- `404`: Workshop does not exist.
- `409`: Workshop has already started, is full, or the member already has a booking.

Seat reservation and booking creation use a database transaction to keep booking records and workshop seat counts consistent.

**GET `/api/bookings/mine`**

Returns bookings belonging only to the authenticated member, including workshop details.

**DELETE `/api/bookings/:id`**

Cancels the authenticated member's own booking.

The API checks both the booking ID and the authenticated member ID. It returns `404 Not Found` if the booking does not exist or belongs to another member.

Successful cancellation removes the booking and releases the seat.

## 8. Authorization and Staff Provisioning

The API uses two roles:

- **Member:** Can view workshops, book available places, view personal bookings, and cancel personal bookings.
- **Staff:** Can create and update workshop listings.

Staff accounts are not created through public registration.

### Provisioning a staff account for local testing

1. Register an account through `POST /api/auth/register`.
2. Open the MongoDB database using MongoDB Atlas.
3. Open the `users` collection.
4. Locate the account using its email address.
5. Change its `role` field from `member` to `staff`.
6. Log in again to obtain a token reflecting the updated account role.

This is a controlled development/testing procedure. Public registration always assigns the member role.

## 9. Booking Rules

The API enforces the following rules:

1. Only authenticated members can book workshops.
2. A member cannot book the same workshop more than once.
3. A workshop cannot exceed its seat capacity.
4. A workshop cannot be booked once its scheduled start date has been reached.
5. Members can view only their own bookings.
6. Members can cancel only their own bookings.
7. Cancelling a booking releases the reserved seat.
8. Staff permissions are required to create or update workshops.

Past workshops remain available for browsing but cannot be booked.

## 10. Testing Checklist

The following behaviors were manually tested using an API client:

| Test | Expected result | Result |
|---|---|---|
| Register a valid member | 201 Created | Passed |
| Register with an existing email | 409 Conflict | Passed |
| Attempt to register with staff role | Account remains member | Passed |
| Login with incorrect password | Generic 401 response | Passed |
| Login with unknown email | Same generic 401 response | Passed |
| Browse workshops without a token | Public access | Passed |
| Create workshop as staff | Successful creation | Passed |
| Create or update workshop as member | 403 Forbidden | Passed |
| Access protected endpoint without token | 401 Unauthorized | Passed |
| Submit malformed JWT | 401 Unauthorized | Passed |
| Book a workshop as a member | Successful booking | Passed |
| Book the same workshop twice | 409 Conflict | Passed |
| Book a full workshop | 409 Conflict | Passed |
| Reduce capacity below active bookings | 409 Conflict | Passed |
| View personal bookings | Only own bookings returned | Passed |
| Cancel another member's booking | 404 Not Found | Passed |
| Cancel own booking | Booking removed | Passed |
| Book a place after cancellation | Seat becomes available | Passed |
| Submit invalid workshop date | 400 Bad Request | Passed |
| Submit zero capacity | 400 Bad Request | Passed |

The tests cover registration, login, role enforcement, authentication, booking capacity, duplicate prevention, booking ownership, and cancellation.

## 11. Booking Count Synchronization

A synchronization utility is included for updating existing workshop seat counts from the active booking records.

Run it when needed:

```bash
node scripts/syncBookingCounts.js
```

It recalculates `bookedSeats` for each workshop based on its current bookings.

## 12. Security Considerations

- Passwords are hashed using bcrypt.
- JWTs are signed and have configurable expiration.
- Protected routes require verified tokens.
- User roles are loaded from the database rather than trusted from client input.
- Password hashes are excluded from normal user queries and API responses.
- Booking ownership is checked using the authenticated user.
- Database uniqueness constraints prevent duplicate accounts and bookings.
- Environment secrets are kept outside the source code.

## 13. Conclusion

The Workshop Booking API provides a structured backend for workshop management and reservations. It implements authentication, role-based authorization, input validation, booking ownership, duplicate prevention, and capacity control.

The project follows a modular Express architecture and uses MongoDB transactions to maintain consistency during booking and cancellation operations.