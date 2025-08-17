import os
from datetime import datetime
import json

root_dir = os.getcwd()
# print(root_dir)
content_dir = os.path.join(root_dir, "storage/content")
# print(content_dir)


def append_content(file_path, content):
    with open(os.path.join(content_dir, file_path), "a", encoding="utf-8") as f:
        f.write(f"\n{[datetime.now()]}\n\n")
        f.write(content)
    print(f"Content written to {os.path.join(content_dir, file_path)}")


def append_json_content(file_path, content):
    with open(os.path.join(content_dir, file_path), "w", encoding="utf-8") as f:
        json.dump(content, f, indent=4)
