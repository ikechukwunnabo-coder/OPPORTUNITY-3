import json
import logging
import re
from datetime import datetime, timezone


SENSITIVE_MESSAGE = re.compile(
    r'(?i)\b(password|passphrase|token|secret|api[_-]?key|authorization)\b\s*[:=]\s*[^\s,;]+'
)


class JsonFormatter(logging.Formatter):
    def format(self, record):
        payload = {
            "timestamp": datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": SENSITIVE_MESSAGE.sub(r'\1=[REDACTED]', record.getMessage()),
        }
        if record.exc_info:
            payload["exception"] = getattr(record.exc_info[0], '__name__', 'Exception')
        return json.dumps(payload)
