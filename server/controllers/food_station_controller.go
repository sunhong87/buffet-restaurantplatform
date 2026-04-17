package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type FoodStationController struct {
	StationDS *datasources.FoodStationDatasource
}

func NewFoodStationController(ds *datasources.FoodStationDatasource) *FoodStationController {
	return &FoodStationController{StationDS: ds}
}

func (c *FoodStationController) GetAll(ctx *gin.Context) {
	stations, err := c.StationDS.GetAllStationsWithCount()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch stations"})
		return
	}
	ctx.JSON(http.StatusOK, stations)
}

func (c *FoodStationController) Create(ctx *gin.Context) {
	var station models.FoodStationModel
	if err := ctx.ShouldBindJSON(&station); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	validStatuses := map[string]bool{"Active": true, "Empty": true, "Closed": true}
	if station.Status != "" && !validStatuses[station.Status] {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status value. Must be Active, Empty, or Closed"})
		return
	}
	if station.Status == "" {
		station.Status = "Active"
	}

	if err := c.StationDS.CreateStation(&station); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create station"})
		return
	}
	ctx.JSON(http.StatusCreated, station)
}

func (c *FoodStationController) Update(ctx *gin.Context) {
	id, err := parseID(ctx, "id")
	if err != nil {
		return
	}

	station, err := c.StationDS.GetStationByID(uint(id))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
		return
	}

	if err := ctx.ShouldBindJSON(station); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	validStatuses := map[string]bool{"Active": true, "Empty": true, "Closed": true}
	if station.Status != "" && !validStatuses[station.Status] {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status value. Must be Active, Empty, or Closed"})
		return
	}

	if err := c.StationDS.UpdateStation(station); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update station"})
		return
	}
	ctx.JSON(http.StatusOK, station)
}

func (c *FoodStationController) Delete(ctx *gin.Context) {
	id, err := parseID(ctx, "id")
	if err != nil {
		return
	}

	if _, err := c.StationDS.GetStationByID(uint(id)); err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
		return
	}

	if err := c.StationDS.DeleteStation(uint(id)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete station"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Station deleted successfully"})
}

func (c *FoodStationController) GetDishesByStation(ctx *gin.Context) {
	id, err := parseID(ctx, "id")
	if err != nil {
		return
	}

	if _, err := c.StationDS.GetStationByID(uint(id)); err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
		return
	}

	menus, err := c.StationDS.GetDishesByStation(uint(id))
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch dishes for station"})
		return
	}
	ctx.JSON(http.StatusOK, menus)
}

func (c *FoodStationController) AssignDish(ctx *gin.Context) {
	stationID, err := parseID(ctx, "id")
	if err != nil {
		return
	}

	if _, err := c.StationDS.GetStationByID(uint(stationID)); err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
		return
	}

	var body struct {
		MenuID uint `json:"menu_id" binding:"required"`
	}
	if err := ctx.ShouldBindJSON(&body); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := c.StationDS.AssignDish(uint(stationID), body.MenuID); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to assign dish to station"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Dish assigned successfully"})
}

func (c *FoodStationController) RemoveDish(ctx *gin.Context) {
	stationID, err := parseID(ctx, "id")
	if err != nil {
		return
	}
	dishID, err := parseID(ctx, "dishId")
	if err != nil {
		return
	}

	if err := c.StationDS.RemoveDish(uint(stationID), uint(dishID)); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to remove dish from station"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "Dish removed successfully"})
}

// parseID is a helper to parse a uint path param, writing 400 on error.
func parseID(ctx *gin.Context, param string) (int, error) {
	idStr := ctx.Param(param)
	id, err := strconv.Atoi(idStr)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid " + param})
		return 0, err
	}
	return id, nil
}
