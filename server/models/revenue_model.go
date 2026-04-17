package models

import (
	"time"

	"gorm.io/gorm"
)

type RevenueModel struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	ReportDate   time.Time      `gorm:"type:date;uniqueIndex;not null" json:"report_date"`
	TotalAmount  float64        `gorm:"not null;default:0" json:"total_amount"`
	TotalTickets int            `gorm:"not null;default:0" json:"total_tickets"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}
