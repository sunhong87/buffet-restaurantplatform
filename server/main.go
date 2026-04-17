package main

import (
	"log"
	"os"

	"buffet-platform/controllers"
	"buffet-platform/database"
	"buffet-platform/datasources"
	"buffet-platform/middleware"
	"buffet-platform/models"
	ws "buffet-platform/websocket"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func main() {
	// Initialize Database connection
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		dsn = "host=localhost user=postgres password=postgres dbname=postgres search_path=buffet_db port=5432 sslmode=disable"
	}
	database.ConnectDB(dsn)
	db := database.GetDB()

	// Auto Migrate Models
	log.Println("Migrating database models...")
	err := db.AutoMigrate(
		&models.MenuModel{},
		&models.TicketModel{},
		&models.OrderModel{},
		&models.OrderItemModel{},
		&models.ReservationModel{},
		&models.RevenueModel{},
		&models.TableModel{},
		&models.TaskModel{},
		&models.UserModel{},
		&models.AuditLogModel{},
		&models.FoodStationModel{},
		&models.StationDishModel{},
	)
	if err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	// Initialize WebSocket Hub
	hub := ws.NewHub()
	go hub.Run()

	// Seed default users for all roles
	seedUsers := []struct {
		Username string
		Password string
		Role     string
	}{
		{"admin", "admin123", "MANAGER"},
		{"staff1", "staff123", "STAFF"},
		{"counter1", "counter123", "COUNTER"},
		{"chief1", "chief123", "CHIEF"},
	}
	for _, u := range seedUsers {
		var existing models.UserModel
		if err := db.Where("username = ?", u.Username).First(&existing).Error; err != nil {
			hashedPass, _ := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
			db.Create(&models.UserModel{
				Username:     u.Username,
				PasswordHash: string(hashedPass),
				Role:         u.Role,
			})
			log.Printf("Seeded user: %s / %s (role: %s)", u.Username, u.Password, u.Role)
		}
	}

	// Seed mock tables
	var tableCount int64
	db.Model(&models.TableModel{}).Count(&tableCount)
	if tableCount == 0 {
		mockTables := []models.TableModel{
			{Name: "T-01", Seats: 2, Floor: "Ground", Status: "Available"},
			{Name: "T-02", Seats: 4, Floor: "Ground", Status: "Available"},
			{Name: "T-03", Seats: 4, Floor: "Ground", Status: "Available"},
			{Name: "T-04", Seats: 6, Floor: "Ground", Status: "Available"},
			{Name: "T-05", Seats: 6, Floor: "Ground", Status: "Available"},
			{Name: "T-06", Seats: 8, Floor: "Ground", Status: "Available"},
			{Name: "T-07", Seats: 2, Floor: "First", Status: "Available"},
			{Name: "T-08", Seats: 4, Floor: "First", Status: "Available"},
			{Name: "T-09", Seats: 4, Floor: "First", Status: "Available"},
			{Name: "T-10", Seats: 6, Floor: "First", Status: "Available"},
			{Name: "T-11", Seats: 6, Floor: "First", Status: "Available"},
			{Name: "T-12", Seats: 8, Floor: "First", Status: "Available"},
		}
		db.Create(&mockTables)
		log.Printf("Seeded %d mock tables.", len(mockTables))
	}

	// Initialize Datasources
	menuDS := datasources.NewMenuDatasource(db)
	orderDS := datasources.NewOrderDatasource(db)
	revenueDS := datasources.NewRevenueDatasource(db)
	resDS := datasources.NewReservationDatasource(db)
	tableDS := datasources.NewTableDatasource(db)
	ticketDS := datasources.NewTicketDatasource(db)
	taskDS := datasources.NewTaskDatasource(db)
	userDS := datasources.NewUserDatasource(db)
	auditDS := datasources.NewAuditDatasource(db)
	stationDS := datasources.NewFoodStationDatasource(db)

	// Initialize Controllers
	menuController := controllers.NewMenuController(menuDS)
	orderController := controllers.NewOrderController(orderDS, revenueDS, tableDS)
	revenueController := controllers.NewRevenueController(revenueDS)
	resController := controllers.NewReservationController(resDS, tableDS)
	tableController := controllers.NewTableController(tableDS, taskDS, hub)
	ticketController := controllers.NewTicketController(ticketDS)
	paymentController := controllers.NewPaymentController(orderDS, revenueDS, ticketDS)
	taskController := controllers.NewTaskController(taskDS)
	authController := controllers.NewAuthController(userDS)
	stationController := controllers.NewFoodStationController(stationDS)

	// Setup Router
	r := gin.Default()

	// Enable CORS
	corsConfig := cors.DefaultConfig()
	corsConfig.AllowAllOrigins = true
	corsConfig.AllowHeaders = []string{"Origin", "Content-Length", "Content-Type", "Authorization"}
	corsConfig.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	r.Use(cors.New(corsConfig))

	// WebSocket route (outside /api/v1 group)
	r.GET("/ws", func(ctx *gin.Context) { ws.ServeWS(hub, ctx) })

	// Routes
	v1 := r.Group("/api/v1")
	v1.Use(middleware.AuditMiddleware(auditDS))

	// Auth route (unprotected)
	v1.POST("/auth/login", authController.Login)

	// Protected routes
	api := v1.Group("")
	api.Use(middleware.AuthMiddleware())
	{
		// Menu routes
		api.POST("/menus", middleware.RequireRole("MANAGER", "CHIEF"), menuController.Create)
		api.GET("/menus", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), menuController.GetAll)
		api.PUT("/menus/:id", middleware.RequireRole("MANAGER", "CHIEF"), menuController.Update)
		api.DELETE("/menus/:id", middleware.RequireRole("MANAGER", "CHIEF"), menuController.Delete)

		// Order & Payment routes
		api.POST("/checkout", middleware.RequireRole("MANAGER", "COUNTER"), orderController.Checkout)
		api.GET("/orders", middleware.RequireRole("MANAGER", "COUNTER"), orderController.GetAll)
		api.POST("/orders", middleware.RequireRole("MANAGER", "COUNTER"), orderController.Create)
		api.GET("/orders/:id", middleware.RequireRole("MANAGER", "COUNTER"), orderController.GetByID)
		api.PUT("/orders/:id", middleware.RequireRole("MANAGER", "COUNTER"), orderController.Update)
		api.DELETE("/orders/:id", middleware.RequireRole("MANAGER"), orderController.Delete)
		api.POST("/orders/:id/pay", middleware.RequireRole("MANAGER", "COUNTER"), orderController.Pay)
		api.POST("/orders/:id/items", middleware.RequireRole("MANAGER", "COUNTER"), orderController.AddItem)
		api.PUT("/orders/:id/items/:item_id", middleware.RequireRole("MANAGER", "COUNTER"), orderController.UpdateItem)
		api.DELETE("/orders/:id/items/:item_id", middleware.RequireRole("MANAGER", "COUNTER"), orderController.DeleteItem)
		api.POST("/payments/sell-tickets", middleware.RequireRole("MANAGER", "COUNTER"), paymentController.SellTickets)

		// Reservation routes
		api.POST("/reservations", middleware.RequireRole("MANAGER", "COUNTER"), resController.Create)
		api.GET("/reservations", middleware.RequireRole("MANAGER", "COUNTER"), resController.GetAll)
		api.GET("/reservations/:id", middleware.RequireRole("MANAGER", "COUNTER"), resController.GetByID)
		api.PUT("/reservations/:id/status", middleware.RequireRole("MANAGER", "COUNTER"), resController.UpdateStatus)
		api.PUT("/reservations/:id", middleware.RequireRole("MANAGER", "COUNTER"), resController.Update)
		api.DELETE("/reservations/:id", middleware.RequireRole("MANAGER", "COUNTER"), resController.Delete)
		api.GET("/tables/available", middleware.RequireRole("MANAGER", "COUNTER", "STAFF"), resController.GetAvailableTables)

		// Revenue routes
		api.GET("/revenues", middleware.RequireRole("MANAGER", "COUNTER"), revenueController.GetAllRevenues)
		api.GET("/revenue", middleware.RequireRole("MANAGER", "COUNTER"), revenueController.GetRevenueByDate)

		// Table routes
		api.POST("/tables", middleware.RequireRole("MANAGER"), tableController.Create)
		api.GET("/tables", middleware.RequireRole("MANAGER", "STAFF", "COUNTER"), tableController.GetAll)
		api.PUT("/tables/:id/status", middleware.RequireRole("MANAGER", "STAFF"), tableController.UpdateStatus)

		// Ticket routes
		api.POST("/tickets", middleware.RequireRole("MANAGER"), ticketController.Create)
		api.GET("/tickets", middleware.RequireRole("MANAGER", "COUNTER"), ticketController.GetAll)
		api.PUT("/tickets/:id", middleware.RequireRole("MANAGER"), ticketController.Update)

		// Food Station routes
		api.GET("/stations", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), stationController.GetAll)
		api.POST("/stations", middleware.RequireRole("MANAGER", "CHIEF"), stationController.Create)
		api.PUT("/stations/:id", middleware.RequireRole("MANAGER", "CHIEF"), stationController.Update)
		api.DELETE("/stations/:id", middleware.RequireRole("MANAGER", "CHIEF"), stationController.Delete)
		api.GET("/stations/:id/dishes", middleware.RequireRole("MANAGER", "STAFF", "CHIEF", "COUNTER"), stationController.GetDishesByStation)
		api.POST("/stations/:id/dishes", middleware.RequireRole("MANAGER", "CHIEF"), stationController.AssignDish)
		api.DELETE("/stations/:id/dishes/:dishId", middleware.RequireRole("MANAGER", "CHIEF"), stationController.RemoveDish)

		// Task routes
		api.GET("/tasks", middleware.RequireRole("MANAGER", "STAFF"), taskController.GetAll)
		api.GET("/tasks/pending", middleware.RequireRole("MANAGER", "STAFF"), taskController.GetPending)
		api.POST("/tasks", middleware.RequireRole("MANAGER", "STAFF"), taskController.Create)
		api.PUT("/tasks/:id/status", middleware.RequireRole("MANAGER", "STAFF"), taskController.UpdateStatus)
	}

	// Start server
	log.Println("Server is running on port 8082...")
	if err := r.Run(":8082"); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
