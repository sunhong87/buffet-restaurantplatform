package models

import "time"

type StationDishModel struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	StationID uint      `gorm:"not null;index;uniqueIndex:idx_station_menu" json:"station_id"`
	MenuID    uint      `gorm:"not null;index;uniqueIndex:idx_station_menu" json:"menu_id"`
	CreatedAt time.Time `json:"created_at"`
}
