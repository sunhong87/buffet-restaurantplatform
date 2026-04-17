package models

import (
	"time"

	"gorm.io/gorm"
)

type TableModel struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"type:varchar(50);not null" json:"name"`
	Seats     int            `gorm:"not null" json:"seats"`
	Floor     string         `gorm:"type:varchar(50)" json:"floor"`
	Status    string         `gorm:"type:varchar(50);default:'Available'" json:"status"` // Available, Occupied, Needs_Cleaning
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}
