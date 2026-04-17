package datasources

import (
	"buffet-platform/models"
	"gorm.io/gorm"
)

type TicketDatasource struct {
	DB *gorm.DB
}

func NewTicketDatasource(db *gorm.DB) *TicketDatasource {
	return &TicketDatasource{DB: db}
}

func (ds *TicketDatasource) CreateTicket(ticket *models.TicketModel) error {
	return ds.DB.Create(ticket).Error
}

func (ds *TicketDatasource) GetAllTickets() ([]models.TicketModel, error) {
	var tickets []models.TicketModel
	err := ds.DB.Find(&tickets).Error
	return tickets, err
}

func (ds *TicketDatasource) GetTicketByID(id uint) (*models.TicketModel, error) {
	var ticket models.TicketModel
	err := ds.DB.First(&ticket, id).Error
	return &ticket, err
}

func (ds *TicketDatasource) UpdateTicket(ticket *models.TicketModel) error {
	return ds.DB.Save(ticket).Error
}

func (ds *TicketDatasource) DeleteTicket(id uint) error {
	return ds.DB.Delete(&models.TicketModel{}, id).Error
}
