from ultralytics import YOLO
import cv2
import numpy as np

class VehicleDetector:
    def __init__(self, model_path="yolov8n.pt"):
        self.model = YOLO(model_path)
        # Class IDs for vehicles in COCO dataset
        # 2: car, 3: motorcycle, 5: bus, 7: truck
        self.vehicle_classes = [2, 3, 5, 7]

    def detect(self, frame):
        results = self.model(frame, stream=True)
        detections = []
        
        vehicle_count = {
            "car": 0,
            "motorcycle": 0,
            "bus": 0,
            "truck": 0,
            "total": 0
        }

        for result in results:
            boxes = result.boxes
            for box in boxes:
                cls = int(box.cls[0])
                if cls in self.vehicle_classes:
                    x1, y1, x2, y2 = box.xyxy[0]
                    conf = float(box.conf[0])
                    label = self.model.names[cls]
                    
                    detections.append({
                        "label": label,
                        "confidence": conf,
                        "bbox": [float(x1), float(y1), float(x2), float(y2)]
                    })
                    
                    if label in vehicle_count:
                        vehicle_count[label] += 1
                    vehicle_count["total"] += 1

        return detections, vehicle_count
