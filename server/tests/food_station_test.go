package tests

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"buffet-platform/controllers"
	"buffet-platform/datasources"
	"buffet-platform/middleware"
	"buffet-platform/models"
	"buffet-platform/utils"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

// setupStationRouter builds a test router with RBAC matching production main.go.
func setupStationRouter(stationCtrl *controllers.FoodStationController, menuCtrl *controllers.MenuController) *gin.Engine {
	r := gin.Default()
	api := r.Group("")
	api.Use(middleware.AuthMiddleware())
	{
		api.GET("/stations", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), stationCtrl.GetAll)
		api.POST("/stations", middleware.RequireRole("MANAGER", "CHIEF"), stationCtrl.Create)
		api.PUT("/stations/:id", middleware.RequireRole("MANAGER", "CHIEF"), stationCtrl.Update)
		api.DELETE("/stations/:id", middleware.RequireRole("MANAGER", "CHIEF"), stationCtrl.Delete)
		api.GET("/stations/:id/dishes", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), stationCtrl.GetDishesByStation)
		api.POST("/stations/:id/dishes", middleware.RequireRole("MANAGER", "CHIEF"), stationCtrl.AssignDish)
		api.DELETE("/stations/:id/dishes/:dishId", middleware.RequireRole("MANAGER", "CHIEF"), stationCtrl.RemoveDish)
		api.GET("/menus", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), menuCtrl.GetAll)
	}
	return r
}

// tokenFor generates a signed JWT for a given role.
func tokenFor(role string) string {
	token, _ := utils.GenerateToken("testuser", role)
	return "Bearer " + token
}

// setupStationTestEnv migrates the test DB and returns ready-to-use datasources + controllers.
func setupStationTestEnv(t *testing.T) (*controllers.FoodStationController, *controllers.MenuController, *datasources.FoodStationDatasource) {
	t.Helper()
	db := setupTestDB()
	err := db.AutoMigrate(
		&models.MenuModel{},
		&models.FoodStationModel{},
		&models.StationDishModel{},
	)
	if err != nil {
		t.Fatalf("AutoMigrate failed: %v", err)
	}

	stationDS := datasources.NewFoodStationDatasource(db)
	menuDS := datasources.NewMenuDatasource(db)
	return controllers.NewFoodStationController(stationDS),
		controllers.NewMenuController(menuDS),
		stationDS
}

// --- Station CRUD ---

func TestCreateStation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, _ := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	body, _ := json.Marshal(map[string]string{
		"name":     "Quầy Hải sản",
		"location": "Khu A",
		"status":   "Active",
	})
	req, _ := http.NewRequest("POST", "/stations", bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("MANAGER"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusCreated, w.Code, "body: %s", w.Body.String())

	var resp models.FoodStationModel
	json.Unmarshal(w.Body.Bytes(), &resp)
	assert.Equal(t, "Quầy Hải sản", resp.Name)
	assert.Equal(t, "Active", resp.Status)
}

func TestGetAllStations(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	// Seed one station directly via datasource
	stationDS.CreateStation(&models.FoodStationModel{Name: "Quầy Tráng miệng", Status: "Active"})

	req, _ := http.NewRequest("GET", "/stations", nil)
	req.Header.Set("Authorization", tokenFor("STAFF"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	var stations []models.FoodStationModel
	json.Unmarshal(w.Body.Bytes(), &stations)
	assert.GreaterOrEqual(t, len(stations), 1)
}

func TestUpdateStationStatus(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Quầy Đồ Nướng", Status: "Active"}
	stationDS.CreateStation(station)

	body, _ := json.Marshal(map[string]string{"name": "Quầy Đồ Nướng", "status": "Empty"})
	req, _ := http.NewRequest("PUT", fmt.Sprintf("/stations/%d", station.ID), bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("CHIEF"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code, "body: %s", w.Body.String())
	var resp models.FoodStationModel
	json.Unmarshal(w.Body.Bytes(), &resp)
	assert.Equal(t, "Empty", resp.Status)
}

func TestDeleteStation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Quầy Xóa Thử", Status: "Closed"}
	stationDS.CreateStation(station)

	req, _ := http.NewRequest("DELETE", fmt.Sprintf("/stations/%d", station.ID), nil)
	req.Header.Set("Authorization", tokenFor("MANAGER"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)

	// Verify it no longer appears in GetAll
	req2, _ := http.NewRequest("GET", "/stations", nil)
	req2.Header.Set("Authorization", tokenFor("MANAGER"))
	w2 := httptest.NewRecorder()
	r.ServeHTTP(w2, req2)
	var stations []models.FoodStationModel
	json.Unmarshal(w2.Body.Bytes(), &stations)
	for _, s := range stations {
		assert.NotEqual(t, station.ID, s.ID, "deleted station should not be returned")
	}
}

// --- Dish assignment ---

func TestAssignDish(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Quầy Gán Món", Status: "Active"}
	stationDS.CreateStation(station)

	// Create a menu item via the menu datasource
	db := setupTestDB()
	db.AutoMigrate(&models.MenuModel{})
	menuDS := datasources.NewMenuDatasource(db)
	menu := &models.MenuModel{Name: "Tôm hùm nướng", Category: "Hải sản"}
	menuDS.CreateMenu(menu)

	body, _ := json.Marshal(map[string]uint{"menu_id": menu.ID})
	req, _ := http.NewRequest("POST", fmt.Sprintf("/stations/%d/dishes", station.ID), bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("MANAGER"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code, "body: %s", w.Body.String())

	// Verify dish appears in GetDishesByStation
	req2, _ := http.NewRequest("GET", fmt.Sprintf("/stations/%d/dishes", station.ID), nil)
	req2.Header.Set("Authorization", tokenFor("STAFF"))
	w2 := httptest.NewRecorder()
	r.ServeHTTP(w2, req2)
	assert.Equal(t, http.StatusOK, w2.Code)
	var dishes []models.MenuModel
	json.Unmarshal(w2.Body.Bytes(), &dishes)
	assert.GreaterOrEqual(t, len(dishes), 1)
}

func TestAssignDishDuplicate(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Quầy Duplicate Test", Status: "Active"}
	stationDS.CreateStation(station)

	db := setupTestDB()
	db.AutoMigrate(&models.MenuModel{})
	menuDS := datasources.NewMenuDatasource(db)
	menu := &models.MenuModel{Name: "Cua rang muối", Category: "Hải sản"}
	menuDS.CreateMenu(menu)

	body, _ := json.Marshal(map[string]uint{"menu_id": menu.ID})

	// Assign twice — both should succeed without error
	for i := 0; i < 2; i++ {
		req, _ := http.NewRequest("POST", fmt.Sprintf("/stations/%d/dishes", station.ID), bytes.NewBuffer(body))
		req.Header.Set("Authorization", tokenFor("CHIEF"))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		assert.Equal(t, http.StatusOK, w.Code, "duplicate assign attempt %d failed: %s", i+1, w.Body.String())
	}
}

func TestRemoveDish(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Quầy Remove Test", Status: "Active"}
	stationDS.CreateStation(station)

	db := setupTestDB()
	db.AutoMigrate(&models.MenuModel{}, &models.StationDishModel{})
	menuDS := datasources.NewMenuDatasource(db)
	menu := &models.MenuModel{Name: "Sò điệp nướng", Category: "Hải sản"}
	menuDS.CreateMenu(menu)

	// Assign first
	stationDS.AssignDish(station.ID, menu.ID)

	// Now remove
	req, _ := http.NewRequest("DELETE", fmt.Sprintf("/stations/%d/dishes/%d", station.ID, menu.ID), nil)
	req.Header.Set("Authorization", tokenFor("MANAGER"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code, "body: %s", w.Body.String())
}

// --- Menu filter by shift/day ---

func TestGetMenusByShift(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := setupTestDB()
	db.AutoMigrate(&models.MenuModel{}, &models.FoodStationModel{}, &models.StationDishModel{})

	menuDS := datasources.NewMenuDatasource(db)
	menuDS.CreateMenu(&models.MenuModel{Name: "Phở bò", Category: "Soup", AvailableShift: "Lunch", AvailableDays: "Mon,Tue,Wed,Thu,Fri"})
	menuDS.CreateMenu(&models.MenuModel{Name: "Bò nướng", Category: "Thịt", AvailableShift: "Dinner", AvailableDays: "Mon,Tue,Wed,Thu,Fri,Sat,Sun"})
	menuDS.CreateMenu(&models.MenuModel{Name: "Salad", Category: "Rau củ", AvailableShift: "AllDay", AvailableDays: "Mon,Tue,Wed,Thu,Fri,Sat,Sun"})

	stationDS := datasources.NewFoodStationDatasource(db)
	stationCtrl := controllers.NewFoodStationController(stationDS)
	menuCtrl := controllers.NewMenuController(menuDS)
	r := setupStationRouter(stationCtrl, menuCtrl)

	req, _ := http.NewRequest("GET", "/menus?shift=Lunch", nil)
	req.Header.Set("Authorization", tokenFor("STAFF"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	var menus []models.MenuModel
	json.Unmarshal(w.Body.Bytes(), &menus)

	// Should include Lunch + AllDay items, NOT Dinner-only
	for _, m := range menus {
		assert.NotEqual(t, "Dinner", m.AvailableShift,
			"Dinner-only item '%s' should not appear in Lunch filter", m.Name)
	}
	// Salad (AllDay) and Phở (Lunch) must be present
	names := make([]string, 0, len(menus))
	for _, m := range menus {
		names = append(names, m.Name)
	}
	assert.Contains(t, names, "Phở bò")
	assert.Contains(t, names, "Salad")
}

func TestGetMenusByDay(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := setupTestDB()
	db.AutoMigrate(&models.MenuModel{}, &models.FoodStationModel{}, &models.StationDishModel{})

	menuDS := datasources.NewMenuDatasource(db)
	menuDS.CreateMenu(&models.MenuModel{Name: "Cua rang muối", Category: "Hải sản", AvailableShift: "AllDay", AvailableDays: "Fri,Sat,Sun"})
	menuDS.CreateMenu(&models.MenuModel{Name: "Cơm chiên", Category: "Cơm", AvailableShift: "AllDay", AvailableDays: "Mon,Tue,Wed,Thu,Fri,Sat,Sun"})

	stationDS := datasources.NewFoodStationDatasource(db)
	stationCtrl := controllers.NewFoodStationController(stationDS)
	menuCtrl := controllers.NewMenuController(menuDS)
	r := setupStationRouter(stationCtrl, menuCtrl)

	req, _ := http.NewRequest("GET", "/menus?day=Fri", nil)
	req.Header.Set("Authorization", tokenFor("COUNTER"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	var menus []models.MenuModel
	json.Unmarshal(w.Body.Bytes(), &menus)
	names := make([]string, 0, len(menus))
	for _, m := range menus {
		names = append(names, m.Name)
	}
	assert.Contains(t, names, "Cua rang muối")
	assert.Contains(t, names, "Cơm chiên")
}

// --- RBAC ---

func TestRBAC_StaffCannotCreateStation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, _ := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	body, _ := json.Marshal(map[string]string{"name": "Unauthorized Station"})
	req, _ := http.NewRequest("POST", "/stations", bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("STAFF"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusForbidden, w.Code)
}

func TestRBAC_CounterCannotDeleteStation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "Protected Station", Status: "Active"}
	stationDS.CreateStation(station)

	req, _ := http.NewRequest("DELETE", fmt.Sprintf("/stations/%d", station.ID), nil)
	req.Header.Set("Authorization", tokenFor("COUNTER"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusForbidden, w.Code)
}

func TestRBAC_ChiefCanCreateStation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, _ := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	body, _ := json.Marshal(map[string]string{"name": "Chief Station", "status": "Active"})
	req, _ := http.NewRequest("POST", "/stations", bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("CHIEF"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusCreated, w.Code, "CHIEF should be allowed to create stations. body: %s", w.Body.String())
}

func TestRBAC_StaffCannotAssignDish(t *testing.T) {
	gin.SetMode(gin.TestMode)
	stationCtrl, menuCtrl, stationDS := setupStationTestEnv(t)
	r := setupStationRouter(stationCtrl, menuCtrl)

	station := &models.FoodStationModel{Name: "RBAC Assign Test", Status: "Active"}
	stationDS.CreateStation(station)

	body, _ := json.Marshal(map[string]uint{"menu_id": 1})
	req, _ := http.NewRequest("POST", fmt.Sprintf("/stations/%d/dishes", station.ID), bytes.NewBuffer(body))
	req.Header.Set("Authorization", tokenFor("STAFF"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusForbidden, w.Code)
}
