# Simple Pendulum Simulation

A distributed pendulum simulation system with 5 independent pendulum nodes, collision detection, and a web-based UI. See [requirements.md](./requirements.md) for full specifications.

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

```bash
# Install dependencies for all services
npm install

# Install UI client dependencies
cd services/ui/client && npm install && cd ../../..
```

### Running the System

**Start all backend services at once**

```bash
npm run start:all:servers
```

This will start:
- MQTT broker (port 1883)
- 5 pendulum nodes (ports 3001-3005)

Then in a separate terminal:

```bash
npm run start:all:clients
```

This will start:
- UI server (port 4000)
- UI client (Vite dev server, typically port 5173)

### Accessing the UI

Open your browser to `http://localhost:5173` (or the port shown in the Vite output).

## Architecture Overview

The system consists of:

- **MQTT Broker**: Guaranteed-delivery message broker for inter-node communication
- **5 Pendulum Nodes**: Independent Node.js processes running physics simulations
- **UI Server**: Express.js API aggregating data from all pendulum nodes
- **UI Client**: React + Vite frontend for visualization and control

## Requirements Implementation

### REST Interface

✅ **Requirement 1.1**: Set initial configuration (angular offset, mass, string length)
- **Implementation**: `POST /config` endpoint on each pendulum node accepts JSON configuration
- **UI**: Configuration form and drag-and-drop canvas allow setting initial angle, mass (radius), and length

✅ **Requirement 1.2**: Read last coordinates for visualization
- **Implementation**: `GET /state` endpoint returns current pendulum position and state
- **UI**: Polls all 5 nodes periodically (configurable refresh rate) via UI server aggregator

✅ **Requirement 1.3**: Run 5 instances on separate TCP ports
- **Implementation**: Each node runs on ports 3001-3005, configurable via `PORT` environment variable
- **Startup**: `run-all.sh` script launches all 5 instances automatically

### Configuration

✅ **Requirement 2.1**: Each node knows its immediate neighbours
- **Implementation**: `NodeCoordinator` class calculates neighbour relationships (nodes with IDs ±1)
- **Configuration**: Neighbour URLs are included in each node's configuration and passed via REST

### UI Features

✅ **Requirement 3.1**: Single UI process displaying all 5 pendulums
- **Implementation**: React application with canvas rendering all pendulums simultaneously

✅ **Requirement 3.2**: Configure pendulums (angle, mass, length)
- **Implementation**: Configuration form with inputs for each parameter, plus drag-and-drop canvas

✅ **Requirement 3.3**: Drag-and-drop canvas for start position
- **Implementation**: Interactive canvas allows dragging pendulum bob to set initial angle and position

✅ **Requirement 3.4**: Transfer configuration as JSON to REST API
- **Implementation**: All configuration changes are sent as JSON via `POST /api/pendulums/:id/config`

✅ **Requirement 3.5**: Simulation controls (start, pause, stop)
- **Implementation**: Control buttons broadcast commands to all nodes via UI server

✅ **Requirement 3.6**: Periodic polling of pendulum instances
- **Implementation**: UI polls `/api/pendulums` endpoint which aggregates state from all 5 nodes
- **Refresh Rate**: Configurable polling interval (default: few frames per second)

### Simulation Behavior

✅ **Requirement 4.1**: Each node watches immediate neighbours via REST
- **Implementation**: `CollisionDetector` periodically fetches neighbour positions using configured neighbour URLs

✅ **Requirement 4.2**: Send STOP message via MQTT when pendulums come too close
- **Implementation**: When collision threshold is exceeded, node publishes STOP message to MQTT topic
- **Guaranteed Delivery**: MQTT with QoS ensures message delivery to all 5 instances

✅ **Requirement 4.3**: Stop immediately on STOP, wait 5 seconds, then send RESTART
- **Implementation**: `SimulationController` handles STOP messages, pauses simulation, waits 5000ms, then publishes RESTART message

✅ **Requirement 4.4**: Restart only after receiving all 5 RESTART messages
- **Implementation**: `SimulationController` tracks received RESTART messages and only resumes when all 5 nodes have sent RESTART
- **Reset**: All pendulums reset to their original configured positions before resuming

### Design Decisions

- **MQTT for Guaranteed Delivery**: Uses MQTT with QoS to ensure collision STOP/RESTART messages are reliably delivered
- **REST for State Polling**: Lightweight HTTP polling for neighbour position checks and UI updates
- **Node Coordinator Pattern**: Centralized neighbour calculation logic for maintainability
- **Simulation Controller**: State machine pattern for managing stop/restart coordination

## API Endpoints

### Pendulum Node Endpoints (ports 3001-3005)

- `GET /state` - Get current pendulum state (position, velocity, configuration)
- `POST /config` - Update pendulum configuration (angle, mass, length, etc.)
- `POST /control` - Control simulation (start, pause, stop)

### UI Server Endpoints (port 4000)

- `GET /api/pendulums` - Get aggregated state from all 5 pendulum nodes
- `POST /api/pendulums/:id/config` - Update configuration for a specific pendulum
- `POST /api/control` - Broadcast control commands to all pendulums

## Environment Variables

- `PORT` - Port for pendulum node (default: 3001)
- `MQTT_URL` - MQTT broker URL (default: mqtt://localhost:1883)
- `UI_PORT` - Port for UI server (default: 4000)

