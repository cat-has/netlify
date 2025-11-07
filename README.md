# HealthQueue - Pasig City Health Stations Queue Management

A full-stack micro-application for managing patient queues at barangay health stations in Pasig City, Philippines.

## Features

### Patient View
- View all 30 Pasig City barangay health stations
- See real-time queue status and estimated wait times
- Book appointment slots with automatic capacity checking
- Receive confirmation codes for appointments
- Mobile-responsive design

### Admin View
- Select and manage any health station's queue
- View all scheduled appointments for the day
- Mark appointments as completed or cancelled
- Real-time updates as queue changes

## Technology Stack

- **Backend**: Node.js + Express
- **Frontend**: Single HTML page with Tailwind CSS
- **Data**: In-memory JSON storage with file persistence
- **No external dependencies**: Self-contained application

## Installation & Setup

1. **Install dependencies**:
   ```bash
   pnpm install
   ```
   or
   ```bash
   npm install
   ```

2. **Start the server**:
   ```bash
   node server.js
   ```
   or
   ```bash
   npm start
   ```

3. **Access the application**:
   - Patient View: http://localhost:3000
   - Admin View: http://localhost:3000/admin

## Usage

### For Patients
1. Open the main page to see all health stations
2. Check current queue status and operating hours
3. Click "Book a Slot" for your preferred station
4. Enter your full name in the booking form
5. Receive confirmation with queue number and code
6. Show confirmation code to health station staff

### For Health Station Staff
1. Navigate to Admin View
2. Select your health station from the dropdown
3. View today's appointments in queue order
4. Click "Complete" when patient is served
5. Click "Cancel" for no-shows or cancellations

## Data Structure

### Clinic Model
- `id`: Clinic identifier (e.g., "bambang")
- `name`: Full clinic name
- `dailyCapacity`: Maximum patients per day (50)
- `operatingHours`: Operating schedule (8:00 AM - 3:00 PM)

### Appointment Model
- `id`: Unique appointment ID
- `clinicId`: Associated clinic
- `patientName`: Patient's full name
- `appointmentTime`: ISO timestamp
- `slotNumber`: Queue position (1-50)
- `confirmationCode`: Unique code (e.g., "BMB-A5C2")
- `status`: "booked" | "completed" | "cancelled"

## Pasig City Barangays Included

All 30 barangays of Pasig City are pre-loaded:
- Bagong Ilog, Bagong Katipunan, Bambang, Buting, Caniogan
- Dela Paz, Kalawaan, Kapasigan, Kapitolyo, Malinao
- Manggahan, Maybunga, Oranbo, Palatiw, Pinagbuhatan
- Pineda, Rosario, Sagad, San Antonio, San Joaquin
- San Jose, San Miguel, San Nicolas, Santa Cruz, Santa Lucia
- Santa Rosa, Santo Tomas, Santolan, Sumilang, Ugong

## API Endpoints

- `GET /api/clinics` - Get all clinics with queue status
- `POST /api/book` - Book an appointment
- `GET /api/admin/appointments?clinicId={id}` - Get clinic appointments
- `PATCH /api/admin/appointments/{id}` - Update appointment status

## Features

- **Self-contained**: No external APIs, databases, or services required
- **Local persistence**: Data saved to `db.json` file
- **Real-time updates**: Queue status updates automatically
- **Responsive design**: Works on desktop and mobile devices
- **Error handling**: Comprehensive error messages and validation
- **Simple deployment**: Single server.js file with static frontend

## Author

Created by MiniMax Agent for healthcare accessibility in the Philippines.