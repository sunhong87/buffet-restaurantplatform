package datasources

import (
	"buffet-platform/models"

	"gorm.io/gorm"
)

type TaskDatasource struct {
	DB *gorm.DB
}

func NewTaskDatasource(db *gorm.DB) *TaskDatasource {
	return &TaskDatasource{DB: db}
}

func (ds *TaskDatasource) GetAll() ([]models.TaskModel, error) {
	var tasks []models.TaskModel
	if err := ds.DB.Preload("Table").Find(&tasks).Error; err != nil {
		return nil, err
	}
	return tasks, nil
}

func (ds *TaskDatasource) GetPending() ([]models.TaskModel, error) {
	var tasks []models.TaskModel
	if err := ds.DB.Preload("Table").Where("status = ?", "Pending").Find(&tasks).Error; err != nil {
		return nil, err
	}
	return tasks, nil
}

func (ds *TaskDatasource) Create(task *models.TaskModel) error {
	return ds.DB.Create(task).Error
}

func (ds *TaskDatasource) UpdateStatus(id uint, status string) error {
	return ds.DB.Model(&models.TaskModel{}).Where("id = ?", id).Update("status", status).Error
}

func (ds *TaskDatasource) HasPendingForTable(tableID uint) (bool, error) {
	var count int64
	if err := ds.DB.Model(&models.TaskModel{}).
		Where("table_id = ? AND status = ?", tableID, "Pending").
		Count(&count).Error; err != nil {
		return false, err
	}
	return count > 0, nil
}
