package models

import (
	"time"

	"gorm.io/gorm"
)

type OrderModel struct {
	ID            uint            `gorm:"primaryKey" json:"id"`
	TableID       *uint           `json:"table_id"`                               // nullable — takeout orders have no table
	TotalAmount   float64         `gorm:"not null;default:0" json:"total_amount"` // recalculated from items
	PaymentMethod string          `gorm:"type:varchar(50)" json:"payment_method"` // cash, credit_card, qr_code
	Status        string          `gorm:"type:varchar(50);default:'Pending'" json:"status"` // Pending, Completed
	OrderDate     time.Time       `gorm:"autoCreateTime" json:"order_date"`
	Items         []OrderItemModel `gorm:"foreignKey:OrderID" json:"items"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
	DeletedAt     gorm.DeletedAt  `gorm:"index" json:"-"`
}
