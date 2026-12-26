package payment

import "errors"

// MockPaymentProvider implements a configurable payment processor
// Success/failure can be toggled via constructor
// Charge returns true on success, false on failure, and error on invalid amounts
// Amount is in integer cents (no floats)
//
// Invalid amounts (negative) return error
//
//go:generate mockgen -destination=mock_payment_provider.go -package=payment PaymentProvider

type MockPaymentProvider struct {
	success bool
}

func NewMockPaymentProvider(success bool) *MockPaymentProvider {
	return &MockPaymentProvider{success: success}
}

func (m *MockPaymentProvider) Charge(amount int) (bool, error) {
	if amount < 0 {
		return false, errors.New("negative amount not allowed")
	}
	
	if m.success {
		return true, nil
	}
	
	return false, errors.New("payment failed")
}