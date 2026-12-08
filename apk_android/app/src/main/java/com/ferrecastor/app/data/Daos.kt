package com.ferrecastor.app.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ProductDao {
    @Query("SELECT * FROM products ORDER BY id DESC")
    fun observeAll(): Flow<List<ProductEntity>>

    @Query("SELECT * FROM products WHERE published = 1 ORDER BY id DESC")
    fun observePublished(): Flow<List<ProductEntity>>

    @Query("SELECT COUNT(*) FROM products")
    suspend fun countProducts(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<ProductEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(item: ProductEntity)

    @Query("UPDATE products SET priceBase = :priceBase, pricePresentation = :pricePres WHERE id = :productId")
    suspend fun updatePrices(productId: Int, priceBase: Double, pricePres: Double)

    @Query("UPDATE products SET stockMostrador = :mostrador, stockDeposito = :deposito WHERE id = :productId")
    suspend fun updateStock(productId: Int, mostrador: Int, deposito: Int)

    @Query("UPDATE products SET published = :published WHERE id = :productId")
    suspend fun setPublished(productId: Int, published: Boolean)
}

@Dao
interface UserAccountDao {
    @Query("SELECT * FROM user_accounts WHERE LOWER(username) = LOWER(:username) LIMIT 1")
    suspend fun findByUsername(username: String): UserAccountEntity?

    @Query("SELECT * FROM user_accounts WHERE status = 'CERRADA' ORDER BY id DESC")
    fun observeClosedAccounts(): Flow<List<UserAccountEntity>>

    @Query("SELECT * FROM user_accounts WHERE role = 'EMPLEADO' AND status = 'ACTIVA' ORDER BY fullName ASC")
    fun observeActiveEmployees(): Flow<List<UserAccountEntity>>

    @Query("SELECT COUNT(*) FROM user_accounts")
    suspend fun countAccounts(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(accounts: List<UserAccountEntity>)

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(account: UserAccountEntity)

    @Query(
        "UPDATE user_accounts SET status = 'ACTIVA', role = 'EMPLEADO', department = :department, " +
            "baseSalary = :baseSalary, closedReason = NULL, closedAt = NULL WHERE id = :accountId"
    )
    suspend fun promoteClosedAccountToEmployee(accountId: Int, department: String, baseSalary: Double)

    @Query("UPDATE user_accounts SET status = 'CERRADA', closedReason = :reason, closedAt = :closedAt WHERE id = :accountId")
    suspend fun closeAccount(accountId: Int, reason: String, closedAt: String)
}

@Dao
interface PayrollDao {
    @Query("SELECT * FROM payroll_records ORDER BY id DESC")
    fun observeAll(): Flow<List<PayrollEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: PayrollEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<PayrollEntity>)

    @Query("UPDATE payroll_records SET status = 'PAGADO', paidAt = :paidAt WHERE id = :recordId")
    suspend fun markAsPaid(recordId: Int, paidAt: String)
}
