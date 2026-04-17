package controllers

import (
	"fmt"
	"net/http"
	"time"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type PaymentController struct {
	OrderDS   *datasources.OrderDatasource
	RevenueDS *datasources.RevenueDatasource
	TicketDS  *datasources.TicketDatasource
}

func NewPaymentController(orderDS *datasources.OrderDatasource, revDS *datasources.RevenueDatasource, ticketDS *datasources.TicketDatasource) *PaymentController {
	return &PaymentController{
		OrderDS:   orderDS,
		RevenueDS: revDS,
		TicketDS:  ticketDS,
	}
}

type SellTicketItem struct {
	TicketID uint `json:"ticket_id"`
	Quantity int  `json:"quantity"`
}

type SellTicketsRequest struct {
	Tickets       []SellTicketItem `json:"tickets"`
	PaymentMethod string           `json:"payment_method"`
}

func (c *PaymentController) SellTickets(ctx *gin.Context) {
	var req SellTicketsRequest

	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	totalAmount := 0.0
	totalTickets := 0

	// Calculate prices and validate tickets
	for _, item := range req.Tickets {
		if item.Quantity <= 0 {
			continue
		}
		
		ticket, err := c.TicketDS.GetTicketByID(item.TicketID)
		if err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Ticket %d not found", item.TicketID)})
			return
		}

		totalAmount += ticket.Price * float64(item.Quantity)
		totalTickets += item.Quantity
	}

	if totalTickets == 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "No tickets provided to sell"})
		return
	}

	// Create an overarching order as the payment receipt
	order := models.OrderModel{
		TableID:       nil, // OTC (Over the counter) ticket sale without a table allocation.
		TotalAmount:   totalAmount,
		PaymentMethod: req.PaymentMethod,
		Status:        "Completed",
	}

	if err := c.OrderDS.CreateOrder(&order); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process payment"})
		return
	}

	// Add to daily revenue
	_ = c.RevenueDS.UpdateOrAddRevenue(time.Now(), totalAmount, totalTickets)

	ctx.JSON(http.StatusCreated, gin.H{
		"message":      "Payment successful, tickets sold",
		"order_id":     order.ID,
		"total_amount": totalAmount,
		"total_tickets": totalTickets,
		"order_date":   order.OrderDate,
	})
}
