from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import chat_routes, architecture_routes, websocket_routes
from fastapi.staticfiles import StaticFiles
import os

root_dir = r"C:\Users\harsh\vs\ari"
storage_dir = os.path.join(root_dir, "storage")
os.makedirs(storage_dir, exist_ok=True)

images_dir = os.path.join(storage_dir, "images")
os.makedirs(images_dir, exist_ok=True)

app = FastAPI()

# CORS middleware with WebSocket support
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,  # Important for WebSocket connections
)

# Mount the static files at `/images`
app.mount("/images", StaticFiles(directory=images_dir), name="images")


# Route registration
@app.get("/")
async def root():
    return {"message": "Welcome to the SD Architect API with WebSocket support"}


# Include all routes
app.include_router(chat_routes.router, prefix="/chat", tags=["Chat"])
app.include_router(
    architecture_routes.router, prefix="/architecture", tags=["Architecture"]
)
app.include_router(websocket_routes.router, prefix="/ws", tags=["WebSocket"])


# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "websocket_support": True}
