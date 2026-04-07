class DensityEstimator:
    def __init__(self):
        # Weights for calculation
        self.weights = {
            "car": 1.0,
            "bike": 0.5,
            "bus": 3.0,
            "truck": 3.0,
            "ambulance": 0.0 # Handled separately via override
        }
        
    def calculate_density(self, counts):
        """
        Receives dictionary of counts {"car": 10, "bike": 5...}
        Returns: density_score, category, emergency_override
        """
        score = sum([counts.get(k, 0) * self.weights.get(k, 1.0) for k in self.weights.keys()])
        
        emergency = counts.get("ambulance", 0) > 0
        
        if score < 10:
            category = "Low"
        elif score < 30:
            category = "Medium"
        elif score < 60:
            category = "High"
        else:
            category = "Severe"
            
        return {
            "score": round(score, 2),
            "category": category,
            "emergency_override": emergency
        }
