package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type MenuController struct {
	MenuDS *datasources.MenuDatasource
}

func NewMenuController(ds *datasources.MenuDatasource) *MenuController {
	return &MenuController{MenuDS: ds}
}

func (c *MenuController) Create(ctx *gin.Context) {
	var menu models.MenuModel
	if err := ctx.ShouldBindJSON(&menu); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.MenuDS.CreateMenu(&menu); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create menu"})
		return
	}

	ctx.JSON(http.StatusCreated, menu)
}

func (c *MenuController) GetAll(ctx *gin.Context) {
	shift := ctx.Query("shift") // "Lunch" | "Dinner" | "AllDay" | ""
	day := ctx.Query("day")     // "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun" | ""

	var menus []models.MenuModel
	var err error

	if shift != "" || day != "" {
		menus, err = c.MenuDS.GetMenusByFilter(shift, day)
	} else {
		menus, err = c.MenuDS.GetAllMenus()
	}

	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch menus"})
		return
	}
	ctx.JSON(http.StatusOK, menus)
}

func (c *MenuController) Update(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	menu, err := c.MenuDS.GetMenuByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Menu not found"})
		return
	}

	if err := ctx.ShouldBindJSON(&menu); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.MenuDS.UpdateMenu(menu); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update menu"})
		return
	}

	ctx.JSON(http.StatusOK, menu)
}

func (c *MenuController) Delete(ctx *gin.Context) {
	idStr := ctx.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	if err := c.MenuDS.DeleteMenu(uint(id)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete menu"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Menu deleted successfully"})
}
