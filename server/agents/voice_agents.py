import os
from openai import AsyncOpenAI
from dotenv import load_dotenv
from typing import AsyncGenerator, Dict, Any
from datetime import datetime
import tempfile
from utils.log import dev_logger

load_dotenv()

## DEFINING THE OPEN AI CLIENT
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
async_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def detect_suffix(b: bytes) -> str:
    if len(b) >= 4 and b[0:4] == b"RIFF":
        return ".wav"
        # EBML header for webm/Matroska: 0x1A45DF A3
    if len(b) >= 4 and b[0:4] == bytes([0x1A, 0x45, 0xDF, 0xA3]):
        return ".webm"
    # MP3 frame sync (0xFFEx/0xFFFx)
    if len(b) >= 2 and b[0] == 0xFF and (b[1] & 0xE0) == 0xE0:
        return ".mp3"
        # fallback to .webm because your frontend uses webm/opus
    return ".webm"


async def generate_n_stream_transcript(
    audio_bytes: bytes,
) -> AsyncGenerator[Dict[str, Any], None]:
    dev_logger.info(audio_bytes)
    try:
        suffix = detect_suffix(audio_bytes)
        final_transcript = ""
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp_file:
            temp_file.write(audio_bytes)
            temp_file_path = temp_file.name
        try:
            with open(temp_file_path, "rb") as audio_file:
                transcript_stream = await async_client.audio.transcriptions.create(
                    model="gpt-4o-mini-transcribe",
                    file=audio_file,
                    response_format="text",
                    stream=True,
                )

                chunk_id: int = 1

                async for event in transcript_stream:
                    dev_logger.debug(event)
                    if event.type == "transcript.text.delta":
                        dev_logger.info(f"event delta = {event.delta}")  # type:ignore
                        yield {
                            "type": "transcript_stream",
                            "content": event.delta,  # type:ignore
                            "chunk_id": chunk_id,
                        }

                    if event.type == "transcript.text.done":
                        dev_logger.info(
                            f"completed transcript {event.text}"  # type:ignore
                        )  # type:ignore
                        final_transcript = event.text  # type:ignore
                    chunk_id += 1

        except Exception as e:
            yield {"type": "error", "error": str(e)}

        yield {"type": "transcript_complete", "content": final_transcript}

    except Exception as e:
        print(f"Error generating transcript: {e}")


# async def generate_n_stream_tts(text: str) -> AsyncGenerator[dict[str, Any], None]:
#     try:
#         yield {"type": "start_audio_stream"}
#         async with async_client.audio.speech.with_streaming_response.create(
#             model="gpt-4o-mini-tts",
#             voice="coral",
#             input=text,
#             instructions="Speak in a cheerful and positive tone.",
#             response_format="pcm",
#         ) as response:
#             chunk_id: int = 1
#             async for chunk in response.iter_bytes():
#                 yield {"type": "audio_stream", "content": chunk, "chunk_id": chunk_id}
#                 chunk_id += 1

#         yield {"type": "audio_complete"}

#     except Exception as e:
#         yield {"type": "error", "error": str(e)}


async def generate_tts_wav(text: str) -> bytes:
    try:
        response = await async_client.audio.speech.create(
            model="gpt-4o-mini-tts",
            voice="coral",
            input=text,
            response_format="wav",
        )
        return response.content  # type:ignore
    except Exception as e:
        raise RuntimeError(f"TTS error: {e}")
