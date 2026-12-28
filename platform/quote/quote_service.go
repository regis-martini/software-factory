//go:build ignore

// quote_service.go
package quote

import (
	"time"
	"fmt"
)

// Service handles quote business logic
// This is a simplified version - in production, this would interface with a database
// and include more validation and error handling
func NewService(productConfig map[string]struct {
		RatePerThousand int
		MinPremium      int
}) *Service {
	return &Service{ProductConfig: productConfig}
}

// Service represents the quote service
type Service struct {
	ProductConfig map[string]struct {
		RatePerThousand int
		MinPremium      int
	}
}

// CalculateAnnualPremium calculates the annual premium
func (s *Service) CalculateAnnualPremium(sumInsured, minPremium int, product string) int {
	// Convert sum insured from euros to cents
	sumInCents := sumInsured * 100
	
	// Calculate base premium
	base := (sumInCents / 1000) * s.ProductConfig[product].RatePerThousand
	
	// Apply ceiling and minimum
	premium := base
	if premium < s.ProductConfig[product].MinPremium {
		premium = s.ProductConfig[product].MinPremium
	}
	
	return premium
}

// SplitIntoInstallments splits annual premium into monthly installments
func (s *Service) SplitIntoInstallments(premium int) []int {
	base := premium / 12
	remainder := premium % 12
	
	installments := make([]int, 12)
	for i := 0; i < 12; i++ {
		if i < remainder {
			installments[i] = base + 1
		} else {
			installments[i] = base
		}
	}
	
	return installments
}

// ValidateQuote validates a quote request
func (s *Service) ValidateQuote(req struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
}) error {
	// Validate sum insured
	if req.SumInsured < 10000 || req.SumInsured > 20000 {
		return fmt.Errorf("sum insured must be between €10,000 and €20,000")
	}
	
	// Validate start date
	startDate, err := time.Parse("2006-01-02", req.StartDate)
	if err != nil {
		return fmt.Errorf("invalid start date format: %v", err)
	}
	if startDate.Before(time.Now().AddDate(0, 0, -90)) {
		return fmt.Errorf("start date too far in past: %v", startDate)
	}
	
	// Validate product
	if _, ok := s.ProductConfig[req.Product]; !ok {
		return fmt.Errorf("invalid product: %s", req.Product)
	}
	
	return nil
}

// CreateQuote creates a new quote
func (s *Service) CreateQuote(req struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
}) (string, error) {
	// Validate request
	if err := s.ValidateQuote(req); err != nil {
		return "", err
	}
	
	// Calculate annual premium
	annualPremium := s.CalculateAnnualPremium(req.SumInsured, s.ProductConfig[req.Product].MinPremium, req.Product)
	
	// Split into installments
	installments := s.SplitIntoInstallments(annualPremium)
	
	// Create quote
	quote := Quote{
		ID:          "quote_" + randString(10),
		SumInsured:  req.SumInsured * 100,
		StartDate:   req.StartDate,
		AnnualPremium: annualPremium,
		Installments: installments,
		Product:     req.Product,
		CreatedAt:   time.Now().Format("2006-01-02 15:04:05"),
	}
	
	// Log audit (in production, this would go to a database)
	fmt.Printf("Created quote: %v\n", quote)
	
	return quote.ID, nil
}

// randString generates a random string of given length
func randString(n int) string {
	// Implementation would use crypto/rand in production
	return "random" + strconv.Itoa(n)
}