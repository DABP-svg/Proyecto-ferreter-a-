package com.ferrecastor.app.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "products")
data class ProductEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val sku: String,
    val name: String,
    val brand: String,
    val department: String,
    val specs: String,
    val baseUnit: String,
    val presentationUnit: String,
    val conversionFactor: Int,
    val priceBase: Double,
    val pricePresentation: Double,
    val stockMostrador: Int,
    val stockDeposito: Int,
    val minStock: Int,
    val published: Boolean = true
)

@Entity(tableName = "user_accounts")
data class UserAccountEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val username: String,
    val passwordHash: String,
    val fullName: String,
    val email: String,
    val phone: String,
    val role: String, // "ADMIN", "EMPLEADO", "CLIENTE"
    val status: String, // "ACTIVA", "CERRADA"
    val department: String? = null,
    val baseSalary: Double = 0.0,
    val closedReason: String? = null,
    val closedAt: String? = null
)

@Entity(tableName = "payroll_records")
data class PayrollEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val employeeId: Int,
    val employeeName: String,
    val roleTitle: String,
    val period: String,
    val baseSalary: Double,
    val bonuses: Double,
    val deductions: Double,
    val netPay: Double,
    val status: String, // "PAGADO", "PENDIENTE"
    val paidAt: String? = null
)
