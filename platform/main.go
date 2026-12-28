// Command platform is the Go entry point for the platform's Go packages
// (productconfig + mocked payment provider). The canonical product
// implementation is the NestJS app in main.ts; this binary exists so the Go
// fragments form a runnable, buildable service (make build / make start).
//
// Endpoints:
//
//	GET  /health            {"status":"ok"}
//	GET  /products          product configs loaded from $PRODUCT_CONFIG_DIR (default ./config)
//	POST /payments/charge   {"amountCents":12345} -> {"success":true}
//
// All amounts are integer cents. Port from $PORT (default 8080).
package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"

	"platform/payment"
	"platform/productconfig"
)

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func main() {
	if os.Getenv("PRODUCT_CONFIG_DIR") == "" {
		_ = os.Setenv("PRODUCT_CONFIG_DIR", "config")
	}
	configs, err := productconfig.LoadProductConfig()
	if err != nil {
		log.Fatalf("load product config: %v", err)
	}
	provider := payment.NewMockPaymentProvider(true)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /products", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, configs)
	})
	mux.HandleFunc("POST /payments/charge", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			AmountCents int `json:"amountCents"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
			return
		}
		success, err := provider.Charge(req.AmountCents)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"amountCents": req.AmountCents,
			"success":     success,
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("platform (go) listening on :%s, %d product(s) loaded", port, len(configs))
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
