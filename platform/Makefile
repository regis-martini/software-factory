GIT_COMMIT := $(shell git rev-parse --short HEAD)

build:
	go build -o platform

test:
	go test -v

start:
	go run main.go

openapi:
	openapi generate

all: build test start