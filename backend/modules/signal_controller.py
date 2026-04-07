import time
import threading

class SignalState:
    RED = "RED"
    YELLOW = "YELLOW"
    GREEN = "GREEN"

class SignalController:
    def __init__(self):
        # By default, assume 4-way intersection
        self.lanes = ["North", "South", "East", "West"]
        self.states = {lane: SignalState.RED for lane in self.lanes}
        
        self.current_green_lane = "North"
        self.states[self.current_green_lane] = SignalState.GREEN
        
        self.green_timers = {lane: 10 for lane in self.lanes} # default 10s
        self.yellow_time = 3
        
        self.running = False
        self.emergency_mode = False
        self._lock = threading.Lock()
        
    def set_green_timers(self, timers_dict):
        """
        Updates the green time assigned to each lane based on fuzzy logic output.
        timers_dict: {"North": 45, "South": 20...}
        """
        with self._lock:
            for lane, time_val in timers_dict.items():
                if lane in self.green_timers:
                    # Clip to constraints
                    self.green_timers[lane] = max(10, min(90, time_val))
                    
    def trigger_emergency(self, lane):
        """
        Override the signal for an emergency vehicle in a specific lane.
        """
        with self._lock:
            self.emergency_mode = True
            # Transition current green to yellow, then emergency lane to green immediately
            for l in self.lanes:
                self.states[l] = SignalState.RED
            self.states[lane] = SignalState.GREEN
            self.current_green_lane = lane
            
    def resolve_emergency(self):
        with self._lock:
            self.emergency_mode = False
            
    def get_status(self):
        with self._lock:
            return {
                "states": self.states.copy(),
                "active_lane": self.current_green_lane,
                "timers": self.green_timers.copy(),
                "emergency_mode": self.emergency_mode
            }
