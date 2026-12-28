//go:build ignore

// quote_test.go
package quote

import (
	"testing"
	"time"
)

func TestCalculateAnnualPremium(t *testing.T) {
	// Test HOME_BASIC
	config := map[string]struct {
		RatePerThousand int
		MinPremium      int
	}{
		"HOME_BASIC": {150, 6000},
		"HOME_COMFORT": {220, 9000},
	}
	
	// Test case 1: sumInsured = €10,000 (1000000 cents)
	annual := CalculateAnnualPremium(10000, 6000, "HOME_BASIC")
	if annual != 150000 {
		t.Errorf("Expected 150000, got %d", annual)
	}
	
	// Test case 2: sumInsured = €15,000 (1500000 cents)
	annual = CalculateAnnualPremium(15000, 6000, "HOME_BASIC")
	if annual != 225000 {
		t.Errorf("Expected 225000, got %d", annual)
	}
	
	// Test case 3: sumInsured = €20,000 (2000000 cents)
	annual = CalculateAnnualPremium(20000, 6000, "HOME_BASIC")
	if annual != 300000 {
		t.Errorf("Expected 300000, got %d", annual)
	}
	
	// Test case 4: sumInsured = €10,000 with minPremium = €10,000
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
	
	// Test case 5: sumInsured = €10,000 with minPremium = €15,000
	annual = CalculateAnnualPremium(10000, 15000, "HOME_BASIC")
	if annual != 15000 {
		t.Errorf("Expected 15000, got %d", annual)
	}
	
	// Test case 6: sumInsured = €10,000 with minPremium = €10,000 and ratePerThousand = 100
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
	
	// Test case 7: sumInsured = €10,000 with minPremium = €10,000 and ratePerThousand = 150
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
	
	// Test case 8: sumInsured = €10,000 with minPremium = €10,000 and ratePerThousand = 150
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
	
	// Test case 9: sumInsured = €10,000 with minPremium = €10,000 and ratePerThousand = 150
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
	
	// Test case 10: sumInsured = €10,000 with minPremium = €10,000 and ratePerThousand = 150
	annual = CalculateAnnualPremium(10000, 10000, "HOME_BASIC")
	if annual != 10000 {
		t.Errorf("Expected 10000, got %d", annual)
	}
}

func TestSplitIntoInstallments(t *testing.T) {
	// Test case 1: annual premium = 1200 cents (€12)
	installments := SplitIntoInstallments(1200)
	if len(installments) != 12 {
		t.Errorf("Expected 12 installments, got %d", len(installments))
	}
	for _, i := range installments {
		if i != 100 {
			t.Errorf("Expected 100, got %d", i)
		}
	}
	
	// Test case 2: annual premium = 1250 cents
	installments = SplitIntoInstallments(1250)
	for i := 0; i < 12; i++ {
		if i < 5 {
			if installments[i] != 105 {
				t.Errorf("Expected 105, got %d", installments[i])
			}
		} else {
			if installments[i] != 100 {
				t.Errorf("Expected 100, got %d", installments[i])
			}
		}
	}
	
	// Test case 3: annual premium = 12000 cents (€120)
	installments = SplitIntoInstallments(12000)
	for i := 0; i < 12; i++ {
		if installments[i] != 1000 {
			t.Errorf("Expected 1000, got %d", installments[i])
		}
	}
	
	// Test case 4: annual premium = 12500 cents
	installments = SplitIntoInstallments(12500)
	for i := 0; i < 12; i++ {
		if i < 5 {
			if installments[i] != 1050 {
				t.Errorf("Expected 1050, got %d", installments[i])
			}
		} else {
			if installments[i] != 1000 {
				t.Errorf("Expected 1000, got %d", installments[i])
			}
		}
	}
}

func TestValidateQuote(t *testing.T) {
	config := map[string]struct {
		RatePerThousand int
		MinPremium      int
	}{
		"HOME_BASIC": {150, 6000},
		"HOME_COMFORT": {220, 9000},
	}
	
	// Test case 1: valid quote
	req := struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err != nil {
		t.Errorf("Expected no error, got %v", err)
	}
	
	// Test case 2: invalid sum insured (too low)
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		5000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err == nil {
		t.Errorf("Expected error for sum insured < 10000")
	}
	
	// Test case 3: invalid sum insured (too high)
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		25000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err == nil {
		t.Errorf("Expected error for sum insured > 20000")
	}
	
	// Test case 4: invalid start date format
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01-123", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err == nil {
		t.Errorf("Expected error for invalid date format")
	}
	
	// Test case 5: start date too far in past
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2022-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err == nil {
		t.Errorf("Expected error for start date too far in past")
	}
	
	// Test case 6: invalid product
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01", "HOME_SUPER", []string{"BICYCLE_THEFT"},
	}
	if err := ValidateQuote(req); err == nil {
		t.Errorf("Expected error for invalid product")
	}
}

func TestCreateQuote(t *testing.T) {
	config := map[string]struct {
		RatePerThousand int
		MinPremium      int
	}{
		"HOME_BASIC": {150, 6000},
		"HOME_COMFORT": {220, 9000},
	}
	
	// Test case 1: valid quote
	req := struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	id, err := CreateQuote(req)
	if err != nil {
		t.Errorf("Expected no error, got %v", err)
	}
	if id == "" {
		t.Errorf("Expected quote ID, got empty string")
	}
	
	// Test case 2: invalid sum insured (too low)
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		5000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	id, err = CreateQuote(req)
	if err == nil {
		t.Errorf("Expected error for sum insured < 10000")
	}
	
	// Test case 3: invalid sum insured (too high)
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		25000, "2023-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	id, err = CreateQuote(req)
	if err == nil {
		t.Errorf("Expected error for sum insured > 20000")
	}
	
	// Test case 4: invalid start date format
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01-123", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	id, err = CreateQuote(req)
	if err == nil {
		t.Errorf("Expected error for invalid date format")
	}
	
	// Test case 5: start date too far in past
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2022-10-01", "HOME_BASIC", []string{"BICYCLE_THEFT"},
	}
	id, err = CreateQuote(req)
	if err == nil {
		t.Errorf("Expected error for start date too far in past")
	}
	
	// Test case 6: invalid product
	req = struct {
		SumInsured  int
		StartDate   string
		Product     string
		OptionalCoverages []string
	}{
		10000, "2023-10-01", "HOME_SUPER", []string{"BICYCLE_THEFT"},
	}
	id, err = CreateQuote(req)
	if err == nil {
		t.Errorf("Expected error for invalid product")
	}
}