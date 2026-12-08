package com.ferrecastor.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ferrecastor.app.data.PayrollEntity
import com.ferrecastor.app.data.ProductEntity
import com.ferrecastor.app.data.UserAccountEntity

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MasterDashboardScreen(
    currentUser: UserAccountEntity,
    products: List<ProductEntity>,
    closedAccounts: List<UserAccountEntity>,
    activeEmployees: List<UserAccountEntity>,
    payrollRecords: List<PayrollEntity>,
    onCreateProduct: (ProductEntity) -> Unit,
    onUpdatePrice: (productId: Int, priceBase: Double, pricePres: Double) -> Unit,
    onAdjustStock: (productId: Int, mostrador: Int, deposito: Int) -> Unit,
    onPayPayroll: (recordId: Int) -> Unit,
    onCreatePayroll: (employee: UserAccountEntity, period: String, bonus: Double, deductions: Double) -> Unit,
    onPromoteClosedAccount: (accountId: Int, department: String, salary: Double) -> Unit,
    onLogout: () -> Unit
) {
    val isMaster = currentUser.role == "ADMIN"
    var selectedTab by remember { mutableIntStateOf(0) }

    val tabs = if (isMaster) {
        listOf("Publicado", "Nuevo", "Inventario", "Nómina", "Cuentas Cerradas")
    } else {
        listOf("Catálogo", "Inventario")
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("FerreCastor · ${currentUser.username}") },
                actions = {
                    TextButton(onClick = onLogout) {
                        Text("Salir")
                    }
                }
            )
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding)) {
            ScrollableTabRow(selectedTabIndex = selectedTab) {
                tabs.forEachIndexed { index, title ->
                    Tab(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        text = { Text(title) }
                    )
                }
            }

            when {
                selectedTab == 0 -> CatalogTab(
                    products = products,
                    canEditPrices = isMaster,
                    onUpdatePrice = onUpdatePrice
                )
                isMaster && selectedTab == 1 -> NewProductTab(onCreateProduct = {
                    onCreateProduct(it)
                    selectedTab = 0
                })
                (isMaster && selectedTab == 2) || (!isMaster && selectedTab == 1) -> InventoryTab(
                    products = products,
                    canAdjust = isMaster || currentUser.role == "EMPLEADO",
                    onAdjustStock = onAdjustStock
                )
                isMaster && selectedTab == 3 -> PayrollTab(
                    employees = activeEmployees,
                    records = payrollRecords,
                    onPay = onPayPayroll,
                    onCreate = onCreatePayroll
                )
                isMaster && selectedTab == 4 -> ClosedAccountsTab(
                    closedAccounts = closedAccounts,
                    onPromote = onPromoteClosedAccount
                )
            }
        }
    }
}

@Composable
private fun CatalogTab(
    products: List<ProductEntity>,
    canEditPrices: Boolean,
    onUpdatePrice: (Int, Double, Double) -> Unit
) {
    var editingId by remember { mutableStateOf<Int?>(null) }
    var draftBase by remember { mutableStateOf("") }
    var draftPres by remember { mutableStateOf("") }
    var bcvRateText by remember { mutableStateOf("54.80") }
    val bcvRate = bcvRateText.toDoubleOrNull() ?: 54.80

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            OutlinedTextField(
                value = bcvRateText,
                onValueChange = { bcvRateText = it },
                label = { Text("Tasa BCV (Bs. / USD)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }
        items(products, key = { it.id }) { p ->
            val baseBs = String.format("%.2f", p.priceBase * bcvRate)
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("${p.sku} · ${p.department}", style = MaterialTheme.typography.labelSmall)
                    Text(p.name, fontWeight = FontWeight.SemiBold)
                    Text("${p.brand} · ${p.specs}", style = MaterialTheme.typography.bodySmall)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("Base: $${p.priceBase} (Bs. $baseBs) / ${p.baseUnit} | Pres: $${p.pricePresentation} / ${p.presentationUnit}")

                    if (canEditPrices) {
                        if (editingId == p.id) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                                OutlinedTextField(
                                    value = draftBase,
                                    onValueChange = { draftBase = it },
                                    label = { Text("Base") },
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = draftPres,
                                    onValueChange = { draftPres = it },
                                    label = { Text("Pres.") },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Button(
                                onClick = {
                                    val b = draftBase.toDoubleOrNull() ?: p.priceBase
                                    val pr = draftPres.toDoubleOrNull() ?: p.pricePresentation
                                    onUpdatePrice(p.id, b, pr)
                                    editingId = null
                                },
                                modifier = Modifier.padding(top = 6.dp)
                            ) {
                                Text("Guardar precio")
                            }
                        } else {
                            TextButton(onClick = {
                                editingId = p.id
                                draftBase = p.priceBase.toString()
                                draftPres = p.pricePresentation.toString()
                            }) {
                                Text("Cambiar precio")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NewProductTab(onCreateProduct: (ProductEntity) -> Unit) {
    var sku by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    var brand by remember { mutableStateOf("") }
    var dept by remember { mutableStateOf("Herramientas") }
    var priceBase by remember { mutableStateOf("10.0") }
    var pricePres by remember { mutableStateOf("95.0") }
    var stockMostrador by remember { mutableStateOf("15") }
    var stockDeposito by remember { mutableStateOf("60") }

    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Publicar nuevo producto", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(value = sku, onValueChange = { sku = it }, label = { Text("SKU") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nombre") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = brand, onValueChange = { brand = it }, label = { Text("Marca") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = dept, onValueChange = { dept = it }, label = { Text("Departamento") }, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(value = priceBase, onValueChange = { priceBase = it }, label = { Text("Precio Base") }, modifier = Modifier.weight(1f))
            OutlinedTextField(value = pricePres, onValueChange = { pricePres = it }, label = { Text("Precio Pres.") }, modifier = Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(value = stockMostrador, onValueChange = { stockMostrador = it }, label = { Text("Mostrador") }, modifier = Modifier.weight(1f))
            OutlinedTextField(value = stockDeposito, onValueChange = { stockDeposito = it }, label = { Text("Depósito") }, modifier = Modifier.weight(1f))
        }
        Button(
            onClick = {
                if (sku.isNotBlank() && name.isNotBlank()) {
                    onCreateProduct(
                        ProductEntity(
                            sku = sku.uppercase(),
                            name = name,
                            brand = brand.ifBlank { "Genérico" },
                            department = dept,
                            specs = "Especificación estándar",
                            baseUnit = "Pieza",
                            presentationUnit = "Caja (10 pzas)",
                            conversionFactor = 10,
                            priceBase = priceBase.toDoubleOrNull() ?: 10.0,
                            pricePresentation = pricePres.toDoubleOrNull() ?: 95.0,
                            stockMostrador = stockMostrador.toIntOrNull() ?: 10,
                            stockDeposito = stockDeposito.toIntOrNull() ?: 40,
                            minStock = 15
                        )
                    )
                }
            },
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Publicar en la app")
        }
    }
}

@Composable
private fun InventoryTab(
    products: List<ProductEntity>,
    canAdjust: Boolean,
    onAdjustStock: (Int, Int, Int) -> Unit
) {
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(products, key = { it.id }) { p ->
            val total = p.stockMostrador + p.stockDeposito
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text("${p.sku} · ${p.name}", fontWeight = FontWeight.Medium)
                    Text("Mostrador: ${p.stockMostrador} | Depósito: ${p.stockDeposito} | Mínimo: ${p.minStock} ${p.baseUnit}")
                    if (total <= p.minStock) {
                        Text("Alerta: stock por debajo del mínimo", color = MaterialTheme.colorScheme.error)
                    }
                    if (canAdjust) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 6.dp)) {
                            OutlinedButton(onClick = { onAdjustStock(p.id, p.stockMostrador + 5, p.stockDeposito) }) {
                                Text("+5 Mostrador")
                            }
                            OutlinedButton(onClick = { onAdjustStock(p.id, p.stockMostrador, p.stockDeposito + 10) }) {
                                Text("+10 Depósito")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PayrollTab(
    employees: List<UserAccountEntity>,
    records: List<PayrollEntity>,
    onPay: (Int) -> Unit,
    onCreate: (UserAccountEntity, String, Double, Double) -> Unit
) {
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (employees.isNotEmpty()) {
            item {
                Button(onClick = { onCreate(employees.first(), "Quincena 2 · Dic 2026", 40.0, 20.0) }) {
                    Text("Generar pago rápido (${employees.first().fullName})")
                }
            }
        }
        items(records, key = { it.id }) { rec ->
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text(rec.employeeName, fontWeight = FontWeight.SemiBold)
                    Text("${rec.roleTitle} · ${rec.period}")
                    Text("Neto: $${rec.netPay} · Estado: ${rec.status}")
                    if (rec.status == "PENDIENTE") {
                        Button(onClick = { onPay(rec.id) }, modifier = Modifier.padding(top = 6.dp)) {
                            Text("Registrar pago")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ClosedAccountsTab(
    closedAccounts: List<UserAccountEntity>,
    onPromote: (Int, String, Double) -> Unit
) {
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items(closedAccounts, key = { it.id }) { acc ->
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("${acc.fullName} (@${acc.username})", fontWeight = FontWeight.SemiBold)
                    Text("${acc.email} · Cerrada: ${acc.closedAt ?: "N/D"}")
                    Text("Motivo: ${acc.closedReason ?: "Sin detalle"}")
                    Spacer(modifier = Modifier.height(8.dp))
                    Button(onClick = { onPromote(acc.id, "Mostrador Técnico", 680.0) }) {
                        Text("Volver empleado y dar acceso")
                    }
                }
            }
        }
    }
}
