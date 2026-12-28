//go:build ignore

// quote_repository.go
package quote

import (
	"time"
)

// Repository handles quote storage
type Repository struct {
	quotes []Quote
}

// NewRepository creates a new repository
func NewRepository() *Repository {
	return &Repository{
		quotes: make([]Quote, 0),
	}
}

// Create saves a new quote
func (r *Repository) Create(q Quote) (string, error) {
	q.CreatedAt = time.Now()
	q.ID = "quote_" + randString(10)
	
	// Validate sum insured
	if q.SumInsured < 1000000 || q.SumInsured > 20000000 {
		return "", fmt.Errorf("invalid sum insured: %d", q.SumInsured)
	}
	
	// Validate start date
	if q.StartDate.Before(time.Now().AddDate(0, 0, -90)) {
		return "", fmt.Errorf("start date too far in past: %v", q.StartDate)
	}
	
	// Add to repository
	*r.quotes = append(r.quotes, q)
	return q.ID, nil
}

// Get retrieves a quote by ID
func (r *Repository) Get(id string) (Quote, error) {
	for _, q := range r.quotes {
		if q.ID == id {
			return q, nil
		}
	}
	return Quote{}, fmt.Errorf("quote not found: %s", id)
}

// Update modifies an existing quote
func (r *Repository) Update(id string, q Quote) error {
	for i, existing := range r.quotes {
		if existing.ID == id {
			// Validate sum insured
			if q.SumInsured < 1000000 || q.SumInsured > 20000000 {
				return fmt.Errorf("invalid sum insured: %d", q.SumInsured)
			}
			
			// Validate start date
			if q.StartDate.Before(time.Now().AddDate(0, 0, -90)) {
				return fmt.Errorf("start date too far in past: %v", q.StartDate)
			}
			
			// Update quote
			existing.SumInsured = q.SumInsured
			existing.StartDate = q.StartDate
			existing.Installments = q.Installments
			existing.Product = q.Product
			
			// Log audit
			audit := AuditRecord{
				ID:        "audit_" + randString(10),
				QuoteID:   id,
				Action:    "update",
				OldValue:  fmt.Sprintf("%+v", existing),
				NewValue:  fmt.Sprintf("%+v", q),
				Timestamp: time.Now(),
			}
			
			// Save audit (would go to database in production)
			fmt.Printf("Audit: %v\n", audit)
			
			return nil
		}
	}
	return fmt.Errorf("quote not found: %s", id)
}

// Delete removes a quote
func (r *Repository) Delete(id string) error {
	for i, q := range r.quotes {
		if q.ID == id {
			// Log audit
			audit := AuditRecord{
				ID:        "audit_" + randString(10),
				QuoteID:   id,
				Action:    "delete",
				OldValue:  fmt.Sprintf("%+v", q),
				Timestamp: time.Now(),
			}
			
			// Save audit (would go to database in production)
			fmt.Printf("Audit: %v\n", audit)
			
			// Remove quote
			*r.quotes = append(r.quotes[:i], r.quotes[i+1:]...)
			return nil
		}
	}
	return fmt.Errorf("quote not found: %s", id)
}

// randString generates a random string of given length
func randString(n int) string {
	// Implementation would use crypto/rand in production
	return "random" + strconv.Itoa(n)
}