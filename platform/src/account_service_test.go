//go:build ignore

package account

testutil "github.com/yourorg/platform/testutil"

func TestCreateAccount(t *testing.T) {
	// Setup mock audit logger
	auditLog := testutil.NewMockAuditLogger()
	svc := NewService(auditLog.Log)

	// Test create
	acc, err := svc.CreateAccount("Alice", "Smith", "alice@example.com", "456 Oak St")
	testutil.AssertNoError(t, err)
	testutil.AssertNotNil(t, acc)

	// Verify audit log
	testutil.AssertAuditLog(t, auditLog, "create", "account", "system",
		map[string]interface{}{
			"id": acc.ID.String(),
			"firstName": "Alice",
			"lastName": "Smith",
			"email": "alice@example.com",
			"address": "456 Oak St",
			"created_at": acc.CreatedAt.UnixNano(),
		}, nil)
}

func TestGetAccount(t *testing.T) {
	// Setup mock audit logger
	auditLog := testutil.NewMockAuditLogger()
	svc := NewService(auditLog.Log)

	// Test get
	acc, err := svc.GetAccount(uuid.New())
	testutil.AssertNoError(t, err)
	testutil.AssertNotNil(t, acc)

	// Verify audit log
	testutil.AssertAuditLog(t, auditLog, "read", "account", "system",
		nil, map[string]interface{}{
			"id": acc.ID.String(),
			"firstName": "John",
			"lastName": "Doe",
			"email": "john.doe@example.com",
			"address": "123 Main St",
			"created_at": acc.CreatedAt.UnixNano(),
		})
}

func TestUpdateAccount(t *testing.T) {
	// Setup mock audit logger
	auditLog := testutil.NewMockAuditLogger()
	svc := NewService(auditLog.Log)

	// Test update
	err := svc.UpdateAccount(uuid.New(), "Bob", "Johnson", "bob.johnson@example.com", "789 Pine Rd")
	testutil.AssertNoError(t, err)

	// Verify audit log
	testutil.AssertAuditLog(t, auditLog, "update", "account", "system",
		map[string]interface{}{
			"id": acc.ID.String(),
			"firstName": "John",
			"lastName": "Doe",
			"email": "john.doe@example.com",
			"address": "123 Main St",
			"created_at": acc.CreatedAt.UnixNano(),
		}, map[string]interface{}{
			"id": acc.ID.String(),
			"firstName": "Bob",
			"lastName": "Johnson",
			"email": "bob.johnson@example.com",
			"address": "789 Pine Rd",
		})
}

func TestDeleteAccount(t *testing.T) {
	// Setup mock audit logger
	auditLog := testutil.NewMockAuditLogger()
	svc := NewService(auditLog.Log)

	// Test delete
	err := svc.DeleteAccount(uuid.New())
	testutil.AssertNoError(t, err)

	// Verify audit log
	testutil.AssertAuditLog(t, auditLog, "delete", "account", "system",
		map[string]interface{}{
			"id": acc.ID.String(),
			"firstName": "John",
			"lastName": "Doe",
			"email": "john.doe@example.com",
			"address": "123 Main St",
			"created_at": acc.CreatedAt.UnixNano(),
		}, nil)
}