package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type OrderController struct {
	OrderDS   *datasources.OrderDatasource
	RevenueDS *datasources.RevenueDatasource
	TableDS   *datasources.TableDatasource
}

func NewOrderController(orderDS *datasources.OrderDatasource, revenueDS *datasources.RevenueDatasource, tableDS *datasources.TableDatasource) *OrderController {
	return &OrderController{OrderDS: orderDS, RevenueDS: revenueDS, TableDS: tableDS}
}

// Checkout – legacy quick payment endpoint  kept for backward compat.
func (c *OrderController) Checkout(ctx *gin.Context) {
	var req struct {
		TableID       *uint   `json:"table_id"`
		TotalAmount   float64 `json:"total_amount"`
		PaymentMethod string  `json:"payment_method"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	order := models.OrderModel{
		TableID:       req.TableID,
		TotalAmount:   req.TotalAmount,
		PaymentMethod: req.PaymentMethod,
		Status:        "Completed",
	}
	if err := c.OrderDS.CreateOrder(&order); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process payment"})
		return
	}
	if c.RevenueDS != nil {
		_ = c.RevenueDS.UpdateOrAddRevenue(order.OrderDate, order.TotalAmount, 0)
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Payment successful", "order": order})
}

// GetAll – list orders, optionally filtered by ?status=Pending
func (c *OrderController) GetAll(ctx *gin.Context) {
	status := ctx.Query("status")
	orders, err := c.OrderDS.GetAllOrders(status)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch orders"})
		return
	}
	ctx.JSON(http.StatusOK, orders)
}

// GetByID – fetch a single order with its items
func (c *OrderController) GetByID(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}
	order, err := c.OrderDS.GetOrderByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	ctx.JSON(http.StatusOK, order)
}

// Create – create a new empty order (Pending, total 0)
func (c *OrderController) Create(ctx *gin.Context) {
	var req struct {
		TableID       *uint  `json:"table_id"`
		PaymentMethod string `json:"payment_method"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// If a table is provided, verify it is Available
	if req.TableID != nil {
		tables, err := c.TableDS.GetAvailableTables()
		if err != nil {
			ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Could not verify table availability"})
			return
		}
		found := false
		for _, t := range tables {
			if t.ID == *req.TableID {
				found = true
				break
			}
		}
		if !found {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": "Selected table is not available"})
			return
		}
	}

	order := models.OrderModel{
		TableID:       req.TableID,
		PaymentMethod: req.PaymentMethod,
		TotalAmount:   0,
		Status:        "Pending",
	}
	if err := c.OrderDS.CreateOrder(&order); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order"})
		return
	}
	ctx.JSON(http.StatusCreated, order)
}

// Update – update order fields (table, payment method)
func (c *OrderController) Update(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}
	order, err := c.OrderDS.GetOrderByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}

	var req struct {
		TableID       *uint  `json:"table_id"`
		PaymentMethod string `json:"payment_method"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	order.TableID = req.TableID
	if req.PaymentMethod != "" {
		order.PaymentMethod = req.PaymentMethod
	}
	if err := c.OrderDS.UpdateOrder(order); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update order"})
		return
	}
	ctx.JSON(http.StatusOK, order)
}

// Delete – remove an order and its items; Completed orders cannot be deleted
func (c *OrderController) Delete(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}
	// Guard: fetch order first to check status
	order, err := c.OrderDS.GetOrderByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	if order.Status == "Completed" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete a completed order"})
		return
	}
	if err := c.OrderDS.DeleteOrder(uint(id)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete order"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Order deleted"})
}

// Pay – finalize a pending order (checkout)
func (c *OrderController) Pay(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}
	var req struct {
		PaymentMethod string `json:"payment_method" binding:"required"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	order, err := c.OrderDS.GetOrderByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	order.PaymentMethod = req.PaymentMethod
	order.Status = "Completed"
	if err := c.OrderDS.UpdateOrder(order); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete payment"})
		return
	}
	// Record revenue
	if c.RevenueDS != nil {
		totalTickets := 0
		for _, item := range order.Items {
			totalTickets += item.Quantity
		}
		_ = c.RevenueDS.UpdateOrAddRevenue(order.OrderDate, order.TotalAmount, totalTickets)
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Payment successful", "order": order})
}

// AddItem – add a ticket line item to an order
func (c *OrderController) AddItem(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid order ID"})
		return
	}
	var req struct {
		TicketID uint `json:"ticket_id" binding:"required"`
		Quantity int  `json:"quantity" binding:"required,min=1"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Look up ticket price
	var ticket models.TicketModel
	if err := c.OrderDS.DB.First(&ticket, req.TicketID).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Ticket not found"})
		return
	}

	item := models.OrderItemModel{
		OrderID:  uint(id),
		TicketID: req.TicketID,
		Quantity: req.Quantity,
		Subtotal: ticket.Price * float64(req.Quantity),
	}
	if err := c.OrderDS.AddOrderItem(&item); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add item"})
		return
	}
	ctx.JSON(http.StatusCreated, item)
}

// UpdateItem – update quantity of an order line item
func (c *OrderController) UpdateItem(ctx *gin.Context) {
	itemID, err := strconv.Atoi(ctx.Param("item_id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid item ID"})
		return
	}
	var req struct {
		Quantity int `json:"quantity" binding:"required,min=1"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var item models.OrderItemModel
	if err := c.OrderDS.DB.Preload("Ticket").First(&item, itemID).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}
	item.Quantity = req.Quantity
	item.Subtotal = item.Ticket.Price * float64(req.Quantity)

	if err := c.OrderDS.UpdateOrderItem(&item); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update item"})
		return
	}
	ctx.JSON(http.StatusOK, item)
}

// DeleteItem – remove a ticket line from an order
func (c *OrderController) DeleteItem(ctx *gin.Context) {
	itemID, err := strconv.Atoi(ctx.Param("item_id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid item ID"})
		return
	}
	if err := c.OrderDS.DeleteOrderItem(uint(itemID)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete item"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Item removed"})
}
