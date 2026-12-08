package com.ferrecastor.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.lifecycle.lifecycleScope
import com.ferrecastor.app.data.FerreCastorDatabase
import com.ferrecastor.app.data.PayrollEntity
import com.ferrecastor.app.data.UserAccountEntity
import com.ferrecastor.app.security.PasswordHasher
import com.ferrecastor.app.ui.LoginScreen
import com.ferrecastor.app.ui.MasterDashboardScreen
import kotlinx.coroutines.launch
import java.time.LocalDate

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val db = FerreCastorDatabase.getInstance(applicationContext)

        lifecycleScope.launch {
            FerreCastorDatabase.seedIfEmpty(db)
        }

        setContent {
            MaterialTheme {
                Surface {
                    val scope = rememberCoroutineScope()
                    var currentUser by remember { mutableStateOf<UserAccountEntity?>(null) }
                    var loginError by remember { mutableStateOf<String?>(null) }
                    var loginNotice by remember { mutableStateOf<String?>(null) }

                    val products by db.productDao().observeAll().collectAsState(initial = emptyList())
                    val closedAccounts by db.userAccountDao().observeClosedAccounts().collectAsState(initial = emptyList())
                    val activeEmployees by db.userAccountDao().observeActiveEmployees().collectAsState(initial = emptyList())
                    val payroll by db.payrollDao().observeAll().collectAsState(initial = emptyList())

                    val activeUser = currentUser
                    if (activeUser == null) {
                        LoginScreen(
                            errorMessage = loginError,
                            noticeMessage = loginNotice,
                            onLogin = { username, password ->
                                scope.launch {
                                    loginError = null
                                    loginNotice = null
                                    val found = db.userAccountDao().findByUsername(username.trim())
                                    if (found == null || !PasswordHasher.verify(password, found.passwordHash)) {
                                        loginError = "Credenciales inválidas."
                                    } else if (found.status == "CERRADA") {
                                        loginError = "Esta cuenta está cerrada y sin acceso al sistema."
                                    } else {
                                        currentUser = found
                                    }
                                }
                            },
                            onRegister = { fullName, username, email, phone, password ->
                                scope.launch {
                                    loginError = null
                                    val clean = username.trim()
                                    if (clean.isBlank() || password.isBlank() || fullName.isBlank()) {
                                        loginError = "Completa los campos obligatorios."
                                        return@launch
                                    }
                                    if (db.userAccountDao().findByUsername(clean) != null) {
                                        loginError = "El usuario ya existe."
                                        return@launch
                                    }
                                    db.userAccountDao().insert(
                                        UserAccountEntity(
                                            username = clean,
                                            passwordHash = PasswordHasher.createSaltedHash(password),
                                            fullName = fullName.trim(),
                                            email = email.trim(),
                                            phone = phone.trim(),
                                            role = "CLIENTE",
                                            status = "ACTIVA"
                                        )
                                    )
                                    loginNotice = "Cuenta registrada. Inicia sesión."
                                }
                            }
                        )
                    } else {
                        MasterDashboardScreen(
                            currentUser = activeUser,
                            products = products,
                            closedAccounts = closedAccounts,
                            activeEmployees = activeEmployees,
                            payrollRecords = payroll,
                            onCreateProduct = { product ->
                                scope.launch { db.productDao().insert(product) }
                            },
                            onUpdatePrice = { id, base, pres ->
                                scope.launch { db.productDao().updatePrices(id, base, pres) }
                            },
                            onAdjustStock = { id, mostrador, deposito ->
                                scope.launch { db.productDao().updateStock(id, mostrador, deposito) }
                            },
                            onPayPayroll = { id ->
                                scope.launch { db.payrollDao().markAsPaid(id, LocalDate.now().toString()) }
                            },
                            onCreatePayroll = { emp, period, bonus, deductions ->
                                scope.launch {
                                    db.payrollDao().insert(
                                        PayrollEntity(
                                            employeeId = emp.id,
                                            employeeName = emp.fullName,
                                            roleTitle = emp.department ?: "Empleado",
                                            period = period,
                                            baseSalary = emp.baseSalary,
                                            bonuses = bonus,
                                            deductions = deductions,
                                            netPay = emp.baseSalary + bonus - deductions,
                                            status = "PAGADO",
                                            paidAt = LocalDate.now().toString()
                                        )
                                    )
                                }
                            },
                            onPromoteClosedAccount = { accountId, dept, salary ->
                                scope.launch {
                                    db.userAccountDao().promoteClosedAccountToEmployee(accountId, dept, salary)
                                }
                            },
                            onLogout = { currentUser = null }
                        )
                    }
                }
            }
        }
    }
}
