package datasources

import (
	"buffet-platform/models"
	"log"

	"gorm.io/gorm"
)

type TableDatasource struct {
	DB *gorm.DB
}

func NewTableDatasource(db *gorm.DB) *TableDatasource {
	return &TableDatasource{DB: db}
}

func (ds *TableDatasource) CreateTable(table *models.TableModel) error {
	return ds.DB.Create(table).Error
}

func (ds *TableDatasource) GetAllTables() ([]models.TableModel, error) {
	var tables []models.TableModel
	if err := ds.DB.Find(&tables).Error; err != nil {
		return nil, err
	}
	log.Println("tables", tables)
	return tables, nil
}

func (ds *TableDatasource) UpdateTableStatus(id uint, status string) error {
	return ds.DB.Model(&models.TableModel{}).Where("id = ?", id).Update("status", status).Error
}

func (ds *TableDatasource) GetAvailableTables() ([]models.TableModel, error) {
	var tables []models.TableModel
	if err := ds.DB.Where("status = ?", "Available").Find(&tables).Error; err != nil {
		return nil, err
	}
	return tables, nil
}

