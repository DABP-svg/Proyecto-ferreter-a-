# FerreCastor Android APK (Standalone)

Aplicación nativa Android en Kotlin, Jetpack Compose y Room (SQLite) completamente independiente.

## Características incluidas
- Base de datos local autónoma precargada con **22 productos** técnicos de ferretería.
- Inicio de sesión unificado sin sección visible de administrador.
- Control maestro (`admin` / `admin` configurado en la semilla inicial con hash SHA-256 con salt):
  - Visualización de todo el catálogo publicado.
  - Publicación de nuevos productos.
  - Edición directa de precios (unidad base y presentación).
  - Revisión y ajuste de inventario (mostrador y depósito).
  - Gestión y pago de nómina a empleados activos.
  - Visualización de cuentas cerradas y conversión inmediata a **Empleado** con acceso al sistema.

## Cómo generar el archivo `.apk` instalable
1. Abre la carpeta `apk_android` en **Android Studio** (Jellyfish o superior con JDK 17).
2. Sincroniza Gradle y ejecuta:
   ```bash
   ./gradlew assembleDebug
   ```
3. El APK compilado quedará disponible en `app/build/outputs/apk/debug/app-debug.apk`.
