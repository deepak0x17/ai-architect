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
from agents.voice_agents import generate_n_stream_transcript, generate_tts_wav
from datetime import datetime
import uuid
from utils.log import logger, dev_logger

load_dotenv()


class WebSocketManager:
    def __init__(self) -> None:
        self.message_id: dict[str, str] = {}
        self.active_connections: dict[str, WebSocket] = {}
        self.conversation_states: dict[str, dict] = {}
        # Separate storage for TTS processing
        self.tts_buffers: dict[str, list] = {}  # Buffer incomplete sentences for TTS
        self.tts_queues: dict[str, asyncio.Queue] = (
            {}
        )  # Queue completed sentences for TTS

    async def connect(
        self,
        websocket: Annotated[WebSocket, "Connected Websocket"],
        client_id: Annotated[str, "Client id of websocket"],
    ) -> None:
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

    def disconnect(self, client_id: str) -> None:
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        if client_id in self.conversation_states:
            del self.conversation_states[client_id]
        # Clean up TTS buffers
        if client_id in self.tts_buffers:
            del self.tts_buffers[client_id]
        if client_id in self.tts_queues:
            del self.tts_queues[client_id]
        logger.info(f"Connection disconnected for client {client_id}")

    def get_conversation_state(self, client_id: str) -> dict:
        return self.conversation_states.get(client_id, {})

    async def _send_message(
        self,
        client_id: str,
        event: str | None,
        data: dict = {},
        request_id: str | None = "",
    ) -> None:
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
            except Exception as e:
                logger.error(f"Error sending message to {client_id}: {e}")

    def _process_text_for_tts(self, text_chunk: str, session_id: str) -> str | None:
        """
        Process text chunks and return complete sentences for TTS.
        Non-blocking - just accumulates chunks until we have a complete sentence.
        """
        if session_id not in self.tts_buffers:
            self.tts_buffers[session_id] = []

        # Add chunk to buffer
        self.tts_buffers[session_id].append(text_chunk)

        # Check if we have a complete sentence (ends with . ! ? or has multiple sentences)
        current_text = "".join(self.tts_buffers[session_id])

        # Look for sentence endings
        sentence_endings = [". ", "? ", ".\n", "?\n"]

        for ending in sentence_endings:
            if ending in current_text:
                # Find the last complete sentence
                parts = current_text.split(ending)
                if len(parts) > 1:
                    # We have at least one complete sentence
                    complete_sentences = ending.join(parts[:-1]) + ending.strip()
                    remaining_text = parts[-1]

                    # Update buffer with remaining text
                    self.tts_buffers[session_id] = (
                        [remaining_text] if remaining_text.strip() else []
                    )

                    return complete_sentences.strip()

        # If text is getting long without sentence ending, send it anyway (fallback)
        if len(current_text) > 200:
            complete_text = current_text
            self.tts_buffers[session_id] = []
            return complete_text.strip()

        return None  # No complete sentence yet

    async def _finalize_tts_buffer(self, session_id: str) -> str | None:
        """Get any remaining text in TTS buffer when streaming is complete"""
        if session_id in self.tts_buffers and self.tts_buffers[session_id]:
            remaining_text = "".join(self.tts_buffers[session_id]).strip()
            self.tts_buffers[session_id] = []
            return remaining_text if remaining_text else None
        return None

    async def _tts_sentence_processor(self, client_id: str, session_id: str):
        if session_id not in self.tts_queues:
            self.tts_queues[session_id] = asyncio.Queue()

        queue = self.tts_queues[session_id]

        try:
            while True:
                sentence = await queue.get()
                if sentence == "__TTS_COMPLETE__":
                    break

                if sentence and sentence.strip():
                    try:
                        # New: call your wav TTS function (must return bytes of wav)
                        wav_bytes = await generate_tts_wav(sentence)
                        b64_wav = base64.b64encode(wav_bytes).decode("utf-8")

                        await self._send_message(
                            client_id=client_id,
                            request_id=session_id,
                            event="response.audio.sentence",  # new event name
                            data={
                                "content": b64_wav,
                                "audio_format": "wav",
                                "text": sentence,
                            },
                        )
                    except Exception as e:
                        logger.error(f"TTS wav generation failed: {e}")
                queue.task_done()
        finally:
            if session_id in self.tts_queues:
                del self.tts_queues[session_id]

    async def handle_text_message(
        self,
        client_id: str,
        message: str,
        is_audio_out: bool = False,
    ) -> None:
        session_id = str(uuid.uuid4())
        logger.warning("handle text mess id", session_id)

        try:
            state = self.conversation_states[client_id]
            self.message_id[client_id] = session_id

            # Initialize TTS buffer for this session
            self.tts_buffers[session_id] = []

            await self._send_message(
                client_id,
                request_id=session_id,
                event="request.text.started",
                data={},
            )

            # Start TTS processor in background if audio output is needed
            tts_task = None
            if is_audio_out:
                await self._send_message(
                    client_id=client_id,
                    request_id=session_id,
                    event="request.audio.started",
                )
                tts_task = asyncio.create_task(
                    self._tts_sentence_processor(client_id, session_id)
                )

            async for chunk in get_chat_response_stream(
                user_message=message, prev_res_id=state.get("prev_chat_id", "")
            ):
                if chunk.get("type") == "stream_content":
                    content = chunk.get("content", "")

                    # Send text immediately (non-blocking)
                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.text.stream",
                        data={
                            "content": content,
                            "is_complete": False,
                            "chunk_id": chunk.get("chunk_id"),
                        },
                    )

                    # Process for TTS in parallel (non-blocking)
                    if is_audio_out:
                        sentence = self._process_text_for_tts(content, session_id)

                        if sentence:
                            # Queue the complete sentence for TTS processing
                            await self.tts_queues[session_id].put(sentence)

                elif chunk.get("type") == "complete_content":
                    # Handle any remaining text in TTS buffer
                    # if is_audio_out:

                    # Update conversation state
                    state["prev_chat_id"] = chunk.get("chat_id")
                    state["chat_history"].append({"sender": "user", "message": message})
                    state["chat_history"].append(
                        {"sender": "bot", "message": chunk.get("full_response")}
                    )
                    state["chat_history"] = state["chat_history"][-2:]

                    if chunk.get("is_requirements_gathered"):
                        state["is_requirements_gathered"] = True

                    # Send text completion immediately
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

                    # Wait for TTS to complete before sending audio completion
                    if is_audio_out:
                        remaining_text = await self._finalize_tts_buffer(session_id)
                        if remaining_text:
                            await self.tts_queues[session_id].put(remaining_text)

                        # Signal TTS completion
                        await self.tts_queues[session_id].put("__TTS_COMPLETE__")
                        if tts_task:
                            await tts_task
                        await self._send_message(
                            client_id=client_id,
                            request_id=session_id,
                            event="response.audio.complete",
                            data={
                                "is_requirements_gathered": state[
                                    "is_requirements_gathered"
                                ],
                                "content": chunk.get("full_response"),
                            },
                        )

                elif chunk.get("type") == "error":
                    if is_audio_out and tts_task:
                        tts_task.cancel()

                    await self._send_message(
                        client_id,
                        request_id=session_id,
                        event="response.error",
                        data={
                            "error": f"Error handling text message for client {client_id}"
                        },
                    )
                    return

        except Exception as e:
            logger.error(f"Error handling text message for client {client_id}: {e}")
            await self._send_message(
                client_id,
                request_id=session_id,
                event="response.error",
                data={"error": f"Error handling text message for client {client_id}"},
            )
        finally:
            # Clean up buffers
            if session_id in self.tts_buffers:
                del self.tts_buffers[session_id]

    async def handle_voice_message(
        self,
        client_id: str,
        audio_data: bytes,
    ) -> None:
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
                elif chunk.get("type") == "transcript_complete":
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
                elif chunk.get("type") == "error":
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

            # Process the transcribed text with audio output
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
        if client_id in self.conversation_states:
            if self.conversation_states[client_id].get("audio_session_id"):
                self.conversation_states[client_id]["audio_session_id"] = ""

            self.conversation_states[client_id]["mode"] = mode
            await self._send_message(
                client_id=client_id, event="response.mode.changed", data={"mode": mode}
            )

    def get_conversation_history(self, client_id):
        return self.conversation_states.get(client_id)


ws_manager = WebSocketManager()
