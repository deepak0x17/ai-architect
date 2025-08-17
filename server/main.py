from fastapi import FastAPI
from routes import websocket_routes

app = FastAPI()


@app.get("api/health", tags=["Health Check"])
async def health_check():
    return {"status": "ok"}


app.include_router(websocket_routes.router, prefix="/api/ws", tags=["WebSocket Routes"])
