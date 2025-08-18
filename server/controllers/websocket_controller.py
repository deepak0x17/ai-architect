import asyncio
import json
import base64
import io
import tempfile
import os
from typing import Annotated
from fastapi import WebSocket, WebSocketException
from dotenv import load_dotenv
from agents.chat_agent import get_chat_response_stream
from agents.voice_agents import generate_n_stream_transcript, generate_n_stream_tts
from datetime import datetime
import uuid
from utils.log import logger, dev_logger

load_dotenv()


class WebSocketManager:
    def __init__(self) -> None:
        self.message_id: dict[str, str] = {}
        self.active_connections: dict[str, WebSocket] = {}
        self.conversation_states: dict[str, dict] = {}
        self.text_chunks: dict[str, list] = {}

    async def connect(
        self,
        websocket: Annotated[WebSocket, "Connected Websocket"],
        client_id: Annotated[str, "Client id of websocket"],
    ) -> Annotated[None, "Function to initialise and connect to websocket"]:
        """Function to initialise and connect to websocket"""
        try:
            await websocket.accept()
            self.active_connections[client_id] = websocket
            self.conversation_states[client_id] = {
                "chat_history": [],
                "mode": "voice",
                "prev_chat_id": None,
                "is_requirements_gathered": False,
                "audio_session_id": "",
            }
            logger.debug(f"client {client_id} connected")
        except WebSocketException as we:
            logger.error(f"client {client_id} NOT connected. err: {we}")

    def disconnect(
        self, client_id: Annotated[str, "Client Id"]
    ) -> Annotated[None, "Function to disconnect and delete session states"]:
        """Function to disconnect and delete session states"""
        if client_id in self.active_connections:
            del self.active_connections[client_id]

        if client_id in self.conversation_states:
            del self.conversation_states[client_id]

        logger.info(f"Connection deisconnected for client {client_id}")

    def get_conversation_state(self, client_id: str) -> dict:
        """Get conversation state for architecture generation"""
        return self.conversation_states.get(client_id, {})

    async def _send_message(
        self,
        client_id: Annotated[str, "Client Id"],
        event: Annotated[str | None, "Event of the payload"],
        data: Annotated[dict, "message to be sent to client"] = {},
        request_id: Annotated[str | None, "unique id of each request"] = "",
    ) -> Annotated[None, "Function to send message to client"]:
        """Function to send message to client"""
        if client_id in self.active_connections:
            request_id = str(uuid.uuid4()) if not request_id else request_id
            message = {
                "client_id": client_id,
                "request_id": request_id,
                "event": event,
                "data": data,
                "timestamp": datetime.now().isoformat(),
            }
            try:
                await self.active_connections[client_id].send_json(message)
                logger.debug(f"Message sent to client - {client_id}")
                # dev_logger.debug(f"Message sent to client - {client_id}")
            except Exception as e:
                logger.error(f"Error sending message to {client_id}: {e}")
                dev_logger.error(f"Error sending message to {client_id}: {e}")

    async def _send_audio(
        self,
        client_id: Annotated[str, "Client Id"],
        request_id: Annotated[str, "requst id for audio response"],
        message: Annotated[dict, "message to be sent to client"],
    ) -> Annotated[None, "Function to send audio to client"]:
        audio_session_id = str(uuid.uuid4()) if not request_id else request_id
        try:

            self.conversation_states[client_id]["audio_session_id"] = audio_session_id

            if "is_complete" in message and message["is_complete"]:
                await self._send_message(
                    client_id=client_id,
                    request_id=audio_session_id,
                    data={
                        "is_requirements_gathered": message.get(
                            "is_requirements_gathered"
                        ),
                    },
                    event="request.audio.complete",
                )

            await self._send_message(
                client_id=client_id,
                request_id=audio_session_id,
                event="request.audio.started",
            )

            async for chunk in generate_n_stream_tts(message.get("text", "")):
                if chunk.get("type") == "audio_stream":
                    audio_content = chunk.get("content")
                    if audio_content:
                        base64_content = base64.b64encode(audio_content).decode("utf-8")
                    else:
                        base64_content = None
                    await self._send_message(
                        client_id=client_id,
                        request_id=audio_session_id,
                        event="response.audio.chunk",
                        data={
                            "chunk_id": chunk.get("chunk_id"),
                            "content": base64_content,
                        },
                    )

                if chunk.get("type") == "audio_complete":
                    await self._send_message(
                        client_id=client_id,
                        request_id=audio_session_id,
                        event="response.audio.chunk.complete",
                    )

        except Exception as e:
            logger.error(f"Audio streaming error for {client_id}: {e}")
            await self._send_message(
                client_id,
                request_id=audio_session_id,
                event="response.error",
                data={"error": f"Can't stream audio"},
            )

    def _process_text_chunks(self, text_chunks_str: str, client_id: str) -> None | str:
        message_id = self.message_id[client_id]
        if not text_chunks_str.endswith("."):
            self.text_chunks[message_id].append(text_chunks_str)
        else:
            full_text = "".join(self.text_chunks[message_id] + [text_chunks_str])
            self.text_chunks[message_id] = []
            return full_text

        return None

    async def handle_text_message(
        self,
        client_id: Annotated[str, "Client Id"],
        message: Annotated[str, "message sent by client"],
        is_audio_out: Annotated[bool, "Should audio be played"] = False,
    ) -> Annotated[
        None, "Function to handle text message sent by client and send response back"
    ]:
        # dev_logger.warning("Request id recieveed", request_id)
        session_id = str(uuid.uuid4())
        logger.warning("handle text mess id", session_id)

        # print(f"Handling text message for client {client_id}: {message}")
        try:

            state = self.conversation_states[client_id]
            self.message_id[client_id] = session_id
            self.text_chunks[session_id] = []
            await self._send_message(
                client_id,
                request_id=session_id,
                event="request.text.started",
                data={},
            )

            async for chunk in get_chat_response_stream(
                user_message=message, prev_res_id=state.get("prev_chat_id", "")
            ):

                if chunk.get("type") == "stream_content":
                    # print(f"📄 Text streaming for session {session_id[:8]}")
                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.text.stream",
                        data={
                            "content": chunk.get("content", ""),
                            "is_complete": False,
                            "chunk_id": chunk.get("chunk_id"),
                        },
                    )
                    if is_audio_out:
                        print("Audio true")
                        dev_logger.debug("Is audio true")
                        text_for_audio = self._process_text_chunks(
                            chunk.get("content", ""), client_id
                        )
                        if text_for_audio:
                            dev_logger.debug("found audio array")
                            print(f"🎶 Sending audio for text:")
                            await self._send_audio(
                                client_id,
                                request_id=session_id,
                                message={"text": text_for_audio, "is_complete": False},
                            )

                elif chunk.get("type") == "complete_content":

                    state["prev_chat_id"] = chunk.get("chat_id")
                    state["chat_history"].append({"sender": "user", "message": message})
                    state["chat_history"].append(
                        {"sender": "bot", "message": chunk.get("full_response")}
                    )
                    state["chat_history"] = state["chat_history"][-2:]
                    if chunk.get("is_requirements_gathered"):
                        state["is_requirements_gathered"] = True
                    print("Sending final response")

                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.text.complete",
                        data={
                            "content": chunk.get("full_response"),
                            "chat_id": chunk.get("chat_id"),
                            "is_requirements_gathered": state[
                                "is_requirements_gathered"
                            ],
                        },
                    )
                    if is_audio_out:
                        await self._send_audio(
                            client_id=client_id,
                            request_id=session_id,
                            message={
                                "is_requirements_gathered": state[
                                    "is_requirements_gathered"
                                ],
                                "is_complete": True,
                            },
                        )
                elif chunk.get("type") == "error":
                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.error",
                        data={
                            "error": f"Error handling text message for client {client_id}"
                        },
                    )
        except Exception as e:
            print(e)
            logger.error(f"Error handling text message for client {client_id}: {e}")

    async def handle_voice_message(
        self,
        client_id: Annotated[str, "Client Id"],
        audio_data: Annotated[bytes, "Encoded audio data from client"],
    ) -> Annotated[
        None, "Function to handle audio message sent by client and send response back"
    ]:
        # print("recieved audio data", audio_data[:7])
        session_id = str(uuid.uuid4())
        logger.warning("handle voice id", session_id)
        try:
            if not audio_data:
                await self._send_message(
                    client_id=client_id,
                    event="request.error",
                    data={"error": "No Audio data found"},
                    request_id=session_id,
                )
                return
            state = self.conversation_states[client_id]

            state["audio_session_id"] = session_id
            transcript = ""
            audio_data = base64.b64decode(audio_data)

            await self._send_message(
                client_id=client_id,
                request_id=session_id,
                event="request.transcribe.started",
                data={"is_first": True},
            )

            async for chunk in generate_n_stream_transcript(audio_data):
                if chunk.get("type") == "transcript_stream":
                    # dev_logger.debug("Inside trans stream")
                    await self._send_message(
                        client_id=client_id,
                        request_id=session_id,
                        event="response.transcript.stream",
                        data={
                            "content": chunk.get("content", ""),
                            "is_complete": False,
                            "chunk_id": chunk.get("chunk_id"),
                        },
                    )
                if chunk.get("type") == "transcript_complete":
                    transcript = chunk.get("content", "")
                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.transcript.complete",
                        data={
                            "content": chunk.get("content"),
                            "is_complete": True,
                        },
                    )
                    # dev_logger.debug(chunk.get("content"))

                if chunk.get("type") == "error":
                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.error",
                        data={
                            "error": f"Error handling voice message for client {client_id}"
                        },
                    )
                    return
            state["chat_history"].append({"sender": "user", "message": transcript})
            state["chat_history"] = state["chat_history"][-2:]

            await self.handle_text_message(
                client_id=client_id, message=transcript, is_audio_out=True
            )
        except Exception as e:
            logger.error(f"Error handling voice message for client {client_id}: {e}")
            await self._send_message(
                client_id,
                request_id=session_id,
                event="response.error",
                data={"error": f"Error handling voice message for client {client_id}"},
            )

    async def handle_mode_change(self, client_id: str, mode: str):
        """Handle mode changes with cleanup"""
        if client_id in self.conversation_states:
            # Cancel any ongoing audio tasks when switching modes
            if self.conversation_states[client_id].get("audio_session_id"):
                self.conversation_states[client_id]["audio_session_id"] = ""

            self.conversation_states[client_id]["mode"] = mode
            await self._send_message(
                client_id=client_id, event="response.mode.changed", data={"mode": mode}
            )

    def get_conversation_history(self, client_id):
        return self.conversation_states.get(client_id)


ws_manager = WebSocketManager()
