const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// In-memory database with file persistence
let db = {
    clinics: [],
    appointments: []
};

// Load database from file if exists
const dbFile = path.join(__dirname, 'db.json');
if (fs.existsSync(dbFile)) {
    try {
        const data = fs.readFileSync(dbFile, 'utf8');
        db = JSON.parse(data);
    } catch (error) {
        console.error('Error loading database:', error);
    }
}

// Save database to file
function saveDatabase() {
    try {
        fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
    } catch (error) {
        console.error('Error saving database:', error);
    }
}

// Initialize Pasig City barangays
function initializeClinics() {
    if (db.clinics.length === 0) {
        const barangays = [
            "Bagong Ilog", "Bagong Katipunan", "Bambang", "Buting", "Caniogan",
            "Dela Paz", "Kalawaan", "Kapasigan", "Kapitolyo", "Malinao",
            "Manggahan", "Maybunga", "Oranbo", "Palatiw", "Pinagbuhatan",
            "Pineda", "Rosario", "Sagad", "San Antonio", "San Joaquin",
            "San Jose", "San Miguel", "San Nicolas", "Santa Cruz", "Santa Lucia",
            "Santa Rosa", "Santo Tomas", "Santolan", "Sumilang", "Ugong"
        ];

        db.clinics = barangays.map(barangay => {
            const clinicId = barangay.toLowerCase()
                .replace(/\s+/g, '-')
                .replace(/ñ/g, 'n');
            
            return {
                id: clinicId,
                name: `Barangay ${barangay} Health Station`,
                dailyCapacity: 50,
                operatingHours: "8:00 AM - 3:00 PM"
            };
        });
        saveDatabase();
    }
}

initializeClinics();

// Helper functions
function generateConfirmationCode(clinicId) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 4; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const clinicPrefix = clinicId.substring(0, 3).toUpperCase();
    return `${clinicPrefix}-${result}`;
}

function getAppointmentsForDate(date) {
    const today = new Date().toISOString().split('T')[0];
    return db.appointments.filter(apt => 
        apt.appointmentTime.startsWith(today) && apt.status === 'booked'
    );
}

function getClinicBookingCount(clinicId) {
    const today = new Date().toISOString().split('T')[0];
    return db.appointments.filter(apt => 
        apt.clinicId === clinicId && 
        apt.appointmentTime.startsWith(today) && 
        apt.status === 'booked'
    ).length;
}

// API Routes

// Get all clinics with current queue status
app.get('/api/clinics', (req, res) => {
    const clinicsWithStatus = db.clinics.map(clinic => {
        const bookedSlots = getClinicBookingCount(clinic.id);
        const estimatedWaitTime = bookedSlots * 5; // 5 minutes per patient
        
        return {
            ...clinic,
            bookedSlots,
            estimatedWaitTime
        };
    });
    
    res.json(clinicsWithStatus);
});

// Book a slot
app.post('/api/book', (req, res) => {
    const { clinicId, patientName } = req.body;
    
    if (!clinicId || !patientName) {
        return res.status(400).json({ error: 'Clinic ID and patient name are required' });
    }
    
    const clinic = db.clinics.find(c => c.id === clinicId);
    if (!clinic) {
        return res.status(404).json({ error: 'Clinic not found' });
    }
    
    const currentBookings = getClinicBookingCount(clinicId);
    if (currentBookings >= clinic.dailyCapacity) {
        return res.status(400).json({ error: 'This clinic is full for today. Please check tomorrow.' });
    }
    
    const slotNumber = currentBookings + 1;
    const appointmentTime = new Date().toISOString();
    const confirmationCode = generateConfirmationCode(clinicId);
    
    const appointment = {
        id: `apt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        clinicId,
        patientName,
        appointmentTime,
        slotNumber,
        confirmationCode,
        status: 'booked'
    };
    
    db.appointments.push(appointment);
    saveDatabase();
    
    res.json({
        success: true,
        appointment: {
            ...appointment,
            clinicName: clinic.name,
            clinicOperatingHours: clinic.operatingHours
        }
    });
});

// Get appointments for a clinic (Admin view)
app.get('/api/admin/appointments', (req, res) => {
    const { clinicId } = req.query;
    
    if (!clinicId) {
        return res.status(400).json({ error: 'Clinic ID is required' });
    }
    
    const clinic = db.clinics.find(c => c.id === clinicId);
    if (!clinic) {
        return res.status(404).json({ error: 'Clinic not found' });
    }
    
    const today = new Date().toISOString().split('T')[0];
    const appointments = db.appointments
        .filter(apt => 
            apt.clinicId === clinicId && 
            apt.appointmentTime.startsWith(today)
        )
        .sort((a, b) => a.slotNumber - b.slotNumber);
    
    res.json({
        clinic: {
            ...clinic,
            bookedSlots: getClinicBookingCount(clinicId)
        },
        appointments
    });
});

// Update appointment status (Complete/Cancel)
app.patch('/api/admin/appointments/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be "completed" or "cancelled"' });
    }
    
    const appointment = db.appointments.find(apt => apt.id === id);
    if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' });
    }
    
    appointment.status = status;
    saveDatabase();
    
    res.json({ success: true, appointment });
});

// Serve index.html for root and admin routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`HealthQueue server running on port ${PORT}`);
    console.log(`Access the application at: http://localhost:${PORT}`);
    console.log(`Admin panel at: http://localhost:${PORT}/admin`);
});