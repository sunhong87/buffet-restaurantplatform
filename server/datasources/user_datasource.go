package datasources

import (
	"buffet-platform/models"
	"gorm.io/gorm"
)

type UserDatasource struct {
	DB *gorm.DB
}

func NewUserDatasource(db *gorm.DB) *UserDatasource {
	return &UserDatasource{DB: db}
}

func (ds *UserDatasource) FindByUsername(username string) (*models.UserModel, error) {
	var user models.UserModel
	err := ds.DB.Where("username = ?", username).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (ds *UserDatasource) Create(user *models.UserModel) error {
	return ds.DB.Create(user).Error
}
