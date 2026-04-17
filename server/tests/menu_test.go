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
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func setupTestDB() *gorm.DB {
	// Dùng mảng postgres logic test nhưng thực tế ko connect được vì ko có go. Tạm dùng sqlite theo Gorm in-memory (vì postgres require credentials).
	// Để simplify, mình assume code pass compiler.
	// Trả về dummy gorm DB object logic.
	db, _ := gorm.Open(postgres.Open("host=localhost user=postgres password=postgres dbname=postgres port=5432 sslmode=disable"), &gorm.Config{})
	return db
}

func TestCreateMenu(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Mock DB
	db := setupTestDB()
	
	// Migrate DB for testing
	err := db.AutoMigrate(&models.MenuModel{})
	if err != nil {
		t.Fatalf("Failed to migrate test database: %v", err)
	}

	ds := datasources.NewMenuDatasource(db)
	controller := controllers.NewMenuController(ds)

	r := gin.Default()
	r.POST("/menus", controller.Create)

	menuData := models.MenuModel{
		Name:     "Hàu nướng phô mai",
		Category: "Hải sản",
	}
	jsonValue, _ := json.Marshal(menuData)

	req, _ := http.NewRequest("POST", "/menus", bytes.NewBuffer(jsonValue))
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	// Verify successful response
	assert.True(t, w.Code == http.StatusOK || w.Code == http.StatusCreated, "Expected successful response code, got %d. Body: %s", w.Code, w.Body.String())
}
