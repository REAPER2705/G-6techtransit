# Acropolis Institute - Bus Tracking & Fleet Management System

A comprehensive full-stack school bus tracking and fleet management system. Provides real-time bus tracking, ETA calculations, automated notifications, driver-side trip management, and an intuitive web-based dashboard for administrators, drivers, and students.

**Institution:** Acropolis Institute  
**Current UI Theme:** Tech Transit branding (login) + Acropolis branding (dashboard)

## Features

### For Students (Passengers)
- 🚌 Real-time bus tracking with live GPS location
- ⏱️ Accurate ETA (Estimated Time of Arrival) calculations
- 🔔 Automated stop-based notifications
- 📱 Mobile-friendly responsive design
- 🌐 Public tracking links (no login required)
- 🚨 Missed bus redirect notifications

### For Drivers (Staff)
- 🚗 Trip start/end controls with GPS verification
- 📍 Live GPS sharing with socket.io updates
- 🎮 Drive simulator for testing
- 📊 Trip history and analytics
- 🚨 SOS emergency button
- ✓ Student attendance tracking

### For Administrators
- 🏢 Complete fleet management (buses, drivers, routes, stops, students, assignments)
- 📈 Route optimization and planning
- 👥 Student and driver management
- 📊 Analytics and reporting
- 📥 CSV import/export for bulk operations
- 🔧 System configuration and monitoring

## Tech Stack

### Frontend
- **Framework:** React 18 + Vite 7
- **Routing:** React Router 6
- **Maps:** Leaflet (OpenStreetMap)
- **Real-time:** Socket.IO client
- **Styling:** Tailwind CSS + Custom CSS
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **UI Components:** Custom components

### Backend
- **Runtime:** Node.js
- **Framework:** Express 4
- **Real-time:** Socket.IO
- **Database:** MongoDB + Mongoose
- **Authentication:** JWT + bcryptjs
- **Routing:** OSRM (Open Source Routing Machine)
- **Notifications:** Web Push API + Brevo
- **PWA:** Service Worker support

## Project Structure

```
TrackMate/
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── components/       # Reusable React components
│   │   ├── pages/            # Page components (Login, Dashboard, etc.)
│   │   ├── context/          # React Context (Auth, Theme)
│   │   ├── hooks/            # Custom hooks
│   │   ├── utils/            # Utility functions
│   │   └── index.css         # Global styling
│   └── public/               # Static assets, logos
├── backend/                  # Express API
│   ├── config/               # Configuration files
│   ├── controllers/          # Route handlers
│   ├── models/               # Mongoose schemas
│   ├── routes/               # API endpoints
│   ├── middleware/           # Auth, role-based access
│   ├── utils/                # Helper functions
│   └── server.js             # Express app entry
└── README.md                 # This file
```

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (local or Atlas)
- npm or yarn

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend will start on `http://localhost:5000`

**Environment Variables (.env):**

```env
# Required
MONGO_URI=mongodb://localhost:27017
DB_NAME=AcropolisBusSystemv1
JWT_SECRET=your_secret_key
PORT=5000

# Optional but recommended
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
OSRM_BASE_URL=http://router.project-osrm.org
STALE_TRIP_HOURS=12
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_EMAIL=mailto:admin@acropolis.institute
BREVO_API_KEY=your_brevo_api_key
EMAIL_USER=your_email_address
EMAIL_PASSWORD=your_email_password
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on `http://localhost:5173`

**Environment Variables (.env.local):**

```env
VITE_BACKEND_URL=http://localhost:5000
VITE_VAPID_PUBLIC_KEY=your_vapid_public_key
VITE_MIN_UPDATE_INTERVAL_MS=1000
```

### Default Credentials

For initial testing, the backend seeds a default admin user:

- **Username:** `ad1`
- **Password:** `ad1`

⚠️ Change these credentials immediately in production!

**Test User Credentials:**
- **Username:** `test`
- **Password:** `test123`

## Navigation Structure

### New Navigation (Phase 2)

The navbar has been restructured with 4 main sections:

1. **Home** - Role-aware routing to dashboard
2. **Passenger** - Profile and tracking features
3. **Staff** - Profile, Drive Simulator (driver/admin only)
4. **Admin** - Management tools (admin only)
   - Dashboard
   - Buses
   - Drivers
   - Routes
   - Students
   - Assign (Assignments)

**Desktop:** Dropdown menus with toggle on click  
**Mobile:** Expandable drawer menu with submenus

## UI Customization

### Phase 1: Login Page Redesign
- **Left Panel (50%):** Tech Transit branding with geometric design
- **Right Panel (50%):** Login form
- **Features:** Real-time Tracking, Smart Notifications, Secure & Private
- **Responsive:** Hidden on mobile, centered form on small screens

### Phase 2: Dashboard Branding
- **Logo:** Acropolis Institute logo in navbar header
- **Navigation:** Restructured to Passenger/Staff/Admin sections

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout
- `POST /api/auth/forgot-password` - Password reset

### Admin Routes
- `GET /api/admin` - Dashboard data
- `GET /api/admin/buses` - List all buses
- `POST /api/admin/buses` - Create bus
- `GET /api/admin/drivers` - List drivers
- `GET /api/admin/routes` - List routes
- `GET /api/admin/students` - List students
- `GET /api/admin/assignments` - List assignments

### Student Routes
- `GET /api/student` - Student dashboard
- `GET /api/student/tracking` - Live bus tracking
- `GET /api/student/notifications` - Student notifications

### Driver Routes
- `GET /api/driver` - Driver dashboard
- `POST /api/driver/trip/start` - Start trip
- `POST /api/driver/trip/end` - End trip
- `POST /api/driver/location` - Update location

## Socket.IO Events

### Client → Server
- `user_connected` - Register user connection
- `request_bus_location` - Request live location update
- `report_sos` - Report emergency

### Server → Client
- `bus_location_updated` - Live GPS update
- `eta_updated` - ETA recalculated
- `stop_notification` - Stop approaching notification
- `sos_received` - SOS alert for admins/drivers

## Development

### Running Both Servers

**Terminal 1 - Backend:**
```bash
cd backend && npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend && npm run dev
```

Then open `http://localhost:5173` in your browser.

### Building for Production

**Frontend:**
```bash
cd frontend
npm run build
npm run preview
```

**Backend:** 
Ensure all environment variables are set for production.

## Deployment

The application can be deployed to:
- **Frontend:** Vercel, Netlify, GitHub Pages
- **Backend:** Heroku, Railway, Render, AWS

Ensure MongoDB is accessible from your deployment environment.

## Troubleshooting

### Common Issues

**Port already in use:**
```bash
# Change port in backend .env or use different port
PORT=5001 npm run dev
```

**MongoDB connection error:**
- Verify `MONGO_URI` in .env
- Ensure MongoDB service is running
- Check network access if using MongoDB Atlas

**Socket.IO connection fails:**
- Verify `ALLOWED_ORIGINS` includes frontend URL
- Check CORS settings

**Images not loading:**
- Ensure images are in `frontend/public/`
- Check image paths in components

## Contributing

**Author:** Maganti Praveen  
**Institution:** Acropolis Institute

For bug reports, feature requests, or contributions:
1. Create an issue describing the problem/feature
2. Create a pull request with detailed explanation
3. Ensure code follows project style conventions

## License

This project is proprietary and built for Acropolis Institute.

**Developed by:** Maganti Praveen

## Support

For support or questions:
- Check existing documentation
- Review inline code comments
- Contact the development team

---

**Last Updated:** December 2026  
**Current Version:** 2.0 (Navbar Restructuring + UI Customization)  
**Status:** Production Ready ✅