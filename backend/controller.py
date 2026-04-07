import time

class TrafficController:
    def __init__(self):
        self.lanes = ["North", "South", "East", "West"]
        self.queue = ["North", "South", "East", "West"] # Default queue
        self.current_green = "North"
        self.green_duration = 30  # Default duration
        self.start_time = time.time()
        self.is_emergency = False
        self.last_densities = {"North": 0, "South": 0, "East": 0, "West": 0}

    def update(self, lane_densities):
        """
        Update signal based on absolute traffic density queue.
        """
        if not lane_densities:
            return

        self.last_densities = lane_densities
        elapsed = time.time() - self.start_time
        
        # Sort lanes by highest density to define the priority queue
        # For ties, we keep the existing order to prevent unstable sorting
        self.queue = sorted(self.lanes, key=lambda l: lane_densities.get(l, 0), reverse=True)
        max_density_lane = self.queue[0]
        
        # Minimum green time constraint to prevent flickering
        if elapsed < 5:
            return

        current_density = lane_densities.get(self.current_green, 0)
        max_density = lane_densities.get(max_density_lane, 0)

        # Switch to the highest priority lane if:
        # 1. We've exceeded our time limit and there are cars waiting elsewhere
        # 2. Or the current lane is empty and another lane has cars
        # 3. Or another lane suddenly has a MASSIVELY higher priority (+10 cars)
        if (elapsed > self.green_duration and max_density > 0 and self.current_green != max_density_lane) or \
           (current_density == 0 and max_density > 0) or \
           (max_density > current_density + 10):
            if self.current_green != max_density_lane:
                self.switch_signal(max_density_lane)

    def switch_signal(self, new_lane):
        self.current_green = new_lane
        self.start_time = time.time()
        
        cars = self.last_densities.get(new_lane, 0)
        
        # Exact requirements formula: Signal Time = 5 + (vehicle_count * 2)
        # Edge case: no vehicles -> minimum 10 seconds
        if cars == 0:
            self.green_duration = 10
        else:
            self.green_duration = 5 + (cars * 2)

    def get_state(self):
        base_time = max(0, self.green_duration - (time.time() - self.start_time))
        timers = {}
        
        # Ensure the current green lane is at the top of the wait calc queue
        calc_queue = [self.current_green] + [l for l in self.queue if l != self.current_green]
        
        queue_dicts = []
        for i, lane in enumerate(calc_queue):
            if i == 0:
                lane_time = self.green_duration
                timers[lane] = base_time # backwards compat
            else:
                lane_time = 30 # default assumed queue assignment for next cars
                # Wait time is the current base time + the sum of durations for all lanes ahead in queue
                assumed_future_duration = 30 
                timers[lane] = base_time + ((i - 1) * assumed_future_duration)
            
            queue_dicts.append({"lane": lane, "time": lane_time})

        next_lane_in_queue = queue_dicts[1]["lane"] if len(queue_dicts) > 1 else None

        return {
            "current_green": self.current_green,
            "next_lane": next_lane_in_queue,
            "time_remaining": base_time,
            "queue": queue_dicts,
            "timers": timers,
            "is_emergency": self.is_emergency
        }

    def set_emergency(self, is_active):
        self.is_emergency = is_active
        # Logic to clear all signals or prioritize one
