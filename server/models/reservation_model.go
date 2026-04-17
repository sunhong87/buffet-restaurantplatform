package models

import (
	"time"

	"gorm.io/gorm"
)

type ReservationModel struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	CustomerName string        `gorm:"type:varchar(100);not null" json:"customer_name"`
	Phone       string         `gorm:"type:varchar(20);not null" json:"phone"`
	NumAdults   int            `gorm:"not null" json:"num_adults"`
	NumChildren int            `gorm:"not null" json:"num_children"`
	CheckInTime time.Time      `gorm:"not null" json:"check_in_time"`
	TableID     *uint          `json:"table_id"` // Can be null if not yet assigned
	Status      string         `gorm:"type:varchar(50);default:'Pending'" json:"status"` // Pending, Confirmed, Arrived, Cancelled
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}
