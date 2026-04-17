package controllers

import (
	"net/http"
	"strconv"

	"buffet-platform/datasources"
	"buffet-platform/models"

	"github.com/gin-gonic/gin"
)

type ReservationController struct {
	ReservationDS *datasources.ReservationDatasource
	TableDS       *datasources.TableDatasource
}

func NewReservationController(ds *datasources.ReservationDatasource, tableDS *datasources.TableDatasource) *ReservationController {
	return &ReservationController{ReservationDS: ds, TableDS: tableDS}
}

func (c *ReservationController) Create(ctx *gin.Context) {
	var reservation models.ReservationModel

	if err := ctx.ShouldBindJSON(&reservation); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate table availability if table_id supplied
	if reservation.TableID != nil {
		if err := c.verifyTableAvailable(*reservation.TableID); err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
	}

	if err := c.ReservationDS.CreateReservation(&reservation); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create reservation"})
		return
	}

	ctx.JSON(http.StatusCreated, reservation)
}

func (c *ReservationController) GetAll(ctx *gin.Context) {
	reservations, err := c.ReservationDS.GetAllReservations()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch reservations"})
		return
	}

	ctx.JSON(http.StatusOK, reservations)
}

func (c *ReservationController) UpdateStatus(ctx *gin.Context) {
	id := ctx.Param("id")
	var request struct {
		Status string `json:"status"`
	}
	if err := ctx.ShouldBindJSON(&request); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	// Find existing reservation to get its table_id
	var reservation models.ReservationModel
	if err := c.ReservationDS.DB.First(&reservation, id).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Reservation not found"})
		return
	}

	// Update reservation status
	if err := c.ReservationDS.DB.Model(&models.ReservationModel{}).Where("id = ?", id).Update("status", request.Status).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update status"})
		return
	}

	// Synchronize linked table status
	if reservation.TableID != nil {
		tableStatus := c.tableStatusForReservation(request.Status)
		if tableStatus != "" {
			_ = c.TableDS.UpdateTableStatus(*reservation.TableID, tableStatus)
		}
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Status updated successfully"})
}

func (c *ReservationController) Update(ctx *gin.Context) {
	id := ctx.Param("id")
	var reservation models.ReservationModel

	if err := ctx.ShouldBindJSON(&reservation); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// If changing table, verify it's available
	if reservation.TableID != nil {
		if err := c.verifyTableAvailable(*reservation.TableID); err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
	}

	if err := c.ReservationDS.DB.Model(&models.ReservationModel{}).Where("id = ?", id).Updates(&reservation).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update reservation"})
		return
	}

	// Sync table status based on the new reservation status
	if reservation.TableID != nil && reservation.Status != "" {
		tableStatus := c.tableStatusForReservation(reservation.Status)
		if tableStatus != "" {
			_ = c.TableDS.UpdateTableStatus(*reservation.TableID, tableStatus)
		}
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Reservation updated successfully", "reservation": reservation})
}

func (c *ReservationController) Delete(ctx *gin.Context) {
	id := ctx.Param("id")

	// Find reservation before deleting to restore table
	var reservation models.ReservationModel
	if err := c.ReservationDS.DB.First(&reservation, id).Error; err == nil {
		if reservation.TableID != nil {
			_ = c.TableDS.UpdateTableStatus(*reservation.TableID, "Available")
		}
	}

	if err := c.ReservationDS.DB.Where("id = ?", id).Delete(&models.ReservationModel{}).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete reservation"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Reservation deleted successfully"})
}

// GetAvailableTables – returns only Available tables (used by frontend when creating/editing a reservation)
func (c *ReservationController) GetAvailableTables(ctx *gin.Context) {
	tables, err := c.TableDS.GetAvailableTables()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch available tables"})
		return
	}
	ctx.JSON(http.StatusOK, tables)
}

// --- helpers ---

func (c *ReservationController) verifyTableAvailable(tableID uint) error {
	tables, err := c.TableDS.GetAvailableTables()
	if err != nil {
		return err
	}
	for _, t := range tables {
		if t.ID == tableID {
			return nil
		}
	}
	return &tableNotAvailableError{tableID}
}

func (c *ReservationController) tableStatusForReservation(reservationStatus string) string {
	switch reservationStatus {
	case "Arrived":
		return "Occupied"
	case "Pending", "Confirmed", "Cancelled":
		return "Available"
	}
	return ""
}

type tableNotAvailableError struct{ id uint }

func (e *tableNotAvailableError) Error() string {
	return "selected table is not available"
}

// GetByID fetches a single reservation by id.
func (c *ReservationController) GetByID(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}
	var reservation models.ReservationModel
	if err := c.ReservationDS.DB.First(&reservation, id).Error; err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "Reservation not found"})
		return
	}
	ctx.JSON(http.StatusOK, reservation)
}
