from datetime import datetime

from diagrams import Diagram, Cluster, Edge
import json
from diagrams import Diagram, Cluster, Edge
from diagrams.aws.analytics import *
from diagrams.aws.ar import *
from diagrams.aws.blockchain import *
from diagrams.aws.business import *
from diagrams.aws.compute import *
from diagrams.aws.database import *
from diagrams.aws.devtools import *
from diagrams.aws.enduser import *
from diagrams.aws.engagement import *
from diagrams.aws.general import *
from diagrams.aws.integration import *
from diagrams.aws.iot import *
from diagrams.aws.management import *
from diagrams.aws.media import *
from diagrams.aws.migration import *
from diagrams.aws.ml import *
from diagrams.aws.mobile import *
from diagrams.aws.network import *
from diagrams.aws.quantum import *
from diagrams.aws.robotics import *
from diagrams.aws.satellite import *
from diagrams.aws.security import *
from diagrams.aws.storage import *
from diagrams.azure.analytics import *
from diagrams.azure.compute import *
from diagrams.azure.database import *
from diagrams.azure.devops import *
from diagrams.azure.general import *
from diagrams.azure.identity import *
from diagrams.azure.integration import *
from diagrams.azure.iot import *
from diagrams.azure.ml import *
from diagrams.azure.mobile import *
from diagrams.azure.network import *
from diagrams.azure.security import *
from diagrams.azure.storage import *
from diagrams.azure.web import *
from diagrams.gcp.analytics import *
from diagrams.gcp.compute import *
from diagrams.gcp.database import *
from diagrams.gcp.devtools import *
from diagrams.gcp.iot import *
from diagrams.gcp.ml import *
from diagrams.gcp.network import *
from diagrams.gcp.operations import *
from diagrams.gcp.security import *
from diagrams.gcp.storage import *
from diagrams.onprem.analytics import *
from diagrams.onprem.auth import *
from diagrams.onprem.ci import *
from diagrams.onprem.client import *
from diagrams.onprem.compute import *
from diagrams.onprem.database import *
from diagrams.onprem.dns import *
from diagrams.onprem.gitops import *
from diagrams.onprem.logging import *
from diagrams.onprem.monitoring import *
from diagrams.onprem.network import *
from diagrams.onprem.queue import *
from diagrams.onprem.security import *
from diagrams.onprem.storage import *
from diagrams.onprem.tracing import *
from diagrams.onprem.inmemory import *
from diagrams.onprem.vcs import *
from diagrams.onprem.workflow import *
from diagrams.generic.blank import *
from diagrams.generic.compute import *
from diagrams.generic.database import *
from diagrams.generic.network import *
from diagrams.generic.os import *
from diagrams.generic.place import *
from diagrams.generic.storage import *
from diagrams.generic.virtualization import *
from typing import Dict, List, Any, Optional
import logging
import os

# Set up logging
logging.basicConfig(level=logging.INFO)


output_dir = (
    r"C:\Users\harsh\vs\Titan\SD_Architect\backend\storage\images\architecture.png"
)


class ComponentMap:
    """Component mapping for different cloud providers and generic components"""

    COMPONENT_MAP = {
        "aws": {
            # Analytics
            "athena": Athena,
            "emr": EMR,
            "glue": Glue,
            "kinesis": Kinesis,
            "redshift": Redshift,
            "elasticsearch": ElasticsearchService,
            "opensearch": AmazonOpensearchService,
            "cloudsearch": Cloudsearch,
            "quicksight": Quicksight,
            # Compute
            "ec2": EC2,
            "ecs": ECS,
            "eks": EKS,
            "lambda": Lambda,
            "lightsail": Lightsail,
            "batch": Batch,
            "fargate": Fargate,
            "app_runner": AppRunner,
            "elastic_beanstalk": ElasticBeanstalk,
            "ecr": EC2ContainerRegistry,
            # Database
            "rds": RDS,
            "aurora": Aurora,
            "dynamodb": Dynamodb,
            "elasticache": ElastiCache,
            "neptune": Neptune,
            "timestream": Timestream,
            "documentdb": DocumentdbMongodbCompatibility,
            # Developer Tools
            "codebuild": Codebuild,
            "codecommit": Codecommit,
            "codedeploy": Codedeploy,
            "codepipeline": Codepipeline,
            "xray": XRay,
            "cloud9": Cloud9,
            "codeartifact": Codeartifact,
            # Integration
            "sns": SNS,
            "sqs": SQS,
            "step_functions": StepFunctions,
            "eventbridge": Eventbridge,
            "appsync": Appsync,
            "mq": MQ,
            # Management
            "cloudwatch": Cloudwatch,
            "cloudformation": Cloudformation,
            "config": Config,
            "systems_manager": SystemsManager,
            "parameter_store": SystemsManagerParameterStore,
            "ops_works": Opsworks,
            "service_catalog": ServiceCatalog,
            "control_tower": ControlTower,
            # ML/AI
            "sagemaker": Sagemaker,
            "rekognition": Rekognition,
            "polly": Polly,
            "lex": Lex,
            "transcribe": Transcribe,
            "translate": Translate,
            "comprehend": Comprehend,
            "forecast": Forecast,
            "personalize": Personalize,
            "textract": Textract,
            "kendra": Kendra,
            "bedrock": Bedrock,
            # Mobile
            "amplify": Amplify,
            "device_farm": DeviceFarm,
            # Network
            "vpc": VPC,
            "cloudfront": CloudFront,
            "route53": Route53,
            "api_gateway": APIGateway,
            "direct_connect": DirectConnect,
            "alb": ElbApplicationLoadBalancer,
            "nlb": ElbNetworkLoadBalancer,
            "elb": ElasticLoadBalancing,
            "global_accelerator": GlobalAccelerator,
            "nat_gateway": NATGateway,
            "vpn": SiteToSiteVpn,
            "private_link": Privatelink,
            "transit_gateway": TransitGateway,
            # Security
            "iam": IAM,
            "kms": KeyManagementService,
            "waf": WAF,
            "shield": Shield,
            "guardduty": Guardduty,
            "inspector": Inspector,
            "macie": Macie,
            "secrets_manager": SecretsManager,
            "certificate_manager": CertificateManager,
            "cognito": Cognito,
            "single_sign_on": SingleSignOn,
            "security_hub": SecurityHub,
            # Storage
            "s3": SimpleStorageServiceS3,
            "efs": ElasticFileSystemEFS,
            "ebs": ElasticBlockStoreEBS,
            "fsx": Fsx,
            "storage_gateway": StorageGateway,
            "backup": Backup,
            "s3_glacier": S3Glacier,
            # General
            "internet_gateway": InternetGateway,
            "client": Client,
            "user": User,
            "office_building": OfficeBuilding,
        },
        "azure": {
            "vm": VM,
            "containerinstances": ContainerInstances,
            "kubernetes": AKS,
            # "functions": AzureFunctions,
            "sqldb": SQLDatabases,
            "cosmosdb": CosmosDb,
            "cacheforredis": CacheForRedis,
            "sqlmi": SQLManagedInstances,
            "appgw": ApplicationGateway,
            "cdn": CDNProfiles,
            "loadbalancer": LoadBalancers,
            "vnet": VirtualNetworks,
            "keyvault": KeyVaults,
            "securitycenter": SecurityCenter,
            "blobstorage": BlobStorage,
        },
        "gcp": {
            "computeengine": ComputeEngine,
            "gke": GKE,
            "functions": Functions,
            "appengine": AppEngine,
            "cloudsql": SQL,
            "spanner": Spanner,
            "bigtable": BigTable,
            "firestore": Firestore,
            "memorystore": Memorystore,
            "bigquery": BigQuery,
            "cdn": CDN,
            "dns": DNS,
            "loadbalancing": LoadBalancing,
            "vpn": VPN,
            "vpc": VPC,
            "apigateway": APIGateway,
            "cloudarmor": Armor,
            "securitycommandcenter": SecurityCommandCenter,
            "kms": KMS,
            "iam": Iam,
            "pubsub": PubSub,
            "storage": Storage,
            "logging": Logging,
            "monitoring": Monitoring,
        },
        "app": {
            "user": User,
            "client": Client,
            "mobile_app": Mobile,
            "desktop_app": Client,
            "server": Server,
            "web_server": Nginx,
            "nginx": Nginx,
            "apache": Apache,
            "postgresql": PostgreSQL,
            "mysql": MySQL,
            "mongodb": MongoDB,
            "database": GenericDatabase,
            "redis": Redis,
            "kafka": Kafka,
            "rabbitmq": RabbitMQ,
            "firewall": Firewall,
            "windows": Windows,
            "datacenter": Datacenter,
            "storage": Storage,
            "api_service": Server,
            "worker_service": Server,
            "message_queue": Kafka,
            "cache": Redis,
            "identity_provider": Vault,
            "payment_gateway": Client,
            "crm_system": Client,
            "web_app_client": Client,
            "product_image_storage": Storage,
            "file_storage": Storage,
            "load_balancer": ElbApplicationLoadBalancer,
            "api_gateway": APIGateway,
            "dns": DNS,
            "log_management": Logging,
            "monitoring": Monitoring,
            "secret_management": Vault,
            "waf": WAF,
            "ubuntu": Ubuntu,
            "centos": Centos,
            "debian": Debian,
            "linux": LinuxGeneral,
            "windows": Windows,
            "ios": IOS,
            "android": Android,
        },
    }

    @classmethod
    def get_component_class(cls, provider: str, component_type: str):
        """Get the diagram component class for a given provider and component type"""
        try:
            provider_map = cls.COMPONENT_MAP.get(provider.lower(), {})
            component_class = provider_map.get(component_type.lower())

            if component_class is None:

                # Fallback to generic component
                return Blank

            return component_class
        except Exception as e:

            return Blank


class ArchitectureDiagramGenerator:
    """Dynamic architecture diagram generator from JSON schema"""

    def __init__(self, schema_data: Dict[str, Any]):
        """Initialize with schema data"""
        self.schema_data = schema_data
        self.components = {}  # Store component instances by ID
        self.connections = []  # Store connections to be drawn

    def _create_component_instance(
        self, component_data: Dict[str, Any], provider: str
    ) -> Any:
        """Create a component instance from component data"""
        component_type = component_data.get("component_type", "")
        component_name = component_data.get("name", component_data.get("id", "Unknown"))

        # Get the component class
        component_class = ComponentMap.get_component_class(provider, component_type)
        component_name = "\n".join(component_name.split(" "))
        try:
            # Create the component instance
            return component_class(component_name)
        except Exception as e:
            return Blank(component_name)

    def _process_cluster(self, cluster_data: Dict[str, Any], provider: str) -> tuple:
        """Process a cluster and return component data"""
        cluster_name = cluster_data.get("name", "Unknown Cluster")
        component_data_list = []

        # Get components for the specified provider
        provider_components_key = f"{provider}_components"
        provider_components = cluster_data.get(provider_components_key, [])

        if provider_components:
            for component_data in provider_components:
                component_data_list.append(component_data)

                # Store connections for later processing
                component_id = component_data.get("id")
                connections = component_data.get("connections", [])
                for target_id in connections:
                    self.connections.append((component_id, target_id))

        return component_data_list, cluster_name

    def _draw_connections(self):
        """Draw connections between components"""
        for source_id, target_id in self.connections:
            source_component = self.components.get(source_id)
            target_component = self.components.get(target_id)

            if source_component and target_component:
                try:
                    # Create connection with arrow
                    source_component >> target_component
                except Exception as e:
                    raise
                    # logger.warning(
                    #     f"Could not draw connection from {source_id} to {target_id}: {str(e)}"
                    # )

    def generate_diagram(
        self,
        diagram_name: str = "Architecture Diagram",
        output_path: str = output_dir,
        show_connections: bool = True,
        diagram_direction: str = "LR",
        cluster_style: bool = True,
    ) -> str:
        """
        Generate the architecture diagram

        Args:
            diagram_name: Name of the diagram
            filename: Output filename (without extension)
            show_connections: Whether to show connections between components
            diagram_direction: Diagram direction (TB, LR, BT, RL)
            cluster_style: Whether to group components in clusters

        Returns:
            Path to the generated diagram file
        """
        filename = f"{diagram_name.replace(' ', '_').lower()}{datetime.now().strftime("%Y%m%d_%H%M%S")}"
        final_path = os.path.join(output_path, filename)
        try:
            architecture_data = self.schema_data.get("architecture_design", {})
            provider = architecture_data.get("provider", "aws")
            clusters = architecture_data.get("cluster", [])

            # Create the diagram
            with Diagram(
                diagram_name,
                filename=final_path,
                show=False,
                direction=diagram_direction,
                graph_attr={
                    "fontsize": "24",
                    "fontname": "Arial",
                    "bgcolor": "white",
                    "pad": "0.5",
                    "splines": "ortho",
                },
            ) as diagram:

                if cluster_style:
                    # Process each cluster with proper clustering
                    # List of soft, distinct pastel colors
                    cluster_colors = [
                        "aliceblue",
                        "honeydew",
                        "lavenderblush",
                        "mintcream",
                        "seashell",
                        "azure",
                        "beige",
                        "lightcyan",
                        "oldlace",
                        "mistyrose",
                    ]
                    for cluster_idx, cluster_data in enumerate(clusters):
                        component_data_list, cluster_name = self._process_cluster(
                            cluster_data, provider
                        )

                        if component_data_list:
                            # Create cluster grouping and components inside it
                            cluster_color = cluster_colors[
                                cluster_idx % len(cluster_colors)
                            ]
                            with Cluster(
                                cluster_name,
                                graph_attr={
                                    "bgcolor": "lightblue:lightgray",
                                    "style": "filled, rounded",
                                    "color": cluster_color,
                                    "fontsize": "14",
                                    "fontname": "Arial Bold",
                                    "margin": "15",
                                },
                            ):
                                # Create components inside the cluster
                                for component_data in component_data_list:
                                    component_instance = (
                                        self._create_component_instance(
                                            component_data, provider
                                        )
                                    )
                                    component_id = component_data.get("id")

                                    # Store component instance for connection mapping
                                    self.components[component_id] = component_instance
                else:
                    # Process components without clustering
                    for cluster_data in clusters:
                        component_data_list, _ = self._process_cluster(
                            cluster_data, provider
                        )

                        # Create components without clustering
                        for component_data in component_data_list:
                            component_instance = self._create_component_instance(
                                component_data, provider
                            )
                            component_id = component_data.get("id")

                            # Store component instance for connection mapping
                            self.components[component_id] = component_instance

                # Draw connections if requested
                if show_connections:
                    self._draw_connections()

            # logger.info(f"Diagram generated successfully: {final_path}")
            print("FILE save d to ", final_path)
            print("FILE save AS ", filename)
            return filename

        except Exception as e:
            raise


def load_schema_from_file(file_path: str) -> Dict[str, Any]:
    """Load schema from JSON file"""
    try:
        with open(file_path, "r") as file:
            return json.load(file)
    except Exception as e:
        raise


def generate_diagram_from_schema(schema_data: Dict[str, Any], **kwargs) -> str:
    """
    Convenience function to generate diagram from schema data

    Args:
        schema_data: Dictionary containing the architecture schema
        **kwargs: Additional arguments for diagram generation

    Returns:
        Path to generated diagram file
    """
    generator = ArchitectureDiagramGenerator(schema_data)
    return generator.generate_diagram(**kwargs)


# # # Example usage
# if __name__ == "__main__":
#     # Example schema data (you can load this from a JSON file)
#     example_schema = {
#         "title": "Secure Hotel Booking System Architecture for the Indian Market",
#         "architecture_design": {
#             "provider": "aws",
#             "cluster": [
#                 {
#                     "name": "Frontend",
#                     "aws_components": [
#                         {
#                             "id": "c1",
#                             "component_type": "s3",
#                             "name": "S3 Bucket for React Native App Hosting",
#                             "connections": [],
#                         },
#                         {
#                             "id": "c2",
#                             "component_type": "cloudfront",
#                             "name": "CloudFront CDN",
#                             "connections": ["c1"],
#                         },
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#                 {
#                     "name": "Backend",
#                     "aws_components": [
#                         {
#                             "id": "c3",
#                             "component_type": "elastic_beanstalk",
#                             "name": "Elastic Beanstalk Environment",
#                             "connections": [],
#                         },
#                         {
#                             "id": "c4",
#                             "component_type": "lambda",
#                             "name": "AWS Lambda for Backend Logic",
#                             "connections": ["c3"],
#                         },
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#                 {
#                     "name": "Security & Compliance",
#                     "aws_components": [
#                         {
#                             "id": "c5",
#                             "component_type": "cognito",
#                             "name": "Amazon Cognito for OAuth Authentication",
#                             "connections": [],
#                         },
#                         {
#                             "id": "c6",
#                             "component_type": "waf",
#                             "name": "AWS WAF for Web Application Security",
#                             "connections": ["c2"],
#                         },
#                         {
#                             "id": "c7",
#                             "component_type": "kms",
#                             "name": "AWS KMS for Encryption",
#                             "connections": [],
#                         },
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#                 {
#                     "name": "Monitoring & Logging",
#                     "aws_components": [
#                         {
#                             "id": "c8",
#                             "component_type": "cloudwatch",
#                             "name": "AWS CloudWatch",
#                             "connections": [],
#                         },
#                         {
#                             "id": "c9",
#                             "component_type": "xray",
#                             "name": "AWS X-Ray for Tracing",
#                             "connections": ["c3", "c4"],
#                         },
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#                 {
#                     "name": "Deployment",
#                     "aws_components": [
#                         {
#                             "id": "c10",
#                             "component_type": "amplify",
#                             "name": "AWS Amplify for Deployment Management",
#                             "connections": ["c1", "c3"],
#                         }
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#                 {
#                     "name": "Feature Integrations",
#                     "aws_components": [
#                         {
#                             "id": "c11",
#                             "component_type": "api_gateway",
#                             "name": "API Gateway for Third-party Integrations",
#                             "connections": ["c4"],
#                         },
#                         {
#                             "id": "c12",
#                             "component_type": "lambda",
#                             "name": "AWS Lambda for Google Maps Integration",
#                             "connections": ["c11"],
#                         },
#                     ],
#                     "azure_components": None,
#                     "gcp_components": None,
#                 },
#             ],
#         },
#         "security_measures": "### Security Measures and Controls\n\n1. **OAuth Authentication**: Using Amazon Cognito for secure user authentication with OAuth, adhering to CIS and NIST standards.\n2. **Web Application Firewall (WAF)**: Deployed WAF to protect against common web exploits.\n3. **Encryption**: Utilize AWS KMS for data-at-rest encryption across all storage components.\n4. **Secure API Access**: All APIs secured via API Gateway with rate limiting and OAuth.\n5. **Logging & Monitoring**: Configured AWS CloudWatch and AWS X-Ray for comprehensive logging, monitoring, and tracing.\n6. **Network Security**: Ensure private subnets for Elastic Beanstalk and restrict public access to necessary endpoints only.",
#         "implementation_roadmap": "### Implementation Roadmap\n\n1. **Set Up S3 and CloudFront**: \n   - **What**: Configure S3 for hosting the React Native app and set up CloudFront for content delivery.\n   - **Why**: Enables scalable and secure frontend hosting with global CDN.\n   - **How**: Use AWS console or CLI to create a static website hosting on S3 and link it with CloudFront.\n\n2. **Configure Elastic Beanstalk**:\n   - **What**: Deploy backend services using Elastic Beanstalk.\n   - **Why**: Simplifies deployment and scales automatically based on demand.\n   - **How**: Package your application and deploy through Elastic Beanstalk CLI or Console.\n\n3. **Set Up Cognito for Authentication**:\n   - **What**: Establish Amazon Cognito for user management and OAuth authentication.\n   - **Why**: Provides secure, scalable authentication infrastructure.\n   - **How**: Create Cognito user pools and integrate with your app.\n\n4. **Integrate Google Maps**:\n   - **What**: Set up integration using AWS Lambda and API Gateway.\n   - **Why**: Offers location-based services within the application.\n   - **How**: Configure Lambda functions to interface with Google Maps API.\n\n5. **Implement Monitoring with CloudWatch and X-Ray**:\n   - **What**: Configure AWS CloudWatch and X-Ray for system-wide monitoring and application tracing.\n   - **Why**: Provides insights into application performance and operational health.\n   - **How**: Define metrics and set alarms in CloudWatch and implement X-Ray tracing in your application.\n\n6. **Deploy Security Controls**:\n   - **What**: Activate AWS WAF and configure security groups and KMS.\n   - **Why**: To protect against web threats and ensure data confidentiality.\n   - **How**: Set up rules in WAF and configure KMS using the AWS Management Console.\n\n7. **Automate Deployment with AWS Amplify**:\n   - **What**: Use Amplify for deployment and continuous integration.\n   - **Why**: Streamlines the build and deployment process.\n   - **How**: Connect your repository and configure build settings in the Amplify console.",
#     }

#     # Generate diagram
#     try:
#         output_file = generate_diagram_from_schema(
#             example_schema,
#             diagram_name="Hotel Booking System Architecture",
#             filename="hotel_bookapp",
#             show_connections=True,
#             diagram_direction="LR",
#             cluster_style=True,
#         )
#         print(f"Diagram generated: {output_file}")
#     except Exception as e:
#         print(f"Error generating diagram: {str(e)}")
