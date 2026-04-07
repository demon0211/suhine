import joblib
import numpy as np
import os
from sklearn.ensemble import RandomForestClassifier

class TrafficClassifierRF:
    def __init__(self, model_path="models/rf_model.pkl"):
        self.model_path = model_path
        self.model = None
        
        # Load pre-trained if exists, else create blank
        if os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
        else:
            self.model = RandomForestClassifier(n_estimators=100, random_state=42)

    def train_dummy_model(self):
        """
        Creates a dummy dataset to train the model.
        Features: [total_count, car_ratio, bike_ratio, heavy_ratio, time_of_day(0-23)]
        Outputs: 0: Normal, 1: Congested, 2: Peak
        """
        print("Training dummy RF Model...")
        # X: 500 random samples
        X_train = np.random.rand(500, 5) 
        # Scale to realistic values
        X_train[:, 0] = X_train[:, 0] * 100  # Total count 0-100
        X_train[:, 4] = X_train[:, 4] * 24   # Hour of day 0-24
        
        # Y labels based on simple thresholds
        y_train = []
        for row in X_train:
            count = row[0]
            if count > 70: y_train.append(2)  # Peak
            elif count > 30: y_train.append(1) # Congested
            else: y_train.append(0)           # Normal
            
        self.model.fit(X_train, y_train)
        
        # Save
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        joblib.dump(self.model, self.model_path)
        print(f"Model saved to {self.model_path}")

    def predict(self, features):
        """
        features: list of [total_count, car_ratio, bike_ratio, heavy_ratio, hour_of_day]
        """
        if self.model is None:
            self.train_dummy_model()
            
        mapping = {0: "Normal", 1: "Congested", 2: "Peak"}
        pred = self.model.predict([features])[0]
        return mapping[pred]

if __name__ == "__main__":
    rf = TrafficClassifierRF()
    rf.train_dummy_model()
