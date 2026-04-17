package datasources

import (
	"buffet-platform/models"

	"gorm.io/gorm"
)

type FoodStationDatasource struct {
	DB *gorm.DB
}

func NewFoodStationDatasource(db *gorm.DB) *FoodStationDatasource {
	return &FoodStationDatasource{DB: db}
}

func (ds *FoodStationDatasource) CreateStation(s *models.FoodStationModel) error {
	return ds.DB.Create(s).Error
}

func (ds *FoodStationDatasource) GetAllStations() ([]models.FoodStationModel, error) {
	var stations []models.FoodStationModel
	err := ds.DB.Find(&stations).Error
	return stations, err
}

type StationWithCount struct {
	models.FoodStationModel
	DishCount int `json:"dishCount" gorm:"column:dish_count"`
}

func (ds *FoodStationDatasource) GetAllStationsWithCount() ([]StationWithCount, error) {
	var results []StationWithCount
	err := ds.DB.Table("food_station_models").
		Select("food_station_models.*, (SELECT count(*) FROM station_dish_models WHERE station_dish_models.station_id = food_station_models.id) as dish_count").
		Where("food_station_models.deleted_at IS NULL").
		Find(&results).Error
	return results, err
}

func (ds *FoodStationDatasource) GetStationByID(id uint) (*models.FoodStationModel, error) {
	var station models.FoodStationModel
	err := ds.DB.First(&station, id).Error
	return &station, err
}

func (ds *FoodStationDatasource) UpdateStation(s *models.FoodStationModel) error {
	return ds.DB.Save(s).Error
}

func (ds *FoodStationDatasource) DeleteStation(id uint) error {
	return ds.DB.Delete(&models.FoodStationModel{}, id).Error
}

func (ds *FoodStationDatasource) UpdateStationStatus(id uint, status string) error {
	return ds.DB.Model(&models.FoodStationModel{}).Where("id = ?", id).Update("status", status).Error
}

func (ds *FoodStationDatasource) AssignDish(stationID, menuID uint) error {
	// Check for existing assignment to avoid duplicate
	var existing models.StationDishModel
	err := ds.DB.Where("station_id = ? AND menu_id = ?", stationID, menuID).First(&existing).Error
	if err == nil {
		// Already assigned — treat as success
		return nil
	}
	assignment := models.StationDishModel{
		StationID: stationID,
		MenuID:    menuID,
	}
	return ds.DB.Create(&assignment).Error
}

func (ds *FoodStationDatasource) RemoveDish(stationID, menuID uint) error {
	return ds.DB.Where("station_id = ? AND menu_id = ?", stationID, menuID).
		Delete(&models.StationDishModel{}).Error
}

func (ds *FoodStationDatasource) GetDishesByStation(stationID uint) ([]models.MenuModel, error) {
	var menus []models.MenuModel
	err := ds.DB.
		Joins("JOIN station_dish_models ON station_dish_models.menu_id = menu_models.id").
		Where("station_dish_models.station_id = ? AND menu_models.deleted_at IS NULL", stationID).
		Find(&menus).Error
	return menus, err
}
