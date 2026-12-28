//go:build ignore

package quote

import (
	"fmt"
	"time"
	"github.com/google/uuid"
	"github.com/yourbrand/platform/product"
	"github.com/yourbrand/platform/audit"
	"github.com/yourbrand/platform/payment"
	"github.com/yourbrand/platform/plan"
)

// Quote represents a home contents insurance quote.
// All monetary values are in cents.
type Quote struct {
	ID        uuid.UUID
	ProductID string
	SumInsured int
	StartDate time.Time
	TermDays  int
	AnnualPremium int
	Status    string // ACTIVE, EXPIRED, CANCELLED
	CreatedAt time.Time
}

// NewQuote creates a new quote with default values.
func NewQuote(productID string, sumInsured int) *Quote {
	q := &Quote{
		ID:        uuid.New(),
		ProductID: productID,
		SumInsured: sumInsured,
		StartDate: time.Now().UTC(),
		Status:    "ACTIVE",
	}
	
	// Set standard term length (90 days)
	q.TermDays = 90
	
	// Calculate premium
	q.AnnualPremium = q.CalculateAnnualPremium()
	
	// Record audit log
	audit.Log("quote.create", 
		map[string]interface{}{
			"quoteID": q.ID.String(),
			"productID": q.ProductID,
			"sumInsured": q.SumInsured,
			"annualPremium": q.AnnualPremium,
			"termDays": q.TermDays,
		},
		"Quote created with parameters")
	
	q.CreatedAt = time.Now().UTC()
	return q
}

// CalculateAnnualPremium computes the annual premium based on product rates.
func (q *Quote) CalculateAnnualPremium() int {
	// Get product configuration
	prod, err := product.Get(q.ProductID)
	if err != nil {
		// Handle missing product configuration
		return 0
	}

	// Calculate base premium
	base := q.SumInsured / 1000 * prod.RatePerThousand
	
	// Apply minimum premium
	minPremium := 10000 // 100 EUR
	if base < minPremium {
		return minPremium
	}

	// Round half-up
	return roundHalfUp(base)
}

// roundHalfUp rounds a number to the nearest integer using half-up rounding.
func roundHalfUp(n float64) int {
	// Implementation of half-up rounding
	// This handles cases like 1.5 -> 2, 2.1 -> 2, etc.
	return int(math.Round(n))
}

// Validate checks if the quote is valid for conversion to policy.
func (q *Quote) Validate() error {
	if q.Status != "ACTIVE" {
		return fmt.Errorf("quote must be active to convert to policy")
	}
	if q.TermDays < 30 {
		return fmt.Errorf("quote term must be at least 30 days")
	}
	return nil
}

// ConvertToPolicy converts a quote to a policy.
func (q *Quote) ConvertToPolicy() (*Policy, error) {
	if err := q.Validate(); err != nil {
		return nil, err
	}
	
	// Create policy
	p := &Policy{
		ID: uuid.New(),
		QuoteID: q.ID,
		ProductID: q.ProductID,
		SumInsured: q.SumInsured,
		StartDate: q.StartDate,
		TermDays: q.TermDays,
		AnnualPremium: q.AnnualPremium,
		Status: "ACTIVE",
		CreatedAt: time.Now().UTC(),
	}
	
	// Record audit log
	audit.Log("quote.convert_to_policy", 
		map[string]interface{}{
			"quoteID": q.ID.String(),
			"policyID": p.ID.String(),
		},
		"Quote converted to policy")
	
	return p, nil
}

// ProcessPayment handles payment for the quote.
func (q *Quote) ProcessPayment() error {
	// Validate quote
	if err := q.Validate(); err != nil {
		return err
	}
	
	// Create payment
	payment := payment.NewPayment(
		"quote_payment",
		q.AnnualPremium,
		map[string]string{
			"quoteID": q.ID.String(),
			"productID": q.ProductID,
		},
	)
	
	// Process payment
	if err := payment.Process(); err != nil {
		return fmt.Errorf("payment failed: %v", err)
	}
	
	// Update quote status
	q.Status = "PAID"
	
	// Record audit log
	audit.Log("quote.process_payment", 
		map[string]interface{}{
			"quoteID": q.ID.String(),
			"paymentID": payment.ID.String(),
		},
		"Quote payment processed successfully")
	
	return nil
}

// Plan converts a quote to a payment plan.
func (q *Quote) Plan() (*plan.Plan, error) {
	// Validate quote
	if err := q.Validate(); err != nil {
		return nil, err
	}
	
	// Calculate monthly installments
	monthlyAmount := q.AnnualPremium / 12
	remaining := q.AnnualPremium % 12
	
	// Create payment plan
	p := plan.NewPlan(
		"quote_plan",
		q.AnnualPremium,
		q.TermDays,
		map[string]string{
			"quoteID": q.ID.String(),
			"productID": q.ProductID,
		},
	)
	
	// Set installment schedule
	for i := 0; i < 12; i++ {
		// Calculate due date
		dueDate := q.StartDate.AddDate(0, i, 0)
		
		// Calculate installment amount
		installment := monthlyAmount
		if i == 0 {
			installment += remaining
		}
		
		// Add installment to plan
		p.Installments = append(p.Installments, plan.Installment{
			ID:        uuid.New(),
			PlanID:    p.ID,
			Amount:    installment,
			DueDate:   dueDate,
			Status:    "PENDING",
			CreatedAt: time.Now().UTC(),
		})
	}
	
	// Record audit log
	audit.Log("quote.create_plan", 
		map[string]interface{}{
			"quoteID": q.ID.String(),
			"planID": p.ID.String(),
		},
		"Quote converted to payment plan")
	
	return p, nil
}