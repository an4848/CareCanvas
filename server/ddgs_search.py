import sys
import json
from ddgs import DDGS

try:
    client = DDGS(timeout=8)
    search = client.text if sys.argv[2:3] == ["text"] else client.images
    results = search(
        sys.argv[1],
        region="in-en",
        safesearch="on",
        max_results=30
    )
    print(json.dumps(list(results), ensure_ascii=True))
except Exception as e:
    print(str(e), file=sys.stderr)
    sys.exit(1)
