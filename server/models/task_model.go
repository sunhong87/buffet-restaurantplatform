package models

import (
	"time"

	"gorm.io/gorm"
)

type TaskModel struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	TableID   *uint          `gorm:"index" json:"table_id"`
	Table     *TableModel    `gorm:"foreignKey:TableID" json:"table,omitempty"`
	TaskType  string         `gorm:"type:varchar(50);not null" json:"task_type"` // Clean_Table, Refill_Food
	Status    string         `gorm:"type:varchar(50);default:'Pending'" json:"status"` // Pending, Done
	Notes     string         `gorm:"type:text" json:"notes"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}
