package datasources

import (
	"buffet-platform/models"

	"gorm.io/gorm"
)

type ReservationDatasource struct {
	DB *gorm.DB
}

func NewReservationDatasource(db *gorm.DB) *ReservationDatasource {
	return &ReservationDatasource{DB: db}
}

func (ds *ReservationDatasource) CreateReservation(reservation *models.ReservationModel) error {
	return ds.DB.Create(reservation).Error
}

func (ds *ReservationDatasource) GetAllReservations() ([]models.ReservationModel, error) {
	var reservations []models.ReservationModel
	if err := ds.DB.Find(&reservations).Error; err != nil {
		return nil, err
	}
	return reservations, nil
}

func (ds *ReservationDatasource) UpdateStatus(id uint, status string) error {
	return ds.DB.Model(&models.ReservationModel{}).Where("id = ?", id).Update("status", status).Error
}

func (ds *ReservationDatasource) UpdateReservation(id uint, reservation *models.ReservationModel) error {
	return ds.DB.Model(&models.ReservationModel{}).Where("id = ?", id).Updates(reservation).Error
}

func (ds *ReservationDatasource) DeleteReservation(id uint) error {
	return ds.DB.Delete(&models.ReservationModel{}, id).Error
}
