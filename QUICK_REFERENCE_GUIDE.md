# Acropolis Bus Tracking System - Quick Reference Guide

## 🚀 How to Start the Servers

### Method 1: Using Separate Terminals (Recommended)

**Terminal 1 - Start Backend:**
```bash
# Navigate to backend folder
cd backend

# Start the Node.js server
node server.js

# You should see:
# ✅ MongoDB connected to database AcropolisBusSystemv1
# 🚍 Acropolis Bus System backend listening on port 5000
```

**Terminal 2 - Start Frontend:**
```bash
# Navigate to frontend folder
cd frontend

# Start the Vite development server
npm run dev

# You should see:
# VITE v7.3.8 ready in X ms
# ➜ Local: http://localhost:5173/
```

### Method 2: Using One Command (Windows)
```bash
# Double-click start.bat file in the root folder
# OR run from terminal:
start.bat
```

### Method 3: Using PowerShell (All in Background)
```powershell
# From project root directory
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; node server.js"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"
```

### ✅ Verify Servers are Running

**Backend:** 
- Look for: "🚍 Acropolis Bus System backend listening on port 5000"
- Check: http://localhost:5000

**Frontend:**
- Look for: "VITE ready in X ms"
- Access: http://localhost:5173

---

## 🛑 How to Stop the Servers

**Method 1: In Terminal**
- Press `Ctrl + C` in each terminal window

**Method 2: Kill Processes (if stuck)**
```powershell
# Find and kill process on port 5000 (backend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process -Force

# Find and kill process on port 5173 (frontend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process -Force
```

---

## 👤 Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | ad1 | ad1 |
| Admin | test | test123 |

⚠️ **Change these passwords in production!**

---

## 📱 Main User Flows (Simplified)

### Admin Flow
```
Login → Dashboard → Manage Section → Create/Edit/Delete → Save
                   ↓
                   - Buses
                   - Routes  
                   - Drivers
                   - Students
```

### Driver Flow
```
Login → View Assigned Bus → Start Trip → Share Location → 
Mark Stops (Arrived/Departed) → End Trip
```

### Student Flow
```
Login → View Assignment → Track Bus → See ETA → 
Receive Notifications → Board Bus
```

---

## 🗂️ Folder Structure

```
G-6techtransit/
├── backend/
│   ├── config/           # DB connection, constants
│   ├── controllers/      # Business logic
│   ├── models/          # MongoDB schemas
│   ├── routes/          # API endpoints
│   ├── middleware/      # Auth, validation
│   ├── utils/           # Helper functions
│   ├── server.js        # Entry point ⭐
│   └── .env             # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Route pages
│   │   ├── context/     # State management
│   │   ├── hooks/       # Custom React hooks
│   │   ├── utils/       # Helper functions
│   │   └── constants/   # Config, API URLs
│   ├── public/          # Static assets
│   ├── package.json     # Dependencies ⭐
│   └── index.html       # Entry HTML
│
├── start.bat            # Windows startup script ⭐
└── README.md            # Project documentation
```

---

## 🔄 Real-Time Flow (Simple)

```
Driver App                Backend                 Student App
    |                        |                         |
    | 1. Share Location      |                         |
    |----------------------->|                         |
    |                        | 2. Calculate ETA        |
    |                        |------------------------>|
    |                        |                         | 3. Update Map
    |                        |                         |
    | 4. Mark Stop Arrived   |                         |
    |----------------------->|                         |
    |                        | 5. Send Notification    |
    |                        |------------------------>|
    |                        |                         | 6. Alert User
```

---

## 🔌 Key API Endpoints (Quick Reference)

### Authentication
```
POST /api/auth/login             - Login
GET  /api/auth/me                - Get current user
```

### Admin Operations
```
GET  /api/admin/stats            - Dashboard stats
GET  /api/admin/drivers          - List drivers
POST /api/admin/drivers          - Create driver
```

### Bus Operations
```
GET  /api/buses                  - List all buses
POST /api/buses                  - Create bus
GET  /api/buses/:id              - Get bus details
```

### Trip Operations
```
POST /api/trips/start            - Start trip
POST /api/trips/:id/end          - End trip
GET  /api/trips/active           - Active trips
```

### Student Operations
```
GET  /api/student/assignment     - Get assignment
GET  /api/student/bus-location   - Bus location
```

---

## 🗄️ Database Collections (Quick View)

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| users | All user accounts | username, role, password |
| buses | Bus fleet | registrationNumber, capacity |
| routes | Route definitions | name, busId, direction |
| stops | Stop locations | routeId, location, order |
| trips | Trip records | busId, status, startTime |
| stopevents | Stop arrival/departure | tripId, stopId, status |
| studentassignments | Student-bus mapping | studentId, busId, stopId |

---

## 🎯 Common Operations

### Create a New Student
```javascript
// API Call
POST /api/students
{
  "username": "2024001",
  "name": "John Doe", 
  "phone": "9876543210",
  "email": "john@example.com",
  "busId": "bus_id_here",
  "stopId": "stop_id_here"
}

// Result: Student can login and see assigned bus
```

### Start a Trip
```javascript
// API Call
POST /api/trips/start
{
  "busId": "bus_id_here",
  "routeId": "route_id_here",
  "direction": "to_college"
}

// Result: Trip starts, students can track
```

### Share Location (Driver)
```javascript
// WebSocket Event
socket.emit('location:update', {
  busId: 'bus_id_here',
  lat: 17.1234,
  lng: 81.5678,
  timestamp: Date.now()
});

// Result: Location broadcast to all students
```

---

## 🔐 Security Quick Reference

### JWT Token
- **Storage:** localStorage (key: 'tm_token')
- **Expiry:** 12 hours
- **Format:** Bearer token in Authorization header

### Password Hashing
- **Algorithm:** bcrypt
- **Rounds:** 10
- **Reset:** Via email (forgot password)

### API Protection
- **Auth Middleware:** Validates JWT on protected routes
- **Role Middleware:** Checks user role for admin routes
- **Rate Limiting:** 10 login attempts per 15 minutes

---

## 🌐 WebSocket Events

### Client → Server
```javascript
'location:update'        // Driver shares location
'disconnect'             // Client disconnects
```

### Server → Client
```javascript
'bus:location'          // Broadcast bus location
'trip:started'          // Trip started notification
'trip:ended'            // Trip ended notification
'stop:arrived'          // Stop arrival notification
'stats:live_visitors'   // Live visitor count
```

---

## 📊 Dashboard Metrics

### Admin Dashboard Shows:
- 📊 Total Buses
- 👨‍✈️ Total Drivers
- 🎓 Total Students  
- 🚍 Active Trips
- 🗺️ Live Map with all buses
- 📈 Recent activity feed

### Driver Dashboard Shows:
- 🚌 Assigned bus details
- 🗺️ Route with stops
- ⏱️ Current trip status
- 📍 Location sharing status

### Student Dashboard Shows:
- 🚍 Assigned bus
- 📍 Current bus location
- ⏰ ETA to their stop
- 🗺️ Live map
- 🔔 Notifications

---

## 🛠️ Environment Variables

### Backend (.env)
```env
MONGO_URI=mongodb://localhost:27017
DB_NAME=AcropolisBusSystemv1
JWT_SECRET=your_secret_here
PORT=5000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend (Vite)
```env
VITE_BACKEND_URL=http://localhost:5000
```

---

## 📱 Mobile Testing

### Access from Phone
1. Both devices on same WiFi
2. Find your computer's IP (ipconfig/ifconfig)
3. Access: http://[YOUR_IP]:5173
4. Backend automatically detected

---

## 🐛 Quick Debugging

### Issue: Can't login
```bash
# Check backend is running
curl http://localhost:5000

# Check database connection
# Look for: "✅ MongoDB connected"

# Check credentials in database
# Use MongoDB Compass or mongo shell
```

### Issue: Bus not showing on map
```bash
# Check trip is active
GET /api/trips/active

# Check WebSocket connection
# Browser console: socket.connected should be true

# Check driver is sharing location
# Should see 'location:update' events every 5 seconds
```

### Issue: ETA not updating
```bash
# Check location updates frequency
# Check route has stops with coordinates
# Check trip status is 'ongoing'
# Verify calculations in backend logs
```

### Issue: Port already in use
```powershell
# Kill process on port 5000
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process -Force

# Kill process on port 5173
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process -Force
```

---

## 🚨 Emergency Procedures

### Reset Admin Password
```javascript
// Run in backend directory
node backend/scripts/seed.js

// This creates/resets admin account: ad1/ad1
```

### Clear All Trips
```javascript
// MongoDB query
db.trips.updateMany(
  { status: 'ongoing' },
  { $set: { status: 'completed' } }
)
```

### Reset Database
```bash
# Stop backend
# Drop database
mongosh
use AcropolisBusSystemv1
db.dropDatabase()

# Restart backend (auto-creates default admin)
```

---

## 📦 Installation Commands

### First Time Setup

**1. Install Dependencies:**
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

**2. Setup MongoDB:**
```bash
# Install MongoDB Community Edition
# Start MongoDB service
mongod
```

**3. Configure Environment:**
```bash
# Create backend/.env file
# Copy from backend/.env.example
# Update MongoDB URI and secrets
```

**4. Start Servers:**
```bash
# Backend
cd backend
node server.js

# Frontend (new terminal)
cd frontend
npm run dev
```

---

## 📞 Support Information

**Developer:** Akshat Bhardwaj
**Email:** bhardwajakshat320@gmail.com
**Institution:** Acropolis Institute
**Project:** Campus Bus Tracking System

**GitHub:** https://github.com/REAPER2705/G-6techtransit

---

## 🎓 Learning Resources

### Understanding the Code
1. **Frontend:** React hooks (useState, useEffect, useContext)
2. **Backend:** Express middleware, MongoDB queries
3. **Real-time:** Socket.IO events and rooms
4. **Maps:** Leaflet markers and polylines
5. **Auth:** JWT tokens and bcrypt hashing

### Extending the System
- Add SMS notifications → Integrate Twilio
- Add payment system → Integrate Razororpay
- Add attendance tracking → QR code scanning
- Add route optimization → Google Maps API
- Add analytics dashboard → Chart.js

---

## ⚡ Quick Commands Cheat Sheet

```bash
# Start Backend
cd backend && node server.js

# Start Frontend
cd frontend && npm run dev

# Check Backend Status
curl http://localhost:5000

# Check Frontend Status
curl http://localhost:5173

# View Backend Logs
# Check terminal where node server.js is running

# View Frontend Logs
# Check terminal where npm run dev is running

# Stop Servers
# Press Ctrl+C in each terminal

# Restart MongoDB
net start MongoDB    # Windows
sudo systemctl start mongod    # Linux

# Check MongoDB Status
mongosh --eval "db.adminCommand('ping')"

# View MongoDB Database
mongosh
use AcropolisBusSystemv1
show collections
db.users.find()
```

---

**Last Updated:** December 2026
**Quick Reference Version:** 1.0
