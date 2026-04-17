package datasources

import (
	"buffet-platform/models"
	"gorm.io/gorm"
)

type OrderDatasource struct {
	DB *gorm.DB
}

func NewOrderDatasource(db *gorm.DB) *OrderDatasource {
	return &OrderDatasource{DB: db}
}

func (ds *OrderDatasource) CreateOrder(order *models.OrderModel) error {
	return ds.DB.Create(order).Error
}

// GetAllOrders returns all orders. Optionally filter by status.
func (ds *OrderDatasource) GetAllOrders(status string) ([]models.OrderModel, error) {
	var orders []models.OrderModel
	query := ds.DB.Preload("Items.Ticket")
	if status != "" {
		query = query.Where("status = ?", status)
	}
	err := query.Find(&orders).Error
	return orders, err
}

func (ds *OrderDatasource) GetOrderByID(id uint) (*models.OrderModel, error) {
	var order models.OrderModel
	err := ds.DB.Preload("Items.Ticket").First(&order, id).Error
	return &order, err
}

func (ds *OrderDatasource) UpdateOrder(order *models.OrderModel) error {
	return ds.DB.Save(order).Error
}

func (ds *OrderDatasource) DeleteOrder(id uint) error {
	// also remove associated items
	if err := ds.DB.Where("order_id = ?", id).Delete(&models.OrderItemModel{}).Error; err != nil {
		return err
	}
	return ds.DB.Delete(&models.OrderModel{}, id).Error
}

func (ds *OrderDatasource) UpdateOrderStatus(id uint, status string) error {
	return ds.DB.Model(&models.OrderModel{}).Where("id = ?", id).Update("status", status).Error
}

// RecalculateTotal sums all order items and persists the updated total_amount.
func (ds *OrderDatasource) RecalculateTotal(orderID uint) error {
	var items []models.OrderItemModel
	if err := ds.DB.Where("order_id = ?", orderID).Find(&items).Error; err != nil {
		return err
	}
	total := 0.0
	for _, item := range items {
		total += item.Subtotal
	}
	return ds.DB.Model(&models.OrderModel{}).Where("id = ?", orderID).Update("total_amount", total).Error
}

// AddOrderItem adds a ticket line to an order and recalculates total.
func (ds *OrderDatasource) AddOrderItem(item *models.OrderItemModel) error {
	if err := ds.DB.Create(item).Error; err != nil {
		return err
	}
	return ds.RecalculateTotal(item.OrderID)
}

// UpdateOrderItem updates a line item quantity/subtotal and recalculates total.
func (ds *OrderDatasource) UpdateOrderItem(item *models.OrderItemModel) error {
	if err := ds.DB.Save(item).Error; err != nil {
		return err
	}
	return ds.RecalculateTotal(item.OrderID)
}

// DeleteOrderItem removes a line item and recalculates total.
func (ds *OrderDatasource) DeleteOrderItem(itemID uint) error {
	var item models.OrderItemModel
	if err := ds.DB.First(&item, itemID).Error; err != nil {
		return err
	}
	orderID := item.OrderID
	if err := ds.DB.Delete(&item).Error; err != nil {
		return err
	}
	return ds.RecalculateTotal(orderID)
}
