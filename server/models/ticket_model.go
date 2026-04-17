package models

import (
	"time"

	"gorm.io/gorm"
)

type TicketModel struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"type:varchar(100);not null" json:"name"` // VD: Vé Người lớn, Vé Trẻ em
	Price       float64        `gorm:"not null" json:"price"`
	TicketType  string         `gorm:"type:varchar(50)" json:"ticket_type"` // adult, child, VIP
	Status      string         `gorm:"type:varchar(20);default:'Active'" json:"status"` // Active, Deprecated
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}
