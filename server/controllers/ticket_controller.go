package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type TicketController struct {
	TicketDS *datasources.TicketDatasource
}

func NewTicketController(ds *datasources.TicketDatasource) *TicketController {
	return &TicketController{TicketDS: ds}
}

func (c *TicketController) Create(ctx *gin.Context) {
	var ticket models.TicketModel
	if err := ctx.ShouldBindJSON(&ticket); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.TicketDS.CreateTicket(&ticket); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create ticket"})
		return
	}

	ctx.JSON(http.StatusCreated, ticket)
}

func (c *TicketController) GetAll(ctx *gin.Context) {
	tickets, err := c.TicketDS.GetAllTickets()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tickets"})
		return
	}
	ctx.JSON(http.StatusOK, tickets)
}

func (c *TicketController) Update(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	ticket, err := c.TicketDS.GetTicketByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Ticket not found"})
		return
	}

	if err := ctx.ShouldBindJSON(&ticket); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.TicketDS.UpdateTicket(ticket); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update ticket"})
		return
	}

	ctx.JSON(http.StatusOK, ticket)
}
