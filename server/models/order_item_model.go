package models

import (
	"time"

	"gorm.io/gorm"
)

type OrderItemModel struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	OrderID   uint           `gorm:"not null;index" json:"order_id"`
	TicketID  uint           `gorm:"not null" json:"ticket_id"`
	Ticket    TicketModel    `gorm:"foreignKey:TicketID" json:"ticket"`
	Quantity  int            `gorm:"not null" json:"quantity"`
	Subtotal  float64        `gorm:"not null;default:0" json:"subtotal"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}
