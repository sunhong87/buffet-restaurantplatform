package models

import (
	"time"

	"gorm.io/gorm"
)

type MenuModel struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"type:varchar(255);not null" json:"name"`
	Description string         `gorm:"type:text" json:"description"`
	Category    string         `gorm:"type:varchar(100)" json:"category"`
	IsAvailable    bool           `gorm:"default:true" json:"is_available"`
	AvailableShift string         `gorm:"type:varchar(50);default:'AllDay'" json:"available_shift"` // AllDay | Lunch | Dinner
	AvailableDays  string         `gorm:"type:varchar(100);default:'Mon,Tue,Wed,Thu,Fri,Sat,Sun'" json:"available_days"` // comma-separated
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}
