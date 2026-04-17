package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"buffet-platform/controllers"
	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestCheckoutOrder(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Mock DB
	db := setupTestDB()
	
	// Migrate DB for testing
	err := db.AutoMigrate(&models.OrderModel{}, &models.OrderItemModel{}, &models.TicketModel{}, &models.RevenueModel{})
	if err != nil {
		t.Fatalf("Failed to migrate test database: %v", err)
	}

	ds := datasources.NewOrderDatasource(db)
	revenueDS := datasources.NewRevenueDatasource(db)
	tableDS := datasources.NewTableDatasource(db)
	controller := controllers.NewOrderController(ds, revenueDS, tableDS)

	r := gin.Default()
	r.POST("/checkout", controller.Checkout)

	checkoutData := map[string]interface{}{
		"table_id":       1,
		"total_amount":   599000,
		"payment_method": "credit_card",
	}
	jsonValue, _ := json.Marshal(checkoutData)

	req, _ := http.NewRequest("POST", "/checkout", bytes.NewBuffer(jsonValue))
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)
    
	assert.True(t, w.Code == http.StatusOK || w.Code == http.StatusCreated, "Expected successful response code, got %d. Body: %s", w.Code, w.Body.String())
}
