import cv2
import numpy as np
import time

class TrafficSimulator:
    def __init__(self, width=640, height=480):
        self.width = width
        self.height = height
        self.frame = np.zeros((height, width, 3), dtype=np.uint8)

    def generate_frame(self, traffic_level="low"):
        """
        Generates a synthetic frame with simple blobs representing cars.
        traffic_level: "low", "medium", "high"
        """
        self.frame = np.zeros((self.height, self.width, 3), dtype=np.uint8)
        
        # Draw lanes (simplified)
        cv2.line(self.frame, (self.width//2, 0), (self.width//2, self.height), (255, 255, 255), 2)
        cv2.line(self.frame, (0, self.height//2), (self.width, self.height//2), (255, 255, 255), 2)
        
        num_cars = 0
        if traffic_level == "low":
            num_cars = np.random.randint(0, 3)
        elif traffic_level == "medium":
            num_cars = np.random.randint(3, 8)
        elif traffic_level == "high":
            num_cars = np.random.randint(8, 15)
            
        for _ in range(num_cars):
            x = np.random.randint(0, self.width)
            y = np.random.randint(0, self.height)
            # Draw a 'car' (red rectangle)
            cv2.rectangle(self.frame, (x, y), (x+30, y+20), (0, 0, 255), -1)
            
        return self.frame, num_cars

if __name__ == "__main__":
    sim = TrafficSimulator()
    while True:
        frame, count = sim.generate_frame("medium")
        cv2.imshow("Simulation", frame)
        if cv2.waitKey(100) & 0xFF == ord('q'):
            break
    cv2.destroyAllWindows()
