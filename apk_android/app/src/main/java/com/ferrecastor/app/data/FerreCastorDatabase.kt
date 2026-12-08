package com.ferrecastor.app.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.ferrecastor.app.security.PasswordHasher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Database(
    entities = [ProductEntity::class, UserAccountEntity::class, PayrollEntity::class],
    version = 1,
    exportSchema = false
)
abstract class FerreCastorDatabase : RoomDatabase() {
    abstract fun productDao(): ProductDao
    abstract fun userAccountDao(): UserAccountDao
    abstract fun payrollDao(): PayrollDao

    companion object {
        @Volatile
        private var INSTANCE: FerreCastorDatabase? = null

        fun getInstance(context: Context): FerreCastorDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    FerreCastorDatabase::class.java,
                    "ferrecastor_local.db"
                ).build()
                INSTANCE = instance
                instance
            }
        }

        suspend fun seedIfEmpty(db: FerreCastorDatabase) = withContext(Dispatchers.IO) {
            if (db.productDao().countProducts() == 0) {
                db.productDao().insertAll(initialTwentyTwoProducts())
            }
            if (db.userAccountDao().countAccounts() == 0) {
                db.userAccountDao().insertAll(
                    listOf(
                        UserAccountEntity(
                            username = "admin",
                            passwordHash = PasswordHasher.createSaltedHash("admin"),
                            fullName = "Dirección General FerreCastor",
                            email = "gerencia@ferrecastor.local",
                            phone = "+57 300 100 0001",
                            role = "ADMIN",
                            status = "ACTIVA",
                            department = "Gerencia Maestro",
                            baseSalary = 0.0
                        ),
                        UserAccountEntity(
                            username = "carlos.mendez",
                            passwordHash = PasswordHasher.createSaltedHash("ferre2026"),
                            fullName = "Carlos Méndez",
                            email = "carlos.mendez@ferrecastor.local",
                            phone = "+57 300 220 1140",
                            role = "EMPLEADO",
                            status = "ACTIVA",
                            department = "Almacén Carga Pesada",
                            baseSalary = 680.0
                        ),
                        UserAccountEntity(
                            username = "lucia.vargas",
                            passwordHash = PasswordHasher.createSaltedHash("ferre2026"),
                            fullName = "Lucía Vargas",
                            email = "lucia.vargas@ferrecastor.local",
                            phone = "+57 301 482 3309",
                            role = "EMPLEADO",
                            status = "ACTIVA",
                            department = "Mostrador Técnico",
                            baseSalary = 720.0
                        ),
                        UserAccountEntity(
                            username = "obra.rojas",
                            passwordHash = PasswordHasher.createSaltedHash("cliente123"),
                            fullName = "Maestros Asociados Rojas",
                            email = "compras@obrasrojas.com",
                            phone = "+57 312 889 4412",
                            role = "CLIENTE",
                            status = "ACTIVA"
                        ),
                        UserAccountEntity(
                            username = "mateo.silva",
                            passwordHash = PasswordHasher.createSaltedHash("silva2026"),
                            fullName = "Mateo Silva Ríos",
                            email = "mateo.silva@correo.com",
                            phone = "+57 315 671 2033",
                            role = "CLIENTE",
                            status = "CERRADA",
                            closedReason = "Cuenta cerrada tras finalización de obra",
                            closedAt = "2026-10-14"
                        ),
                        UserAccountEntity(
                            username = "valeria.quintero",
                            passwordHash = PasswordHasher.createSaltedHash("valeria2026"),
                            fullName = "Valeria Quintero Mora",
                            email = "valeria.quintero@correo.com",
                            phone = "+57 318 904 5120",
                            role = "CLIENTE",
                            status = "CERRADA",
                            closedReason = "Baja temporal solicitada",
                            closedAt = "2026-11-03"
                        ),
                        UserAccountEntity(
                            username = "hector.paredes",
                            passwordHash = PasswordHasher.createSaltedHash("hector2026"),
                            fullName = "Héctor Paredes Luna",
                            email = "hector.paredes@correo.com",
                            phone = "+57 310 554 7811",
                            role = "EMPLEADO",
                            status = "CERRADA",
                            department = "Despacho QR",
                            baseSalary = 650.0,
                            closedReason = "Fin de contrato de temporada",
                            closedAt = "2026-11-22"
                        )
                    )
                )

                db.payrollDao().insertAll(
                    listOf(
                        PayrollEntity(
                            employeeId = 2,
                            employeeName = "Carlos Méndez",
                            roleTitle = "Almacén Carga Pesada",
                            period = "Quincena 1 · Dic 2026",
                            baseSalary = 680.0,
                            bonuses = 45.0,
                            deductions = 32.0,
                            netPay = 693.0,
                            status = "PAGADO",
                            paidAt = "2026-12-01"
                        ),
                        PayrollEntity(
                            employeeId = 3,
                            employeeName = "Lucía Vargas",
                            roleTitle = "Mostrador Técnico",
                            period = "Quincena 1 · Dic 2026",
                            baseSalary = 720.0,
                            bonuses = 60.0,
                            deductions = 36.0,
                            netPay = 744.0,
                            status = "PENDIENTE"
                        )
                    )
                )
            }
        }

        private fun initialTwentyTwoProducts(): List<ProductEntity> = listOf(
            ProductEntity(sku = "ELE-CAB-12", name = "Cable Eléctrico THHN Calibre 12 AWG", brand = "Condumex", department = "Electricidad", specs = "600V · Cobre 99.9%", baseUnit = "Metro", presentationUnit = "Rollo (100 m)", conversionFactor = 100, priceBase = 0.85, pricePresentation = 79.0, stockMostrador = 245, stockDeposito = 1800, minStock = 300),
            ProductEntity(sku = "ELE-CAB-10", name = "Cable Eléctrico THHN Calibre 10 AWG", brand = "Phelps Dodge", department = "Electricidad", specs = "600V · Industrial", baseUnit = "Metro", presentationUnit = "Rollo (100 m)", conversionFactor = 100, priceBase = 1.35, pricePresentation = 128.0, stockMostrador = 110, stockDeposito = 900, minStock = 200),
            ProductEntity(sku = "ELE-BRK-20A", name = "Interruptor Termomagnético Doble 20A", brand = "Square D", department = "Electricidad", specs = "120/240V · Riel DIN", baseUnit = "Pieza", presentationUnit = "Caja (10 pzas)", conversionFactor = 10, priceBase = 9.5, pricePresentation = 89.0, stockMostrador = 34, stockDeposito = 120, minStock = 25),
            ProductEntity(sku = "ELE-TOM-110", name = "Tomacorriente Doble Polarizado 15A", brand = "Leviton", department = "Electricidad", specs = "110V · Grado Comercial", baseUnit = "Pieza", presentationUnit = "Caja (12 pzas)", conversionFactor = 12, priceBase = 3.25, pricePresentation = 35.0, stockMostrador = 68, stockDeposito = 240, minStock = 40),
            ProductEntity(sku = "HER-TAL-750", name = "Taladro Percutor Profesional 750W", brand = "Makita", department = "Herramientas", specs = "110V · 0-3000 RPM", baseUnit = "Pieza", presentationUnit = "Maletín", conversionFactor = 1, priceBase = 98.0, pricePresentation = 98.0, stockMostrador = 6, stockDeposito = 18, minStock = 5),
            ProductEntity(sku = "HER-AMO-900", name = "Esmeriladora Angular 4-1/2\" 900W", brand = "DeWalt", department = "Herramientas", specs = "110V · 11000 RPM", baseUnit = "Pieza", presentationUnit = "Caja", conversionFactor = 1, priceBase = 86.5, pricePresentation = 86.5, stockMostrador = 4, stockDeposito = 14, minStock = 5),
            ProductEntity(sku = "HER-CAL-150", name = "Calibrador Pie de Rey Inox 150mm", brand = "Mitutoyo", department = "Herramientas", specs = "Resolución 0.02 mm", baseUnit = "Pieza", presentationUnit = "Estuche", conversionFactor = 1, priceBase = 44.0, pricePresentation = 44.0, stockMostrador = 8, stockDeposito = 22, minStock = 6),
            ProductEntity(sku = "HER-LLV-12", name = "Juego Llaves Combinadas 8-19mm", brand = "Truper", department = "Herramientas", specs = "12 Piezas Cr-V", baseUnit = "Juego", presentationUnit = "Caja (6 juegos)", conversionFactor = 6, priceBase = 28.0, pricePresentation = 158.0, stockMostrador = 9, stockDeposito = 36, minStock = 8),
            ProductEntity(sku = "PLO-PVC-050", name = "Tubería PVC Presión 1/2\" Cédula 40", brand = "Pavco", department = "Plomería", specs = "315 PSI · Roscable", baseUnit = "Metro", presentationUnit = "Tramo (6 m)", conversionFactor = 6, priceBase = 2.15, pricePresentation = 12.2, stockMostrador = 36, stockDeposito = 120, minStock = 180),
            ProductEntity(sku = "PLO-COB-050", name = "Codo de Cobre 90° Soldable 1/2\"", brand = "Nacobre", department = "Plomería", specs = "Tipo M · Alta Presión", baseUnit = "Pieza", presentationUnit = "Bolsa (25 pzas)", conversionFactor = 25, priceBase = 1.45, pricePresentation = 33.0, stockMostrador = 95, stockDeposito = 450, minStock = 100),
            ProductEntity(sku = "PLO-VAL-075", name = "Válvula Esférica Bronce 3/4\" NPT", brand = "Urrea", department = "Plomería", specs = "Rosca 3/4\" NPT · 400 WOG", baseUnit = "Pieza", presentationUnit = "Caja (10 pzas)", conversionFactor = 10, priceBase = 11.8, pricePresentation = 112.0, stockMostrador = 22, stockDeposito = 80, minStock = 20),
            ProductEntity(sku = "PLO-TEF-12", name = "Cinta Selladora PTFE 1/2\" x 12m", brand = "Loctite", department = "Plomería", specs = "Alta Densidad Agua/Gas", baseUnit = "Rollo", presentationUnit = "Display (20 rollos)", conversionFactor = 20, priceBase = 1.1, pricePresentation = 19.5, stockMostrador = 84, stockDeposito = 320, minStock = 60),
            ProductEntity(sku = "CON-CEM-50K", name = "Cemento Portland Estructural Tipo I", brand = "Holcim", department = "Construcción", specs = "42.5 MPa · Saco 50kg", baseUnit = "Kilogramo", presentationUnit = "Saco (50 kg)", conversionFactor = 50, priceBase = 0.22, pricePresentation = 10.5, stockMostrador = 250, stockDeposito = 4500, minStock = 1500),
            ProductEntity(sku = "CON-CLV-25P", name = "Clavo Acero Pulido 2-1/2\" Plana", brand = "Aceros Nac.", department = "Construcción", specs = "Calibre 9 · Encofrado", baseUnit = "Kilogramo", presentationUnit = "Caja (25 kg)", conversionFactor = 25, priceBase = 2.4, pricePresentation = 56.0, stockMostrador = 42, stockDeposito = 350, minStock = 75),
            ProductEntity(sku = "CON-VAR-038", name = "Varilla Corrugada 3/8\" (9.5mm)", brand = "Gerdau", department = "Construcción", specs = "Grado 60 · Barra 12 m", baseUnit = "Metro", presentationUnit = "Barra (12 m)", conversionFactor = 12, priceBase = 0.92, pricePresentation = 10.4, stockMostrador = 0, stockDeposito = 1440, minStock = 360),
            ProductEntity(sku = "CON-ALM-16", name = "Alambre Recocido Calibre 16", brand = "Bekaert", department = "Construcción", specs = "Maleable para Amarre", baseUnit = "Kilogramo", presentationUnit = "Rollo (20 kg)", conversionFactor = 20, priceBase = 2.1, pricePresentation = 39.5, stockMostrador = 30, stockDeposito = 260, minStock = 60),
            ProductEntity(sku = "PIN-LAT-BLA", name = "Pintura Látex Acrílica Blanco Mate", brand = "Sherwin-Williams", department = "Pintura", specs = "Interior/Exterior · 40 m²/gal", baseUnit = "Galón", presentationUnit = "Cuñete (5 gal)", conversionFactor = 5, priceBase = 18.5, pricePresentation = 88.0, stockMostrador = 14, stockDeposito = 85, minStock = 20),
            ProductEntity(sku = "PIN-ESM-NEG", name = "Esmalte Anticorrosivo Negro Brillante", brand = "Pintuco", department = "Pintura", specs = "Protección Metal/Madera", baseUnit = "Galón", presentationUnit = "Cuñete (5 gal)", conversionFactor = 5, priceBase = 22.0, pricePresentation = 104.0, stockMostrador = 9, stockDeposito = 45, minStock = 15),
            ProductEntity(sku = "PIN-ROD-09", name = "Rodillo Antigota Microfibra 9\"", brand = "ByP", department = "Pintura", specs = "Felpa 3/8\" · Mango Roscado", baseUnit = "Pieza", presentationUnit = "Caja (12 pzas)", conversionFactor = 12, priceBase = 6.4, pricePresentation = 72.0, stockMostrador = 28, stockDeposito = 96, minStock = 24),
            ProductEntity(sku = "CER-CER-01", name = "Cerradura Pomo Acero Inox Entrada", brand = "Yale", department = "Cerrajería", specs = "Cilindro 5 Pines · 3 Llaves", baseUnit = "Pieza", presentationUnit = "Caja (12 pzas)", conversionFactor = 12, priceBase = 24.5, pricePresentation = 278.0, stockMostrador = 16, stockDeposito = 60, minStock = 15),
            ProductEntity(sku = "CER-CAN-50", name = "Candado Alta Seguridad 50mm", brand = "Master Lock", department = "Cerrajería", specs = "Arco Largo Endurecido", baseUnit = "Pieza", presentationUnit = "Caja (6 pzas)", conversionFactor = 6, priceBase = 15.75, pricePresentation = 89.0, stockMostrador = 19, stockDeposito = 54, minStock = 12),
            ProductEntity(sku = "HER-DIS-45", name = "Disco Corte Metal 4-1/2\" x 1mm", brand = "Bosch", department = "Herramientas", specs = "Eje 7/8\" · 13300 RPM", baseUnit = "Pieza", presentationUnit = "Lata (25 discos)", conversionFactor = 25, priceBase = 1.65, pricePresentation = 38.0, stockMostrador = 125, stockDeposito = 600, minStock = 150)
        )
    }
}
