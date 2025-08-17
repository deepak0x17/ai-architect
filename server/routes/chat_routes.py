from pydantic import BaseModel
from fastapi import APIRouter, HTTPException, logger
from controllers.chat_controller import process_chat

router = APIRouter()


class ChatRequest(BaseModel):
    user_message: str
    prev_res_id: str | None = None


@router.post("/send")
def chat(request: ChatRequest):
    try:
        response = process_chat(request.user_message, request.prev_res_id)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")