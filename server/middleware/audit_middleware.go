package middleware

import (
	"buffet-platform/datasources"
	"strings"

	"github.com/gin-gonic/gin"
)

func AuditMiddleware(auditDS *datasources.AuditDatasource) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Only log write operations
		if c.Request.Method == "GET" || c.Request.Method == "OPTIONS" {
			c.Next()
			return
		}

		c.Next()

		// Only log successful operations
		if c.Writer.Status() >= 200 && c.Writer.Status() < 400 {
			username, exists := c.Get("username")
			userStr := "system"
			if exists {
				userStr, _ = username.(string)
			}

			// Examples:
			// /api/v1/orders/5/pay -> entity_name: orders, entity_id: 5
			// /api/v1/tables -> entity_name: tables, entity_id: ""
			path := c.Request.URL.Path
			parts := strings.Split(strings.TrimPrefix(path, "/api/v1/"), "/")

			if len(parts) == 0 || parts[0] == "" {
				return
			}

			entityName := parts[0]
			entityID := ""

			// Usually the second part is an ID unless it's a specific route like /auth/login
			if len(parts) > 1 && parts[1] != "" {
				entityID = parts[1]
			}

			// Skip auth login endpoint itself
			if entityName == "auth" {
				return
			}

			auditDS.LogEvent(userStr, c.Request.Method, entityName, entityID)
		}
	}
}
