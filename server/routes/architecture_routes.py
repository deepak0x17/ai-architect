from fastapi import APIRouter, HTTPException, logger
from pydantic import BaseModel
from agents.security_agent import generate_security_assesment
from controllers.architecture_controller import generate_architecture_diagram
import jmespath

router = APIRouter()

previous_architecture_id = None

from typing import Optional


class ArchitectureRequest(BaseModel):
    chat_analysis_res: str
    user_request: Optional[str] = (
        "Generate a secured design architecture based on the following requirements."
    )
    prev_res_id: Optional[str] = None


@router.post("/generate")
def generate_architecture(request: ArchitectureRequest):
    try:
        arch_response = generate_architecture_diagram(
            request.chat_analysis_res, request.user_request, request.prev_res_id
        )
        parsed_arch_response = jmespath.search(
            "{title: title, architecture: architecture_design}", arch_response
        )
        security_response = generate_security_assesment(
            request.chat_analysis_res, parsed_arch_response
        )
        parsed_security_response = security_response.output_text
        print(parsed_security_response)
        return {
            "architecture_response": arch_response,
            "security_response": parsed_security_response,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/regenerate")
async def regenerate_architecture(request: ArchitectureRequest):
    try:
        response = await generate_architecture_diagram(
            request.chat_analysis_res, request.user_request, request.prev_res_id
        )
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal Server Error")
