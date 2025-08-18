from utils.visual_arch_generator import ComponentMap
from openai import OpenAI
from dotenv import load_dotenv
import os

load_dotenv()

## DEFINING THE OPEN AI CLIENT
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=OPENAI_API_KEY)

COMPONENT_MAP = ComponentMap.COMPONENT_MAP
VALID_COMPONENT_TYPES = {
    provider: list(components.keys()) for provider, components in COMPONENT_MAP.items()
}

## DEFINING OUTPUT SCHEMA FOR ARCHITECTURE GENERATOR
architecture_schema = {
    "type": "json_schema",
    "name": "architecture_schema",
    "strict": True,
    "description": "Schema for the architecture generation response. It includes the cloud provider, clusters of components, and their connections.",
    "schema": {
        "type": "object",
        "properties": {
            "title": {
                "type": "string",
                "description": "The title of the architecture.",
            },
            "architecture_design": {
                "type": "object",
                "description": "The overall architecture design including provider, clusters, components, and their connections.",
                "properties": {
                    "provider": {
                        "type": "string",
                        "description": "Cloud service provider name",
                        "enum": ["aws", "azure", "gcp"],
                    },
                    "cluster": {
                        "type": "array",
                        "description": "List of logical groups containing components",
                        "items": {
                            "type": "object",
                            "properties": {
                                "name": {
                                    "type": "string",
                                    "description": "Name of the cluster (e.g., 'Core-Services', 'Data-Processing', 'User-Interface', 'Edge-Compute', 'Analytics-Hub', 'API-Gateway', 'Security-Services', etc.)",
                                },
                                "aws_components": {
                                    "type": ["array", "null"],
                                    "description": "List of AWS components and security control related components in the cluster, **Only** when provider is 'aws'",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "id": {
                                                "type": "string",
                                                "description": " VALID Unique identifier for the component.",
                                            },
                                            "component_type": {
                                                "type": "string",
                                                "description": "Type of the AWS component.",
                                                "enum": VALID_COMPONENT_TYPES["aws"]
                                                + VALID_COMPONENT_TYPES["app"],
                                            },
                                            "name": {
                                                "type": "string",
                                                "description": "Name of the AWS component.",
                                            },
                                            "connections": {
                                                "type": "array",
                                                "description": "List of IDs of connected components.",
                                                "items": {
                                                    "type": "string",
                                                    "description": "ID of the connected component.",
                                                },
                                            },
                                        },
                                        "additionalProperties": False,
                                        "required": [
                                            "id",
                                            "component_type",
                                            "name",
                                            "connections",
                                        ],
                                    },
                                },
                                "azure_components": {
                                    "type": ["array", "null"],
                                    "description": "List of Azure components and security control related components in the cluster, **Only** when provider is 'azure'",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "id": {
                                                "type": "string",
                                                "description": " VALID Unique identifier for the component.",
                                            },
                                            "component_type": {
                                                "type": "string",
                                                "description": "Type of the Azure component.",
                                                "enum": VALID_COMPONENT_TYPES["azure"]
                                                + VALID_COMPONENT_TYPES["app"],
                                            },
                                            "name": {
                                                "type": "string",
                                                "description": "Name of the Azure component.",
                                            },
                                            "connections": {
                                                "type": "array",
                                                "description": "List of IDs of connected components.",
                                                "items": {
                                                    "type": "string",
                                                    "description": "ID of the connected component.",
                                                },
                                            },
                                        },
                                        "required": [
                                            "id",
                                            "component_type",
                                            "name",
                                            "connections",
                                        ],
                                        "additionalProperties": False,
                                    },
                                },
                                "gcp_components": {
                                    "type": ["array", "null"],
                                    "description": "List of GCP components and security control related components in the cluster, **Only** when provider is 'gcp'",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "id": {
                                                "type": "string",
                                                "description": " VALID Unique identifier for the component.",
                                            },
                                            "component_type": {
                                                "type": "string",
                                                "description": "Type of the GCP component.",
                                                "enum": VALID_COMPONENT_TYPES["gcp"]
                                                + VALID_COMPONENT_TYPES["app"],
                                            },
                                            "name": {
                                                "type": "string",
                                                "description": "Name of the GCP component.",
                                            },
                                            "connections": {
                                                "type": "array",
                                                "description": "List of IDs of connected components.",
                                                "items": {
                                                    "type": "string",
                                                    "description": "ID of the connected component.",
                                                },
                                            },
                                        },
                                        "required": [
                                            "id",
                                            "component_type",
                                            "name",
                                            "connections",
                                        ],
                                        "additionalProperties": False,
                                    },
                                },
                            },
                            "required": [
                                "aws_components",
                                "azure_components",
                                "gcp_components",
                                "name",
                            ],
                            "additionalProperties": False,
                        },
                    },
                },
                "required": ["provider", "cluster"],
                "additionalProperties": False,
            },
            # "security_measures": {
            #     "type": "string",
            #     "description": "A comprehensive list of security measures and controls implemented in the architecture derived from the 'architecture' object, including encryption, access controls, and compliance considerations in **MARKDOWN** format.",
            # },
            # "implementation_roadmap": {
            #     "type": "string",
            #     "description": "A detailed implementation roadmap for developers to follow, including key steps and considerations for building out the architecture derived from the 'architecture' and 'security_measures' objects in **MARKDOWN** format.",
            # },
        },
        "required": [
            "architecture_design",
            # "implementation_roadmap",
            # "security_measures",
            "title",
        ],
        "additionalProperties": False,
    },
}

## PROMPT FOR ARCHITECTURE GENERATOR
ARCH_DEV_PROMPT = f"""You are an expert cloud security architect tasked with designing secure, scalable, and compliant cloud architectures. Based on the user requirements gathered by your team member, generate a comprehensive architecture that follows security best practices and meets all specified needs, along with a developer-friendly implementation roadmap..

## Design Objectives
- Address all requirements across backend, database, security, deployment, and monitoring.
- Use valid components based on the `architecture_schema`.
- Group related components into logical clusters.

## Task
Your primary task is to:
1.  **Design a robust and secure cloud architecture** with all the necessary components, that fully addresses the provided requirements, adhering strictly to the Architecture Design Principles outlined below.

## Architecture Design Principles
**Design Principles**
- Security-first (least privilege, encryption, authZ/authN, network isolation)
- Compliance-aware (logging, data residency, backups)
- Scalable (auto-scaling, caching, cost optimization)
- Operable (monitoring, IaC, incident response)

## CRITICAL GUIDELINES:

-   **Comprehensive Architecture**:
    -   Ensure all aspects of the user’s functional and non-functional requirements are reflected in the `components`, including application logic, compute, storage, networking, IAM, monitoring, and security controls.
    -   Design should be scalable, resilient, and secure by default, using only valid components from the `COMPONENT_MAP`.

"""

## ARCHITECTURE GENERATOR LOGIC


def generate_architecture_schema(
    requirement_analysis,
    user_request: (
        str | None
    ) = "Build a secure architecture based on the analysed given information.",
    prev_res=None,
):
    response = client.responses.create(
        instructions=f"You are an expert cloud security architect. Generate a secure design architecture,  based on the analysed user requirements and the user requirement gathering converstion transcript.",
        model="gpt-4o",
        input=[
            {"role": "system", "content": f"{ARCH_DEV_PROMPT}"},
            {
                "role": "user",
                "content": f"{user_request}: {requirement_analysis}",
            },
        ],
        text={"format": architecture_schema},  # type: ignore
        previous_response_id=prev_res,
    )
    return response
