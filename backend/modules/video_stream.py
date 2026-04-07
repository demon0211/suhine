import cv2

class VideoStreamManager:
    """
    Manages video feeds from cameras or uploaded videos for 4 directions.
    """
    def __init__(self):
        # We store up to 4 active sources: North, South, East, West
        self.sources = {
            "North": None,
            "South": None,
            "East": None,
            "West": None
        }
        self.captures = {}

    def add_source(self, lane, source="0"):
        """
        source can be a camera index (int) or video file path (str).
        """
        # Close old if running
        if lane in self.captures and self.captures[lane] is not None:
            self.captures[lane].release()
            
        try:
            # Try parsing integer for webcams
            src = int(source)
        except ValueError:
            src = source

        cap = cv2.VideoCapture(src)
        if not cap.isOpened():
            raise ValueError(f"Could not open video source {source} for lane {lane}.")
            
        self.sources[lane] = source
        self.captures[lane] = cap
        
    def get_frame(self, lane):
        if lane not in self.captures or self.captures[lane] is None:
            return None
            
        ret, frame = self.captures[lane].read()
        if not ret:
            # Re-loop video if it ends (useful for testing)
            self.captures[lane].set(cv2.CAP_PROP_POS_FRAMES, 0)
            ret, frame = self.captures[lane].read()
            if not ret:
                return None
                
        return frame

    def release_all(self):
        for cap in self.captures.values():
            if cap: cap.release()
