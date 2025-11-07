# HealthQueue Netlify Deployment Guide

## Overview
The HealthQueue application has been successfully refactored from a Node.js/Express server to a fully serverless Netlify application using only Netlify-native resources.

## Architecture Changes

### Previous Architecture (Node.js/Express)
- Backend: Express server with file system persistence
- Frontend: Static HTML served by Express
- Data: `db.json` file system operations using `fs.readFile`/`fs.writeFile`
- Hosting: Traditional server hosting

### New Architecture (Netlify Serverless)
- Backend: Netlify Functions with Express wrapped in `serverless-http`
- Frontend: Static files served by Netlify CDN
- Data: Netlify Blobs for persistent JSON storage
- Hosting: Netlify serverless platform

## Key Refactoring Changes

### 1. File System → Netlify Blobs
**Before:**
```javascript
// Load from file
const data = fs.readFileSync(dbFile, 'utf8');
db = JSON.parse(data);

// Save to file
fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
```

**After:**
```javascript
// Load from Netlify Blobs
const result = await get({ key: 'database.json' });
if (result) {
    db = JSON.parse(result);
}

// Save to Netlify Blobs
await set({
    key: 'database.json',
    data: JSON.stringify(db, null, 2)
});
```

### 2. Express → Serverless Function
**Before:**
```javascript
const express = require('express');
const app = express();
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
```

**After:**
```javascript
const express = require('express');
const serverless = require('serverless-http');
const app = express();
// ... routes ...
module.exports.handler = serverless(app);
```

### 3. Static File Serving
- Frontend files now served directly by Netlify CDN
- API calls redirected to serverless functions via `netlify.toml`

## File Structure
```
/
├── netlify.toml              # Netlify configuration
├── package.json              # Dependencies and scripts
├── netlify/
│   └── functions/
│       └── api.js            # Serverless backend function
└── public/
    ├── index.html            # Frontend application
    └── db.json              # Fallback data (not used directly)
```

## Deployment Steps

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Local Development:**
   ```bash
   npm run dev  # Runs netlify dev
   ```

3. **Deploy to Netlify:**
   - Connect your repository to Netlify
   - Netlify will automatically detect the configuration
   - Build command: `npm run build`
   - Publish directory: `public`

## Netlify Configuration Features

### Redirects (`netlify.toml`)
- `/api/*` → `/.netlify/functions/api` (API routing)
- `/admin` → `/` (Single page application routing)
- `/` → `/index.html` (Static file serving)

### Environment Variables
No environment variables required - all configuration is self-contained.

## API Endpoints (Unchanged)
- `GET /api/clinics` - Get all clinics with queue status
- `POST /api/book` - Book a clinic slot
- `GET /api/admin/appointments` - Get appointments for admin
- `PATCH /api/admin/appointments/:id` - Update appointment status
- `GET /api/health` - Health check

## Frontend Changes
The frontend (`public/index.html`) requires **NO changes** - it continues to make the same API calls to `/api/*` which are now automatically redirected to the serverless functions.

## Data Persistence
- All data is stored in Netlify Blobs with the key `database.json`
- Database structure: `{ clinics: [...], appointments: [...] }`
- Automatic initialization of 30 Pasig City barangays on first run
- State persists between serverless function invocations

## Benefits of Netlify Architecture
1. **Cost-effective**: No server costs, pay per function execution
2. **Scalable**: Automatically scales with traffic
3. **Global CDN**: Fast static file delivery worldwide
4. **Serverless**: No server management required
5. **Netlify Native**: Uses only Netlify's built-in features
6. **Reliable**: Blobs provide persistent storage without external dependencies

## Limitations
- Cold start latency for serverless functions (typically <100ms)
- Function execution time limits (Netlify typically ~10 seconds)
- Blob storage has usage limits but is sufficient for this application

## Maintenance
- No server maintenance required
- Database automatically backed up via Netlify's blob storage
- Easy rollbacks through Netlify's deployment history