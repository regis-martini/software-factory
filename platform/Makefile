# Go service (see main.go). The canonical app implementation is the NestJS
# app in main.ts — run that with `npm run start`. These targets build/run
# the Go fragments (productconfig + mocked payment) as a small HTTP service.
build:
	go build -o platform-go .

test:
	go test ./...

start:
	PRODUCT_CONFIG_DIR=./config go run .

all: build test
