from agents import architecture_agent
from datetime import datetime
import json, uuid, os

from utils.visual_arch_generator import generate_diagram_from_schema
from utils.content_handler import append_content, append_json_content

root_dir = r"C:\Users\harsh\vs\ari"
storage_dir = os.path.join(root_dir, "storage")
os.makedirs(storage_dir, exist_ok=True)

images_dir = os.path.join(storage_dir, "images")
os.makedirs(images_dir, exist_ok=True)

roadmap_dir = os.path.join(storage_dir, "content", "roadmaps")
os.makedirs(roadmap_dir, exist_ok=True)

security_dir = os.path.join(storage_dir, "content", "security")
os.makedirs(security_dir, exist_ok=True)


def generate_architecture_diagram(
    chat_analysis_res: str,
    user_request: str | None = None,
    previous_architecture_id: str | None = None,
):

    raw_response = architecture_generating_agent.generate_architecture_schema(
        chat_analysis_res,
        user_request,
        previous_architecture_id,
    )
    parsed_response = json.loads(raw_response.output_text)
    title = parsed_response.get("title", "Architecture Diagram")
    filename_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    image_file_path = os.path.join(
        images_dir, f"{title.replace(' ', '_').lower()}_{filename_id}.png"
    )

    arch_image_path = generate_diagram_from_schema(
        parsed_response,
        diagram_name=title,
        output_path=images_dir,
        show_connections=True,
        diagram_direction="LR",
        cluster_style=True,
    )

    append_content(
        os.path.join(roadmap_dir, f"{title}_{filename_id}.md"),
        parsed_response.get("implementation_roadmap", ""),
    )
    append_content(
        os.path.join(security_dir, f"{title}_{filename_id}.md"),
        parsed_response.get("security_measures", ""),
    )
    append_json_content(
        os.path.join(storage_dir, f"{title}_{filename_id}.json"), parsed_response
    )

    parsed_response["arch_id"] = raw_response.id
    parsed_response["image_url"] = arch_image_path
    return parsed_response
