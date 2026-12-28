package payment

// PaymentProvider defines the interface for mocked payment processing
// Success/failure is configurable via environment variables or test flags
// Charge returns true on success, false on failure, and error on invalid amounts
// Amount is in integer cents (no floats)
//
//go:generate mockgen -destination=mock_payment_provider.go -package=payment PaymentProvider

// PaymentProvider defines the interface for mocked payment processing
// Success/failure is configurable via environment variables or test flags
// Charge returns true on success, false on failure, and error on invalid amounts
// Amount is in integer cents (no floats)
//
//go:generate mockgen -destination=mock_payment_provider.go -package=payment PaymentProvider

type PaymentProvider interface {
	Charge(amount int) (bool, error)
}