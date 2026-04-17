package controllers

import (
	"net/http"
	"time"

	"buffet-platform/datasources"
	"github.com/gin-gonic/gin"
)

type RevenueController struct {
	RevenueDS *datasources.RevenueDatasource
}

func NewRevenueController(ds *datasources.RevenueDatasource) *RevenueController {
	return &RevenueController{RevenueDS: ds}
}

func (c *RevenueController) GetAllRevenues(ctx *gin.Context) {
	revenues, err := c.RevenueDS.GetAllRevenues()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch revenues"})
		return
	}

	ctx.JSON(http.StatusOK, revenues)
}

func (c *RevenueController) GetRevenueByDate(ctx *gin.Context) {
	dateStr := ctx.Query("date")
	if dateStr == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Date query parameter is required (YYYY-MM-DD)"})
		return
	}

	reportDate, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format, expected YYYY-MM-DD"})
		return
	}

	revenue, err := c.RevenueDS.GetRevenueByDate(reportDate)
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Revenue not found for date"})
		return
	}

	ctx.JSON(http.StatusOK, revenue)
}
