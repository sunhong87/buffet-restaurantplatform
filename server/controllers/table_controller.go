package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"
	ws "buffet-platform/websocket"

	"github.com/gin-gonic/gin"
)

type TableController struct {
	TableDS *datasources.TableDatasource
	TaskDS  *datasources.TaskDatasource
	Hub     *ws.Hub
}

func NewTableController(tableDS *datasources.TableDatasource, taskDS *datasources.TaskDatasource, hub *ws.Hub) *TableController {
	return &TableController{TableDS: tableDS, TaskDS: taskDS, Hub: hub}
}

func (c *TableController) Create(ctx *gin.Context) {
	var table models.TableModel

	if err := ctx.ShouldBindJSON(&table); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.TableDS.CreateTable(&table); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create table"})
		return
	}

	ctx.JSON(http.StatusCreated, table)
}

func (c *TableController) GetAll(ctx *gin.Context) {
	tables, err := c.TableDS.GetAllTables()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tables"})
		return
	}

	ctx.JSON(http.StatusOK, tables)
}

func (c *TableController) UpdateStatus(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid table ID"})
		return
	}
	tableID := uint(id)

	var request struct {
		Status string `json:"status"`
	}
	if err := ctx.ShouldBindJSON(&request); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	if err := c.TableDS.DB.Model(&models.TableModel{}).Where("id = ?", tableID).Update("status", request.Status).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update table status"})
		return
	}

	// Auto-create a Clean_Table task when a table is marked dirty (avoid duplicates)
	if request.Status == "Needs_Cleaning" && c.TaskDS != nil {
		hasPending, err := c.TaskDS.HasPendingForTable(tableID)
		if err == nil && !hasPending {
			task := &models.TaskModel{
				TableID:  &tableID,
				TaskType: "Clean_Table",
				Status:   "Pending",
			}
			_ = c.TaskDS.Create(task)
		}
	}

	// Broadcast the status change to all WebSocket clients
	if c.Hub != nil {
		c.Hub.Broadcast <- ws.TableStatusEvent{TableID: tableID, Status: request.Status}
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Table status updated successfully"})
}
