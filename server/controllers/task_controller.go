package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type TaskController struct {
	TaskDS *datasources.TaskDatasource
}

func NewTaskController(ds *datasources.TaskDatasource) *TaskController {
	return &TaskController{TaskDS: ds}
}

func (c *TaskController) GetAll(ctx *gin.Context) {
	tasks, err := c.TaskDS.GetAll()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tasks"})
		return
	}
	ctx.JSON(http.StatusOK, tasks)
}

func (c *TaskController) GetPending(ctx *gin.Context) {
	tasks, err := c.TaskDS.GetPending()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch pending tasks"})
		return
	}
	ctx.JSON(http.StatusOK, tasks)
}

func (c *TaskController) Create(ctx *gin.Context) {
	var req struct {
		TableID  *uint  `json:"table_id"`
		TaskType string `json:"task_type" binding:"required"`
		Notes    string `json:"notes"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	task := &models.TaskModel{
		TableID:  req.TableID,
		TaskType: req.TaskType,
		Notes:    req.Notes,
		Status:   "Pending",
	}
	if err := c.TaskDS.Create(task); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create task"})
		return
	}
	ctx.JSON(http.StatusCreated, task)
}

func (c *TaskController) UpdateStatus(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid task ID"})
		return
	}

	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.Status != "Pending" && req.Status != "Done" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status value"})
		return
	}

	if err := c.TaskDS.UpdateStatus(uint(id), req.Status); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task status"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Task status updated"})
}
