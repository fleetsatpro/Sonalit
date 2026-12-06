#!/bin/sh
set -eu

: "${CENTRIFUGO_HTTP_API_KEY:?CENTRIFUGO_HTTP_API_KEY is required}"
: "${CENTRIFUGO_CLIENT_TOKEN_HMAC_SECRET_KEY:?CENTRIFUGO_CLIENT_TOKEN_HMAC_SECRET_KEY is required}"

cat > /tmp/centrifugo.json <<EOF
{
  "client": {
    "token": { "hmac_secret_key": "${CENTRIFUGO_CLIENT_TOKEN_HMAC_SECRET_KEY}" },
    "allowed_origins": ["https://sonalit.com", "https://www.sonalit.com", "https://get.sonalit.com"]
  },
  "http_api": { "key": "${CENTRIFUGO_HTTP_API_KEY}" },
  "channel": {
    "namespaces": [
      { "name": "risk", "publication_data_format": "json_object" }
    ]
  },
  "health": { "enabled": true },
  "http_server": { "address": "0.0.0.0", "port": 8000 }
}
EOF

exec centrifugo --config=/tmp/centrifugo.json
