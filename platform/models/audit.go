package models

import (
	"time"

	"github.com/google/uuid"
)

// Audit represents a traceable factory action
// (agent/human, timestamp, inputs/outputs)
type Audit struct {
	ID        string
	UserID   string
	Action   string
	Timestamp time.Time
	Details  map[string]interface{}
	Status   string // e.g., "success", "failure", "manual"
}

// NewAudit creates a new audit record
func NewAudit(userID, action, status string, details map[string]interface{}) *Audit {
	return &Audit{
		ID:        uuid.New().String(),
		UserID:   userID,
		Action:   action,
		Timestamp: time.Now(),
		Details:  details,
		Status:   status,
	}
}

// AuditTrail is an in-memory store for demonstration
var AuditTrail []*Audit
