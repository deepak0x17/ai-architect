from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
    WebSocketException,
    HTTPException,
    Path,
)
import json, uuid
from typing import Annotated

from controllers.websocket_controller import ws_manager
from utils.log import logger, dev_logger

router = APIRouter()


@router.websocket("/{client_id}")
async def websocket_endpoint(
    websocket: Annotated[WebSocket, "Active Websocket"],
    client_id: Annotated[str, Path(title="Client ID of active websocket connection")],
) -> None:
    """_summary_

    Args:
        websocket (Annotated[WebSocket, Active Websocket]): Default passedfrom fastapi
        client_id (Annotated[str, Path, optional): Client ID of active websocket connection
    """

    await ws_manager.connect(websocket, client_id)

    try:
        while True:
            request_data = await websocket.receive_text()
            # print(request_data)
            if isinstance(request_data, str):
                request_data = json.loads(request_data)

            message_event = request_data.get("event")
            message_data = request_data.get("data", {})
            # print(f"recieved message: {message_data}")

            if message_event == "request.text":
                # print(f"📝 Text request from client {client_id}: {message_data}")
                user_message = message_data.get("message", "")
                print(user_message)
                await ws_manager.handle_text_message(
                    client_id=client_id, message=user_message, is_audio_out=False
                )

            elif message_event == "request.voice":
                print(f"🎤 Voice request from client {client_id}")
                print("Recieved_data")
                dev_logger.info(str(request_data))
                audio_data = message_data.get("audio_data", "")
                if not audio_data:
                    logger.error("No audio data provided")
                    # raise WebSocketException("No audio data provided")
                await ws_manager.handle_voice_message(
                    client_id=client_id, audio_data=audio_data
                )
            elif message_event == "request.ping":
                print(f"Received ping from client {client_id}")
                await websocket.send_json({"event": "pong"})
            elif message_event == "request.mode_change":
                # Handle mode switching
                mode = message_data.get("mode", "text")
                await ws_manager.handle_mode_change(client_id, mode)

            else:
                print(
                    f"❗ Unknown request type from client {client_id}: {message_event}"
                )
                try:
                    await websocket.send_json(
                        {
                            "event": "error",
                            "error": f"Unknown reuest type recieved: {message_event}",
                        }
                    )
                except Exception as e:
                    logger.error(f"WebSocket error for client {client_id}: {str(e)}")
                    dev_logger.error(
                        f"WebSocket error for client {client_id}: {str(e)}"
                    )

    except WebSocketDisconnect:
        logger.info(f"Client {client_id} disconnected")
    except Exception as e:
        logger.error(f"WebSocket error for client {client_id}: {str(e)}")
    finally:
        ws_manager.disconnect(client_id)


@router.get("/generate-client-id")
async def generate_client_id() -> Annotated[dict[str, str], "Generated Client ID"]:
    return {"client_id": str(uuid.uuid4())}


@router.get("/conversation-history/{client_id}")
async def get_conversation_history(
    client_id: Annotated[str, Path(title="Client ID")],
) -> Annotated[dict[str, str], "Conversation History"]:
    """Fetch conversation history for a given client ID."""
    history = ws_manager.get_conversation_history(client_id)
    if not history:
        raise HTTPException(status_code=404, detail="Conversation history not found")
    return {"client_id": client_id, "history": json.dumps(history)}
