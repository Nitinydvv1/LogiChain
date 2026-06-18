# 🚚 LogiChain: Real-Time Multi-Stop Logistics & Telemetry HUD

[![Node.js Backend](https://img.shields.io/badge/Backend-Node.js%20%2F%20Express-emerald?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![React Frontend](https://img.shields.io/badge/Frontend-React%20%2F%20Leaflet-sky?style=for-the-badge&logo=react)](https://react.dev/)
[![Redis Caching](https://img.shields.io/badge/Cache-Redis-red?style=for-the-badge&logo=redis)](https://redis.io/)
[![MongoDB ODM](https://img.shields.io/badge/Database-MongoDB%20%2F%20Mongoose-emerald?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)

LogiChain is an advanced, production-grade real-time dispatch dashboard and route optimization system. It pairs microsecond-speed Redis caching for location coordinates, Socket.io bi-directional messaging for active tracking, Turf.js for atomic geofencing perimeters, and Leaflet Maps for a dark-mode command control dashboard.

---

## 🛠️ System Architecture

```mermaid
flowchart TD
    subgraph Simulator [GPS Telemetry Simulator]
        S[simulate.js] -- "WS: driver_ping [lng, lat]" --> SocketServer
    end

    subgraph Backend [LogiChain Express Backend]
        SocketServer[Socket.io Server]
        Redis[(Redis Cache)]
        Mongo[(MongoDB Database)]
        Turf[Turf.js Geofence Logic]

        SocketServer -- "Cache coordinates" --> Redis
        SocketServer -- "Atomic findOneAndUpdate" --> Mongo
        SocketServer -- "Evaluate distance" --> Turf
        Turf -- "Transition stop status" --> Mongo
        Turf -- "Emit: geofence_alert" --> SocketServer
    end

    subgraph Frontend [React HUD Dashboard]
        Dash[App.jsx] -- "WS: Query role=admin" --> SocketServer
        SocketServer -- "WS: location_update" --> DispatcherMap
        SocketServer -- "WS: geofence_alert" --> Timeline
        SocketServer -- "WS: geofence_alert" --> LogFeed
        
        subgraph UI [HUD Grid Panel]
            DispatcherMap[DispatcherMap.jsx <br/> Leaflet Dark Map]
            Timeline[Timeline.jsx <br/> Itinerary Flow]
            LogFeed[LogFeed.jsx <br/> Automatic Geofence Logs]
        end

        Dash -- "Auto-sync loadTripConfig on reconnect" --> SocketServer
    end
    
    style Backend fill:#0f172a,stroke:#1e293b,stroke-width:2px;
    style Frontend fill:#020617,stroke:#34d399,stroke-width:2px;
    style Simulator fill:#090d16,stroke:#38bdf8,stroke-width:2px;
```

---

## ✨ Features

* **Interactive Dark HUD**: Built using CartoDB Dark Matter base maps, custom glowing route vectors, pulsing driver indicator nodes, and color-coded stop checkpoints.
* **Atomic Geofencing Operations**: Enforces geofencing status transitions (`Pending` ➔ `Arrived` ➔ `Departed`) using atomic MongoDB updates to prevent race conditions and duplicate trigger warnings.
* **GPS Telemetry Caching**: Stores latest location coordinates under `driver:location:<driverId>` keys in Redis for high-speed cache lookups.
* **Auto-Reconnection Synchronization**: Frontend HUD automatically re-polls the database for the active trip state upon WebSocket reconnection to guarantee zero state mismatch.
* **Automatic Bounds Checks**: Rejects invalid or out-of-range latitude/longitude pings at the Socket gateway before they hit calculations, maintaining server uptime.

---

## 📂 Folder Directory

```text
LogiChain/
├── simulator/
│   └── simulate.js         # GPS waypoint driving path simulation script
├── frontend/               # React (Vite) application
│   ├── src/
│   │   ├── App.jsx         # HUD Layout manager & socket connector
│   │   ├── index.css       # Tailwind + radar pulse animation setups
│   │   └── components/
│   │       ├── DispatcherMap.jsx  # Interactive Leaflet Map
│   │       ├── Timeline.jsx       # Vertical stop timeline
│   │       ├── LogFeed.jsx        # Live system geofence trigger logger
│   │       └── Metrics.jsx        # Fleet & SLA KPI cards
├── src/                    # Node.js/Express backend
│   ├── server.js           # Server startup and process listeners
│   ├── app.js              # REST endpoints config
│   ├── config/
│   │   ├── db.js           # MongoDB connection pooling
│   │   └── redis.js        # Redis connection + backoff retry strategy
│   ├── models/
│   │   └── Trip.js         # Mongoose Trip & Stop schemas
│   └── services/
│       ├── socket.js       # Socket.io connection coordinator
│       └── geofence.js     # Turf.js distance calculations & database updater
```

---

## ⚡ Quick Start & Installation

### 1. Prerequisites
Ensure you have the following running locally:
* **Node.js** (v18+)
* **MongoDB**
* **Redis** (Port 6379)

### 2. Backend Setup
1. From the project root, install dependencies:
   ```bash
   npm install
   ```
2. Create your `.env` configuration file:
   ```env
   PORT=5001
   MONGODB_URI=mongodb://localhost:27017/logichain
   REDIS_URL=redis://localhost:6379
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the `frontend/` directory and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173/` in your browser.

### 4. Trigger Live Simulation
In a third terminal window, run the vehicle route simulator to watch the telemetry dashboard update reactively:
```bash
npm run simulator
```

---

## 🧪 Verification & Tests

To execute the unit and integration validation suites:
* Run the mock integration flow (evaluates Turf distance checks and status transitions):
  ```bash
  npm run test:flow
  ```
* Run coordinate input validation checkers:
  ```bash
  node scratch/test-validation.js
  ```
