import json
from agents.chat_agent import get_chat_response


def process_chat(user_message: str, previous_res_id: str | None = None):

    raw_response = get_chat_response(user_message, previous_res_id)
    parsed_response = json.loads(raw_response.output_text)
    response = {"message": parsed_response, "chat_id": raw_response.id}

    return response