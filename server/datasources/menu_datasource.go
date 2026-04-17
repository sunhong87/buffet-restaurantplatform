package datasources

import (
	"buffet-platform/models"
	"gorm.io/gorm"
)

type MenuDatasource struct {
	DB *gorm.DB
}

func NewMenuDatasource(db *gorm.DB) *MenuDatasource {
	return &MenuDatasource{DB: db}
}

func (ds *MenuDatasource) CreateMenu(menu *models.MenuModel) error {
	return ds.DB.Create(menu).Error
}

func (ds *MenuDatasource) GetAllMenus() ([]models.MenuModel, error) {
	var menus []models.MenuModel
	err := ds.DB.Find(&menus).Error
	return menus, err
}

func (ds *MenuDatasource) GetMenuByID(id uint) (*models.MenuModel, error) {
	var menu models.MenuModel
	err := ds.DB.First(&menu, id).Error
	return &menu, err
}

func (ds *MenuDatasource) UpdateMenu(menu *models.MenuModel) error {
	return ds.DB.Save(menu).Error
}

func (ds *MenuDatasource) DeleteMenu(id uint) error {
	return ds.DB.Delete(&models.MenuModel{}, id).Error
}

// GetMenusByFilter returns menus filtered by shift and/or day.
// Pass empty string to skip a filter.
func (ds *MenuDatasource) GetMenusByFilter(shift, day string) ([]models.MenuModel, error) {
	var menus []models.MenuModel
	query := ds.DB.Where("deleted_at IS NULL")
	if shift != "" && shift != "AllDay" {
		query = query.Where("available_shift = ? OR available_shift = 'AllDay'", shift)
	}
	if day != "" {
		query = query.Where("available_days LIKE ?", "%"+day+"%")
	}
	err := query.Find(&menus).Error
	return menus, err
}
