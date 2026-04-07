# AI Smart Traffic Control System

## Overview
This project implements an AI-based traffic signal control system using Computer Vision (YOLOv8) and a React Dashboard.

## Prerequisites
- **Python 3.8+**
- **Node.js & npm**
- **Webcam** (optional, but needed for live feed)

## Setup & Run

### 1. One-Click Start (Recommended)
Double-click the `start_project.bat` file in this folder.
It will:
1.  Install Python dependencies.
2.  Start the Backend API (FastAPI) on port 8000.
3.  Install Node dependencies.
4.  Start the Frontend Dashboard (Vite) on port 5173.

### 2. Manual Setup

**Backend:**
```bash
cd backend
pip install -r requirements.txt
python main.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Features
- **Real-time Vehicle Detection**: Uses YOLOv8 (nano model) to count cars, buses, trucks, and motorcycles.
- **Traffic Dashboard**: Shows live video feed with bounding boxes and traffic stats.
- **Smart Signal Control**: Logic to switch signals based on density (simulated logic in this prototype).
- **WebSocket Streaming**: Low-latency video streaming from backend to frontend.
