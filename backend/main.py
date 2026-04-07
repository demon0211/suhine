from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from detector import VehicleDetector
from controller import TrafficController
import cv2
import numpy as np
import base64
import json

app = FastAPI(title="AI Smart Traffic Control System")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize modules
detector = VehicleDetector()
controller = TrafficController()

@app.get("/")
def read_root():
    return {"status": "online", "message": "AI Smart Traffic Control System API"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket Client Connected!")
    try:
        while True:
            # Receive JSON payload with 4 images directly
            # This automatically handles the large frame decoding
            payload = await websocket.receive_json()
            print("Received image payload from frontend")

            current_densities = {"North": 0, "South": 0, "East": 0, "West": 0}
            all_detections = {}
            all_counts = {}

            # Process each lane's image
            for lane in ["North", "South", "East", "West"]:
                base64_img = payload.get(lane)
                if base64_img:
                    try:
                        # Remove base64 header if present (e.g., "data:image/jpeg;base64,")
                        if "," in base64_img:
                            base64_img = base64_img.split(",")[1]
                            
                        # Decode base64 to image
                        img_bytes = base64.b64decode(base64_img)
                        nparr = np.frombuffer(img_bytes, np.uint8)
                        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                        
                        if frame is not None:
                            detections, counts = detector.detect(frame)
                            current_densities[lane] = counts.get("total", 0)
                            all_detections[lane] = detections
                            all_counts[lane] = counts
                    except Exception as img_e:
                        print(f"Error processing image for lane {lane}: {img_e}")

            # Update Traffic Controller based on analyzed densities
            controller.update(current_densities)
            state = controller.get_state()
            
            await websocket.send_json({
                "detections": all_detections,
                "counts": all_counts,
                "signal_state": state,
                "lane_densities": current_densities
            })
            print("Sent processed results back to frontend")
            
    except WebSocketDisconnect:
        print("WebSocket client disconnected normally")
    except Exception as e:
        print(f"WebSocket Error: {e}")

# Document Formatter Routes
from fastapi import File, UploadFile
from formatter import DocumentFormatter
from fastapi.responses import JSONResponse, Response

doc_formatter = DocumentFormatter()

@app.post("/upload-doc")
async def upload_document(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        analysis = doc_formatter.process_document(contents)
        return JSONResponse(content={"status": "success", "analysis": analysis})
    except Exception as e:
        return JSONResponse(content={"status": "error", "message": str(e)}, status_code=500)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
