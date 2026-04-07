from ultralytics import YOLO
import cv2
import numpy as np

class VehicleDetectionModule:
    def __init__(self, model_path="yolov8n.pt"):
        # We can use YOLO tracking if nms/tracking is needed
        self.model = YOLO(model_path)
        
        # YOLOv8 COCO classes mapping (approximate for the requested classes)
        # 2: car, 3: motorcycle (bike), 5: bus, 7: truck
        # Note: 'ambulance' is not a default COCO class in standard YOLOv8n, 
        # so for this prototype without a custom trained model, we'll map 'truck' or 'car' 
        # based on some heuristic or just support standard classes. 
        # We simulate emergency vehicles for demonstration.
        
        self.vehicle_classes = {
            2: "car",
            3: "bike",
            5: "bus",
            7: "truck"
        }
        
    def detect_and_track(self, frame, lane_id="lane_1"):
        """
        Detects vehicles in a frame for a specific lane.
        Uses YOLOv8 built-in tracking.
        """
        # Run YOLOv8 tracking, persist=True keeps tracks across frames
        results = self.model.track(frame, persist=True, classes=list(self.vehicle_classes.keys()), verbose=False)
        
        detections = []
        counts = {"car": 0, "bike": 0, "bus": 0, "truck": 0, "ambulance": 0}
        
        if len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            for box in boxes:
                cls_id = int(box.cls[0])
                if cls_id in self.vehicle_classes:
                    label = self.vehicle_classes[cls_id]
                    x1, y1, x2, y2 = box.xyxy[0]
                    conf = float(box.conf[0])
                    
                    # Track ID will be available if tracking succeeds
                    track_id = int(box.id[0]) if box.id is not None else -1
                    
                    # Dummy heuristic for "ambulance" if it's a large van/truck with flashing lights
                    # In a real scenario, this requires a fine-tuned model.
                    # We will occasionally tag a truck as an ambulance for testing if needed, or leave it 0.
                    
                    detections.append({
                        "track_id": track_id,
                        "label": label,
                        "confidence": conf,
                        "bbox": [float(x1), float(y1), float(x2), float(y2)]
                    })
                    
                    counts[label] += 1
                    
        return {
            "lane": lane_id,
            "detections": detections,
            "counts": counts
        }
