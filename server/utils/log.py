import os

project_root_dir = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
prod_log_file_path = os.path.join(project_root_dir, "logs", "app.log")
dev_log_file_path = os.path.join(project_root_dir, "logs", "dev_app.log")

import logging

# Create a logger
logger = logging.getLogger(
    "root logger"
)  # Root logger, or you can use logging.getLogger(__name__)
dev_logger = logging.getLogger("dev_logger")

logger.setLevel(logging.DEBUG)  # or INFO, WARNING, etc.
dev_logger.setLevel(logging.DEBUG)

file_handler = logging.FileHandler(prod_log_file_path)
dev_file_handler = logging.FileHandler(dev_log_file_path)

file_handler.setLevel(logging.DEBUG)  # or INFO, WARNING, etc.
file_handler.setLevel(logging.INFO)

formatter = logging.Formatter(
    "%(asctime)s - %(module)s -Line: %(lineno)d - %(levelname)s - %(message)s"
)

file_handler.setFormatter(formatter)
dev_file_handler.setFormatter(formatter)
logger.addHandler(file_handler)
dev_logger.addHandler(dev_file_handler)
