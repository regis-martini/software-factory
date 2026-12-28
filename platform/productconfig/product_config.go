package productconfig

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// ProductConfig holds product-specific pricing details
type ProductConfig struct {
	Name            string  `json:"name"`
	RatePerThousand float64 `json:"rate_per_thousand"`
	MinPremium      float64 `json:"min_premium"`
	OptionalCoverages []string `json:"optional_coverages"`
}

// LoadProductConfig loads product configuration from JSON files
func LoadProductConfig() (map[string]ProductConfig, error) {
	configs := make(map[string]ProductConfig)
	productsDir := os.Getenv("PRODUCT_CONFIG_DIR")
	if productsDir == "" {
		return nil, fmt.Errorf("PRODUCT_CONFIG_DIR environment variable not set")
	}

	files, err := os.ReadDir(productsDir)
	if err != nil {
		return nil, err
	}

	for _, file := range files {
		if !file.IsDir() && strings.HasSuffix(file.Name(), ".json") {
			filePath := filepath.Join(productsDir, file.Name())
			data, err := os.ReadFile(filePath)
			if err != nil {
				return nil, err
			}
			var config ProductConfig
			if err := json.Unmarshal(data, &config); err != nil {
				return nil, err
			}
			
			// Validate required fields
			if config.Name == "" || config.RatePerThousand == 0 || config.MinPremium == 0 {
				return nil, fmt.Errorf("invalid product config: missing required fields in %s", filePath)
			}
			
			configs[config.Name] = config
		}
	}
	
	return configs, nil
}
