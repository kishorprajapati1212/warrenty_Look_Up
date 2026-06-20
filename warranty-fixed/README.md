# Warranty Lookup - WO-FO

A full-featured web application for customers and service agents to **search, validate, and manage warranty details** of products using serial numbers. Upload PDF receipts, extract warranty information automatically using AI, and get Google Calendar reminders before warranties expire.

---

## Features

- **PDF Upload** - Drag & drop PDF receipts for automatic warranty extraction
- **AI-Powered Extraction** - Uses Google Gemini AI to extract structured data from PDF text
- **Warranty Editor** - Review and edit extracted warranty details before saving
- **Google Calendar Integration** - Automatically sets reminders 7 days before warranty expiry
- **Dashboard Analytics** - Visualize your warranties with bar charts, pie charts, and recent orders
- **Authentication** - Secure Google OAuth 2.0 login
- **Responsive UI** - Fully responsive design with beautiful animated backgrounds

---

## Tech Stack

| Technology       | Description                        |
|------------------|------------------------------------|
| React / Vite     | Frontend with fast dev experience  |
| Node.js / Express| REST API backend                   |
| MongoDB          | Warranty records database          |
| Mongoose         | MongoDB ODM                        |
| Google Gemini AI | PDF text extraction                |
| Google Calendar API | Warranty reminder events        |
| Recharts         | Dashboard data visualization       |
| Material-UI      | Dialog components                  |

---

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Google Cloud account (for OAuth and Gemini API)

### 1. Clone and Setup

```bash
git clone <repository-url>
cd warranty-lookup
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**
```env
PORT=3000
DB_URL=mongodb://localhost:27017/warranty_lookup
CLIENT_ID=your_google_client_id
CLIENT_SECRET=your_google_client_secret
REDIRECT_URI=http://localhost:5173
FRONTEND_REDIRECT_URL=http://localhost:5173
```

**Frontend (`user/.env`):**
```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_REDIRECT_URI=http://localhost:5173
VITE_GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_BACKEND_URL=http://localhost:3000
```

### 3. Install Dependencies

```bash
cd server && npm install
cd ../user && npm install
```

### 4. Run the Application

```bash
# Terminal 1: Start backend
cd server && npm start

# Terminal 2: Start frontend
cd user && npm run dev
```

The app will be available at `http://localhost:5173`

---

## Project Structure

```
warranty-lookup/
├── server/                 # Backend API
│   ├── _Model/            # Mongoose schemas
│   │   ├── AuthModel.js   # User authentication data
│   │   └── Warranty_data.js # Warranty records
│   ├── _Router/           # Express route handlers
│   │   ├── AuthRoute.js   # Auth, calendar, data routes
│   │   └── AiRoute.js     # AI test route
│   ├── index.js           # Server entry point
│   └── .env               # Environment variables
│
└── user/                  # Frontend React app
    ├── src/
    │   ├── Actions/       # API action functions
    │   │   └── Chatboatreply.jsx
    │   ├── Components/    # Reusable components
    │   │   ├── Charts/    # Dashboard charts
    │   │   ├── FinalBlackHole.jsx
    │   │   ├── LoadingScreen.jsx
    │   │   ├── MessagePopup.jsx
    │   │   └── Navbar.jsx
    │   ├── Pages/         # Page components
    │   │   ├── DashboardHome.jsx
    │   │   ├── FIleupload.jsx
    │   │   └── WarrantyForm.jsx
    │   ├── App.jsx        # Root component
    │   └── main.jsx       # Entry point
    ├── index.html
    └── .env               # Environment variables
```

---

## API Endpoints

| Method | Endpoint      | Description                              |
|--------|---------------|------------------------------------------|
| GET    | `/health`     | Server health check                      |
| POST   | `/saveAuth`   | Save/update user's Google auth token     |
| POST   | `/calender`   | Save warranties and create calendar events |
| GET    | `/alldata`    | Get all warranty data for a user         |
| POST   | `/aitest`     | Test endpoint for AI integration         |

---

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for detailed bug fixes and improvements.

### Version 1.1.0 Highlights
- Fixed 19 bugs (7 critical, 7 medium, 5 minor)
- Dashboard now correctly displays all historical data
- Added comprehensive error handling throughout the app
- Added protected routes and authentication guards
- Improved user experience with loading states and error messages
- Enhanced security with CORS configuration and input validation

---

## License

ISC
