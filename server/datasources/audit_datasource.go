package datasources

import (
	"buffet-platform/models"
	"gorm.io/gorm"
)

type AuditDatasource struct {
	DB *gorm.DB
}

func NewAuditDatasource(db *gorm.DB) *AuditDatasource {
	return &AuditDatasource{DB: db}
}

func (ds *AuditDatasource) LogEvent(username, action, entityName, entityID string) error {
	auditLog := &models.AuditLogModel{
		Action:     action,
		EntityName: entityName,
		EntityID:   entityID,
		Username:   username,
	}
	return ds.DB.Create(auditLog).Error
}
