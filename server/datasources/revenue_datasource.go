package datasources

import (
	"buffet-platform/models"
	"time"

	"gorm.io/gorm"
)

type RevenueDatasource struct {
	DB *gorm.DB
}

func NewRevenueDatasource(db *gorm.DB) *RevenueDatasource {
	return &RevenueDatasource{DB: db}
}

func (ds *RevenueDatasource) GetRevenueByDate(reportDate time.Time) (*models.RevenueModel, error) {
	var revenue models.RevenueModel
	// Truncate time to operate on just date
	dateOnly := reportDate.Truncate(24 * time.Hour)
	err := ds.DB.Where("report_date = ?", dateOnly).First(&revenue).Error
	if err != nil {
		return nil, err
	}
	return &revenue, nil
}

func (ds *RevenueDatasource) GetAllRevenues() ([]models.RevenueModel, error) {
	var revenues []models.RevenueModel
	if err := ds.DB.Order("report_date desc").Find(&revenues).Error; err != nil {
		return nil, err
	}
	return revenues, nil
}

// UpdateOrAddRevenue is called whenever a new order is made to update the daily revenue report
func (ds *RevenueDatasource) UpdateOrAddRevenue(reportDate time.Time, additionalAmount float64, additionalTickets int) error {
	dateOnly := reportDate.Truncate(24 * time.Hour)
	
	// Use transaction to ensure safe concurrent updates
	return ds.DB.Transaction(func(tx *gorm.DB) error {
		var revenue models.RevenueModel
		err := tx.Where("report_date = ?", dateOnly).First(&revenue).Error
		
		if err == gorm.ErrRecordNotFound {
			// Create new record for the day
			revenue = models.RevenueModel{
				ReportDate:   dateOnly,
				TotalAmount:  additionalAmount,
				TotalTickets: additionalTickets,
			}
			return tx.Create(&revenue).Error
		} else if err != nil {
			return err
		}

		// Update existing record
		revenue.TotalAmount += additionalAmount
		revenue.TotalTickets += additionalTickets
		return tx.Save(&revenue).Error
	})
}
