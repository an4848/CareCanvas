import sys
import json
from ddgs import DDGS

try:
    results = DDGS(timeout=8).images(
        sys.argv[1],
        region="in-en",
        safesearch="on",
        max_results=30
    )
    print(json.dumps(list(results), ensure_ascii=True))
except Exception as e:
    print(str(e), file=sys.stderr)
    sys.exit(1)
