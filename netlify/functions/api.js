const express = require('express');
const serverless = require('serverless-http');
const { getStore } = require('@netlify/blobs');

const app = express();
app.use(express.json());

// Netlify Blobs database operations
// Initialize the store ONCE at the top level
const store = getStore({ name: 'healthqueue-data', consistency: 'strong' });
const DB_KEY = 'database.json';

async function loadDatabase() {
    try {
        // Updated to use store.get with type: 'json'
        const result = await store.get(DB_KEY, { type: 'json' });
        if (result) {
            return result; // Result is already parsed because of type: 'json'
        }
    } catch (error) {
        console.log('Database not found, will initialize new one');
    }
    
    // Return empty database structure if none exists
    return {
        clinics: [],
        appointments: []
    };
}

async function saveDatabase(db) {
    try {
        // Updated to use store.setJSON
        await store.setJSON(DB_KEY, db);
        console.log('Database saved successfully');
    } catch (error) {
        console.error('Error saving database:', error);
        throw error;
    }
}

// Initialize Pasig City barangays
async function initializeClinics() {
    const db = await loadDatabase();
    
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
        
        await saveDatabase(db);
        console.log('Initialized clinics with', db.clinics.length, 'health stations');
    }
    
    return db;
}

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

function getClinicBookingCount(appointments, clinicId) {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(apt => 
        apt.clinicId === clinicId && 
        apt.appointmentTime.startsWith(today) && 
        apt.status === 'booked'
    ).length;
}

// API Routes

// Get all clinics with current queue status
app.get('/api/clinics', async (req, res) => {
    try {
        const db = await loadDatabase();
        const clinicsWithStatus = db.clinics.map(clinic => {
            const bookedSlots = getClinicBookingCount(db.appointments, clinic.id);
            const estimatedWaitTime = bookedSlots * 5; // 5 minutes per patient
            
            return {
                ...clinic,
                bookedSlots,
                estimatedWaitTime
            };
        });
        
        res.json(clinicsWithStatus);
    } catch (error) {
        console.error('Error fetching clinics:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Book a slot
app.post('/api/book', async (req, res) => {
    try {
        const { clinicId, patientName } = req.body;
        
        if (!clinicId || !patientName) {
            return res.status(400).json({ error: 'Clinic ID and patient name are required' });
        }
        
        const db = await loadDatabase();
        const clinic = db.clinics.find(c => c.id === clinicId);
        if (!clinic) {
            return res.status(404).json({ error: 'Clinic not found' });
        }
        
        const currentBookings = getClinicBookingCount(db.appointments, clinicId);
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
        await saveDatabase(db);
        
        res.json({
            success: true,
            appointment: {
                ...appointment,
                clinicName: clinic.name,
                clinicOperatingHours: clinic.operatingHours
            }
        });
    } catch (error) {
        console.error('Error booking appointment:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get appointments for a clinic (Admin view)
app.get('/api/admin/appointments', async (req, res) => {
    try {
        const { clinicId } = req.query;
        
        if (!clinicId) {
            return res.status(400).json({ error: 'Clinic ID is required' });
        }
        
        const db = await loadDatabase();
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
                bookedSlots: getClinicBookingCount(db.appointments, clinicId)
            },
            appointments
        });
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update appointment status (Complete/Cancel)
app.patch('/api/admin/appointments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!['completed', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status. Must be "completed" or "cancelled"' });
        }
        
        const db = await loadDatabase();
        const appointment = db.appointments.find(apt => apt.id === id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }
        
        appointment.status = status;
        await saveDatabase(db);
        
        res.json({ success: true, appointment });
    } catch (error) {
        console.error('Error updating appointment:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Initialize database on first run
initializeClinics().catch(console.error);

// Export the serverless handler
module.exports.handler = serverless(app);