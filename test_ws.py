import asyncio
import websockets

async def test_ws():
    uri = "ws://127.0.0.1:8000/ws"
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected to WebSocket backend!")
            await websocket.send('{"test": "hello"}')
            print("Sent message, waiting for response...")
            # Not expecting a valid response format, but just seeing if it stays open
            try:
                msg = await asyncio.wait_for(websocket.recv(), timeout=2.0)
                print(f"Received: {msg}")
            except asyncio.TimeoutError:
                print("No response within 2 seconds. Connection is still open though.")
    except Exception as e:
        print(f"Failed to connect: {e}")

asyncio.run(test_ws())
