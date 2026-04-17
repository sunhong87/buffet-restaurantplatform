package models

import "time"

type AuditLogModel struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	Action     string    `gorm:"not null" json:"action"`
	EntityName string    `gorm:"not null" json:"entity_name"`
	EntityID   string    `json:"entity_id"`
	Username   string    `gorm:"not null" json:"username"`
	CreatedAt  time.Time `json:"created_at"`
}
