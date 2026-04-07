import React, { useEffect, useRef, useState } from 'react';

const TrafficDashboard = () => {
    // Refs for individual cameras/uploaded images
    const imageRefs = {
        North: useRef(null),
        South: useRef(null),
        East: useRef(null),
        West: useRef(null)
    };
    
    // Canvas refs for drawing detections
    const canvasRefs = {
        North: useRef(null),
        South: useRef(null),
        East: useRef(null),
        West: useRef(null)
    };

    // State
    const [counts, setCounts] = useState({ North: {total:0}, South: {total:0}, East: {total:0}, West: {total:0} });
    const [laneDensities, setLaneDensities] = useState({ North: 0, South: 0, East: 0, West: 0 });
    // Initialize dynamic reference arrays algorithmically rather than manually embedding static integers
    const getInitialState = () => {
        const initialQueue = [
            { lane: "East", time: 30 },
            { lane: "West", time: 30 },
            { lane: "North", time: 60 },
            { lane: "South", time: 120 }
        ];
        
        const baseTimes = {};
        const queueOrder = [];
        const timers = {};
        let cumulative = 0;
        
        initialQueue.forEach(item => {
            baseTimes[item.lane] = item.time;
            queueOrder.push(item.lane);
            cumulative += item.time;
            timers[item.lane] = cumulative;
        });
        
        return { baseTimes, queueOrder, timers };
    };

    const initialState = useRef(getInitialState());

    const baseTimesRef = useRef(initialState.current.baseTimes);
    
    // Maintain the fixed priority queue order as an array of names
    const queueOrderRef = useRef(initialState.current.queueOrder);
    
    // Store the continually updated priority rankings coming continuously from the Backend YOLO payload
    const nextQueueOrderRef = useRef(initialState.current.queueOrder);
    
    // Hold the simultaneous timers as an object per user constraints
    const timersStateRef = useRef(initialState.current.timers);
    
    const [signalTimers, setSignalTimers] = useState(timersStateRef.current);
    
    const [isConnected, setIsConnected] = useState(false);
    
    // Image sources for UI preview
    const [mediaSrcs, setMediaSrcs] = useState({ North: null, South: null, East: null, West: null });
    const [mediaTypes, setMediaTypes] = useState({ North: 'image', South: 'image', East: 'image', West: 'image' });
    const [isLiveActive, setIsLiveActive] = useState(false);
    
    // Play/Pause State for the logic loop
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const isTimerRunningRef = useRef(false);
    
    // Sync ref when state changes
    useEffect(() => {
        isTimerRunningRef.current = isTimerRunning;
    }, [isTimerRunning]);
    
    const wsRef = useRef(null);

    useEffect(() => {
        let reconnectInterval = null;

        const connectWebSocket = () => {
            if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
                return; // Already connecting or connected
            }
            wsRef.current = new WebSocket("ws://localhost:8000/ws");

            wsRef.current.onopen = () => {
                console.log("WebSocket Connected");
                setIsConnected(true);
                if (reconnectInterval) {
                   clearInterval(reconnectInterval);
                   reconnectInterval = null;
                }
            };

            wsRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.counts) setCounts(data.counts);
                if (data.lane_densities) setLaneDensities(data.lane_densities);
                if (data.signal_state && data.signal_state.queue) {
                    // Update base assigned times continuously from backend to adjust cycle resets,
                    // but maintain a FIXED active queue structure to prevent unexpected mid-cycle jumps.
                    const newBaseTimes = { ...baseTimesRef.current };
                    const newPendingOrder = [];
                    data.signal_state.queue.forEach(q => {
                        newBaseTimes[q.lane] = q.time;
                        newPendingOrder.push(q.lane);
                    });
                    baseTimesRef.current = newBaseTimes;
                    
                    // Always cache newest live priority sorting to be grabbed automatically on the NEXT full cycle boundary
                    if (newPendingOrder.length > 0) {
                        nextQueueOrderRef.current = newPendingOrder;
                    }
                    
                    // IF the UI is frozen initially waiting for a detection payload, instantly unpack priorities and UNPAUSE!
                    if (!isTimerRunningRef.current) {
                        queueOrderRef.current = [...nextQueueOrderRef.current];
                        
                        let cumulativeSum = 0;
                        const resetTimers = {};
                        queueOrderRef.current.forEach(laneName => {
                            cumulativeSum += baseTimesRef.current[laneName];
                            resetTimers[laneName] = cumulativeSum;
                        });
                        
                        timersStateRef.current = resetTimers;
                        setSignalTimers(resetTimers);
                        setIsTimerRunning(true); // START the global counting exactly when initial priority arrays are resolved
                    }
                }
                
                if (data.detections) {
                    Object.keys(data.detections).forEach(lane => {
                        drawDetections(lane, data.detections[lane]);
                    });
                }
            };

            wsRef.current.onerror = (error) => {
                console.error("WebSocket Error Event:", error);
            };

            wsRef.current.onclose = (event) => {
                console.log(`WebSocket Disconnected. Code: ${event.code}, Reason: ${event.reason}, WasClean: ${event.wasClean}`);
                setIsConnected(false);
                
                // Try reconnecting every 3 seconds if disconnected
                if (!reconnectInterval) {
                    reconnectInterval = setInterval(connectWebSocket, 3000);
                }
            };
        };

        connectWebSocket();

        // ONLY ONE setInterval globally for traffic signal logic
        const countdownInterval = setInterval(() => {
            if (!isTimerRunningRef.current) return;
            
            let allZero = true;
            const newTimers = { ...timersStateRef.current };
            
            // Decrease simultaneously every second
            for (let lane in newTimers) {
                if (newTimers[lane] > 0) {
                    newTimers[lane] -= 1;
                    if (newTimers[lane] > 0) {
                        allZero = false;
                    }
                }
            }
            
            // Cycle resets when all timers reach 0
            if (allZero) {
                let cumulativeSum = 0;
                
                // Once 4 direction finishes (cycle completes), we intelligently refresh the queue priority 
                // fetching the absolute latest calculated live sorting arrangement cached from WebSocket!
                queueOrderRef.current = [...nextQueueOrderRef.current];
                
                queueOrderRef.current.forEach(laneName => {
                    cumulativeSum += baseTimesRef.current[laneName];
                    newTimers[laneName] = cumulativeSum;
                });
            }

            timersStateRef.current = newTimers;
            setSignalTimers(newTimers);
        }, 1000);

        return () => {
            if (reconnectInterval) clearInterval(reconnectInterval);
            clearInterval(countdownInterval);
            if (wsRef.current) wsRef.current.close();
        };
    }, []);

    const drawDetections = (lane, detections) => {
        const canvas = canvasRefs[lane]?.current;
        const imgElement = imageRefs[lane]?.current;
        if (!canvas || !imgElement || !detections) return;

        const ctx = canvas.getContext('2d');
        const width = imgElement.naturalWidth || imgElement.videoWidth || canvas.width;
        const height = imgElement.naturalHeight || imgElement.videoHeight || canvas.height;
        
        if (width === 0 || height === 0) return;

        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear previous

        detections.forEach(det => {
            const [x1, y1, x2, y2] = det.bbox;

            // Draw Box
            ctx.strokeStyle = '#00f2fe';
            ctx.lineWidth = 3;
            ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

            // Draw Label
            ctx.fillStyle = '#00f2fe';
            ctx.font = 'bold 16px Inter';
            ctx.fillText(`${det.label}`, x1, y1 - 5);
        });
    };

    // Send images to backend once OR continuously
    const sendTrafficPayload = () => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            console.error("Cannot process traffic: WebSocket is not open.");
            return false;
        }
            
        const payload = {};
        let hasImagesToProcess = false;

        Object.keys(imageRefs).forEach(lane => {
            try {
                const mediaElement = imageRefs[lane]?.current;
                
                if (mediaElement && mediaSrcs[lane]) {
                    const natWidth = mediaElement.naturalWidth || mediaElement.videoWidth;
                    const natHeight = mediaElement.naturalHeight || mediaElement.videoHeight;
                    
                    if (natWidth > 0 && natHeight > 0) {
                        const canvas = document.createElement('canvas');
                        
                        // Downscale image to max 400px to avoid FastAPI dropping connection
                        let scale = 1;
                        if (natWidth > 400) {
                            scale = 400 / natWidth;
                        }
                        
                        canvas.width = Math.max(1, natWidth * scale);
                        canvas.height = Math.max(1, natHeight * scale);
                        
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.drawImage(mediaElement, 0, 0, canvas.width, canvas.height);
                            const base64Data = canvas.toDataURL('image/jpeg', 0.5); 
                            payload[lane] = base64Data;
                            hasImagesToProcess = true;
                        }
                    }
                }
            } catch (err) {
                console.error(`Error processing media for lane ${lane}:`, err);
            }
        });

        if (hasImagesToProcess) {
            try {
                wsRef.current.send(JSON.stringify(payload));
                return true;
            } catch (err) {
                console.error("Failed to send WebSocket image data:", err);
            }
        }
        return false;
    };

    const processTraffic = () => {
        // Un-freeze is naturally handled asynchronously by WS onmessage payload response
        const sent = sendTrafficPayload();
        if (!sent && (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)) {
            alert("Connection disconnected, or reconnecting... please try again.");
        }
    };
    
    // Live detection interval effect
    useEffect(() => {
        let liveTimer = null;
        if (isLiveActive) {
            sendTrafficPayload(); // Instantly process first frame so cycle accurately detects priorities rapidly without 800ms offset
            liveTimer = setInterval(() => {
                sendTrafficPayload();
            }, 800); // Send frames every 800ms to backend
        }
        return () => {
            if (liveTimer) clearInterval(liveTimer);
        };
    }, [isLiveActive, mediaSrcs, mediaTypes]);

    const handleMediaUpload = (lane, e) => {
        // ... (unchanged part above) ...
        const file = e.target.files[0];
        if (file) {
            const url = URL.createObjectURL(file);
            const isVideo = file.type.startsWith('video/');
            
            // Clean up old webcam stream if there was one
            if (mediaTypes[lane] === 'webcam' && imageRefs[lane]?.current?.srcObject) {
                imageRefs[lane].current.srcObject.getTracks().forEach(track => track.stop());
                imageRefs[lane].current.srcObject = null;
            }
            
            setMediaTypes(prev => ({ ...prev, [lane]: isVideo ? 'video' : 'image' }));
            setMediaSrcs(prev => ({ ...prev, [lane]: url }));
        }
    };

    const startWebcam = async (lane) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            
            setMediaTypes(prev => ({ ...prev, [lane]: 'webcam' }));
            setMediaSrcs(prev => ({ ...prev, [lane]: 'webcam_active' })); 
            
            // Assign srcObject once the <video> element exists
            setTimeout(() => {
                const videoEl = imageRefs[lane]?.current;
                if (videoEl) {
                    videoEl.srcObject = stream;
                    videoEl.play();
                }
            }, 100);
            
        } catch (err) {
            console.error("Webcam error:", err);
            alert("Webcam access denied or unavailable.");
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e293b', padding: '1rem', borderRadius: '8px' }}>
                <h2 style={{ margin: 0 }}>4-Direction Traffic Uploads</h2>
                
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                        onClick={() => setIsLiveActive(!isLiveActive)}
                        style={{ padding: '0.75rem 1.5rem', background: isLiveActive ? '#ef4444' : '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }}
                    >
                        {isLiveActive ? "Stop Live Detection" : "Start Live Detection"}
                    </button>
                    {!isLiveActive && (
                        <button 
                            onClick={() => setIsTimerRunning(!isTimerRunning)}
                            style={{ padding: '0.75rem 1.5rem', background: isTimerRunning ? '#f59e0b' : '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }}
                        >
                            {isTimerRunning ? "Pause Timer" : "Start Timer"}
                        </button>
                    )}
                    <button 
                        onClick={processTraffic}
                        style={{ padding: '0.75rem 1.5rem', background: '#22c55e', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }}
                    >
                        Run Detect Once
                    </button>
                </div>
            </div>

            <div className="grid-container" style={{ gridTemplateColumns: '3fr 1fr' }}>
                <div className="video-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    
                    {/* Render Image Inputs for North, South, East, West */}
                    {['North', 'South', 'East', 'West'].map((lane) => {
                        // The lane with the lowest non-zero timer is GREEN
                        const activeLanesObj = Object.entries(signalTimers).filter(([_, time]) => time > 0);
                        activeLanesObj.sort((a, b) => a[1] - b[1]);
                        const activeLaneName = activeLanesObj.length > 0 ? activeLanesObj[0][0] : null;
                        
                        const isGreen = activeLaneName === lane;
                        
                        return (
                        <div key={lane} style={{ background: '#0f172a', padding: '1rem', borderRadius: '8px', border: isGreen ? '2px solid #22c55e' : '2px solid #334155' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <h3 style={{ margin: 0, color: isGreen ? '#22c55e' : '#ef4444' }}>{lane}</h3>
                                    
                                    {/* Component Logic */}
                                     {(() => {
                                         // The lane with lowest non-zero timer is GREEN
                                         const activeLanesObj = Object.entries(signalTimers).filter(([_, time]) => time > 0);
                                         activeLanesObj.sort((a, b) => a[1] - b[1]);
                                         const activeLaneName = activeLanesObj.length > 0 ? activeLanesObj[0][0] : null;
                                         
                                         const isGreenLane = activeLaneName === lane;
                                         let displayTime = signalTimers[lane];
                                         
                                         // Yellow signal condition: currently green, but <= 3 seconds left
                                         // Wait, if display time is absolute sum, yellow is when its OWN absolute time is <= 3? Yes!
                                         // Because the active lane's absolute time is the ONLY duration it has left.
                                         const isYellow = isGreenLane && displayTime > 0 && displayTime <= 3;
                                         const displayGreen = isGreenLane && !isYellow;
                                         
                                         return (
                                             <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                 {/* Traffic Lights */}
                                                 <div style={{ display: 'flex', gap: '4px', backgroundColor: '#1e293b', padding: '4px 8px', borderRadius: '12px' }}>
                                                     <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: (!displayGreen && !isYellow) ? '#ef4444' : '#334155', boxShadow: (!displayGreen && !isYellow) ? '0 0 8px #ef4444' : 'none' }}></div>
                                                     <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: isYellow ? '#eab308' : '#334155', boxShadow: isYellow ? '0 0 8px #eab308' : 'none' }}></div>
                                                     <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: displayGreen ? '#22c55e' : '#334155', boxShadow: displayGreen ? '0 0 8px #22c55e' : 'none' }}></div>
                                                 </div>
                                                 
                                                 {/* Timer */}
                                                 <div style={{ color: displayGreen ? '#22c55e' : (isYellow ? '#eab308' : '#ef4444'), fontWeight: 'bold', fontFamily: 'monospace', fontSize: '1.25rem', minWidth: '45px' }}>
                                                     {Math.round(displayTime)}s
                                                 </div>
                                             </div>
                                         );
                                     })()}
                                </div>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <button 
                                        onClick={() => startWebcam(lane)}
                                        style={{ fontSize: '0.75rem', padding: '4px 8px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                                    >
                                        Use Webcam
                                    </button>
                                    <input 
                                        type="file" 
                                        accept="image/*,video/*" 
                                        onChange={(e) => handleMediaUpload(lane, e)}
                                        style={{ color: '#e2e8f0', fontSize: '0.8rem', maxWidth: '180px' }}
                                    />
                                </div>
                            </div>
                            
                            <div className="video-container" style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000', borderRadius: '4px', overflow: 'hidden' }}>
                                {mediaSrcs[lane] ? (
                                    <>
                                        {mediaTypes[lane] === 'video' || mediaTypes[lane] === 'webcam' ? (
                                            <video ref={imageRefs[lane]} src={mediaTypes[lane] === 'video' ? mediaSrcs[lane] : undefined} alt={`${lane} lane`} loop autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                                        ) : (
                                            <img ref={imageRefs[lane]} src={mediaSrcs[lane]} alt={`${lane} lane`} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                                        )}
                                        <canvas ref={canvasRefs[lane]} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 2, pointerEvents: 'none' }} />
                                    </>
                                ) : (
                                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#64748b' }}>
                                        No Media Uploaded
                                    </div>
                                )}
                            </div>
                        </div>
                        );
                    })}
                    
                </div>

                <div className="stats-panel">
                    <h2>Signal Control</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="stat-item">
                            <div className="stat-label">Current Green Lane</div>
                            <div className="stat-value" style={{ color: '#22c55e' }}>
                                {(() => {
                                    const activeLanesObj = Object.entries(signalTimers).filter(([_, time]) => time > 0);
                                    activeLanesObj.sort((a, b) => a[1] - b[1]);
                                    return activeLanesObj.length > 0 ? activeLanesObj[0][0] : 'None';
                                })()}
                            </div>
                        </div>

                        <div className="stat-item">
                            <div className="stat-label">Next in Queue</div>
                            <div className="stat-value" style={{ color: '#eab308' }}>
                                {(() => {
                                    const activeLanesObj = Object.entries(signalTimers).filter(([_, time]) => time > 0);
                                    activeLanesObj.sort((a, b) => a[1] - b[1]);
                                    return activeLanesObj.length > 1 ? activeLanesObj[1][0] : 'None';
                                })()}
                            </div>
                        </div>
                    </div>

                    <div style={{ borderTop: '1px solid #334155', paddingTop: '1rem', marginTop: '1rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Densities Count</h3>
                        
                        {['North', 'East', 'South', 'West'].map(lane => {
                            const activeLanesObj = Object.entries(signalTimers).filter(([_, time]) => time > 0);
                            activeLanesObj.sort((a, b) => a[1] - b[1]);
                            const activeLaneName = activeLanesObj.length > 0 ? activeLanesObj[0][0] : null;
                            const isActive = lane === activeLaneName;

                            return (
                                <div key={lane} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', padding: '0.5rem', background: isActive ? 'rgba(34, 197, 94, 0.1)' : 'transparent', borderRadius: '4px' }}>
                                    <span style={{ fontWeight: isActive ? 'bold' : 'normal', color: isActive ? '#22c55e' : 'white' }}>{lane}</span>
                                    <span style={{ fontWeight: 'bold' }}>{laneDensities[lane]} vehicles</span>
                                </div>
                            );
                        })}
                    </div>

                <div style={{ marginTop: 'auto', borderTop: '1px solid #334155', paddingTop: '1rem' }}>
                    WebSocket: {isConnected ? <span style={{ color: '#22c55e' }}>● Connected</span> : <span style={{ color: '#ef4444' }}>● Disconnected</span>}
                </div>
            </div>
        </div>
        </div>
    );
};

export default TrafficDashboard;
