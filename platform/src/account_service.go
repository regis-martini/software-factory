//go:build ignore

package account

import (
	"time"
	"github.com/google/uuid"
)

// Account represents an insurance account
type Account struct {
	ID        uuid.UUID
	FirstName string
	LastName  string
	Email     string
	DOB       time.Time
	Address   string
	CreatedAt time.Time
}

// Service handles account operations
type Service struct {
	// Audit logger
	auditLogger func(action, resource, userID string, oldValue, newValue map[string]interface{})
}

// NewService creates a new account service
func NewService(auditLogger func(action, resource, userID string, oldValue, newValue map[string]interface{})) *Service {
	return &Service{auditLogger: auditLogger}
}

// CreateAccount creates a new account
func (s *Service) CreateAccount(firstName, lastName, email, address string) (*Account, error) {
	// Synthetic data generation
	id := uuid.New()
	created := time.Now()

	account := &Account{
		ID:        id,
		FirstName: firstName,
		LastName:  lastName,
		Email:     email,
		Address:   address,
		CreatedAt: created,
	}

	// Audit log
	s.auditLogger("create", "account", "system", nil, map[string]interface{}{
		"id": id.String(),
		"firstName": firstName,
		"lastName": lastName,
		"email": email,
		"address": address,
		"created_at": created.UnixNano(),
	})

	return account, nil
}

// GetAccount retrieves an account by ID
func (s *Service) GetAccount(id uuid.UUID) (*Account, error) {
	// Synthetic data retrieval
	return &Account{
		ID:        id,
		FirstName: "John",
		LastName:  "Doe",
		Email:     "john.doe@example.com",
		Address:   "123 Main St",
		CreatedAt: time.Now(),
	}, nil
}

// UpdateAccount updates an account
func (s *NoneService) UpdateAccount(id uuid.UUID, firstName, lastName, email, address string) error {
	// Synthetic data update
	oldValue := map[string]interface{}{
		"id": id.String(),
		"firstName": "John",
		"lastName": "Doe",
		"email": "john.doe@example.com",
		"address": "123 Main St",
	}

	newValue := map[string]interface{}{
		"id": id.String(),
		"firstName": firstName,
		"lastName": lastName,
		"email": email,
		"address": address,
	}

	// Audit log
	s.auditLogger("update", "account", "system", oldValue, newValue)

	return nil
}

// DeleteAccount deletes an account
func (s *Service) DeleteAccount(id uuid.UUID) error {
	// Synthetic data deletion
	oldValue := map[string]interface{}{
		"id": id.String(),
		"firstName": "John",
		"lastName": "Doe",
		"email": "john.doe@example.com",
		"address": "123 Main St",
		"created_at": time.Now().UnixNano(),
	}

	// Audit log
	s.auditLogger("delete", "account", "system", oldValue, nil)

	return nil
}