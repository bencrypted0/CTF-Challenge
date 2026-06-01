FROM docker:24-cli

# Install curl, bash, and jq for curl-based API requests and JSON parsing
RUN apk add --no-cache curl bash jq

WORKDIR /app

COPY reset.sh .
RUN chmod +x reset.sh

CMD ["./reset.sh"]
