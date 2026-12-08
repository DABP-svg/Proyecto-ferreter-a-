export interface UnitConversionSample {
  sku: string;
  product: string;
  department: string;
  baseUnit: string;
  presentationUnit: string;
  factor: number;
  mostradorStockBase: number;
  depositoStockBase: number;
  minStockBase: number;
  unitPriceBase: number;
}

export const UNIT_CONVERSION_SAMPLES: UnitConversionSample[] = [
  {
    sku: 'ELE-CAB-12AWG',
    product: 'Cable Eléctrico THHN Calibre 12 AWG Cobre 600V',
    department: 'Electricidad',
    baseUnit: 'Metro',
    presentationUnit: 'Rollo (100 m)',
    factor: 100,
    mostradorStockBase: 245,
    depositoStockBase: 1800,
    minStockBase: 300,
    unitPriceBase: 0.85,
  },
  {
    sku: 'CON-CLV-25P',
    product: 'Clavo de Acero Pulido 2.5" Cabeza Plana',
    department: 'Construcción',
    baseUnit: 'Kilogramo',
    presentationUnit: 'Caja (25 kg)',
    factor: 25,
    mostradorStockBase: 42,
    depositoStockBase: 350,
    minStockBase: 75,
    unitPriceBase: 2.4,
  },
  {
    sku: 'PIN-ESM-BLA',
    product: 'Pintura Látex Acrílica Lavable Blanco Mate',
    department: 'Pintura',
    baseUnit: 'Galón',
    presentationUnit: 'Cuñete (5 gal)',
    factor: 5,
    mostradorStockBase: 14,
    depositoStockBase: 85,
    minStockBase: 20,
    unitPriceBase: 18.5,
  },
  {
    sku: 'PLO-PVC-110',
    product: 'Tubería PVC Presión 1/2" Roscable Cédula 40',
    department: 'Plomería',
    baseUnit: 'Metro',
    presentationUnit: 'Tramo (6 m)',
    factor: 6,
    mostradorStockBase: 36,
    depositoStockBase: 120,
    minStockBase: 180,
    unitPriceBase: 2.15,
  },
];

export interface DerEntity {
  id: string;
  name: string;
  category: 'Catálogo' | 'Unidades y Stock' | 'Operación Móvil';
  description: string;
  fields: { name: string; type: string; key?: 'PK' | 'FK'; note: string }[];
  relations: string[];
}

export const DER_ENTITIES: DerEntity[] = [
  {
    id: 'productos',
    name: 'productos',
    category: 'Catálogo',
    description:
      'Entidad maestra del catálogo multirrubro. Almacena ficha técnica, código de barras universal, marca, voltaje/rosca y referencia a su unidad mínima de inventario.',
    fields: [
      { name: 'id_producto', type: 'UUID / BIGSERIAL', key: 'PK', note: 'Identificador único del artículo' },
      { name: 'id_categoria', type: 'INT', key: 'FK', note: 'Departamento y subrubro técnico' },
      { name: 'id_unidad_base', type: 'INT', key: 'FK', note: 'Unidad mínima indivisible (m, kg, gal, pza)' },
      { name: 'codigo_barras', type: 'VARCHAR(32)', note: 'EAN-13 / UPC escaneable en mostrador y móvil' },
      { name: 'especificaciones_json', type: 'JSONB', note: 'Voltaje (110V/220V), rosca, calibre, marca' },
    ],
    relations: [
      '1:N con conversiones_unidad (un producto admite múltiples presentaciones de venta)',
      '1:N con inventario_almacen (existencia segregada por depósito físico)',
    ],
  },
  {
    id: 'conversiones_unidad',
    name: 'conversiones_unidad',
    category: 'Unidades y Stock',
    description:
      'Núcleo matemático de FerreCastor. Traduce presentaciones comerciales (rollo, caja, cuñete) a la unidad base del inventario con precisión decimal.',
    fields: [
      { name: 'id_conversion', type: 'SERIAL', key: 'PK', note: 'Clave primaria de equivalencia' },
      { name: 'id_producto', type: 'UUID', key: 'FK', note: 'Artículo asociado' },
      { name: 'id_unidad_venta', type: 'INT', key: 'FK', note: 'Presentación comercial (Rollo, Caja, Cuñete)' },
      { name: 'factor_conversion', type: 'NUMERIC(12,4)', note: 'Ej. 100.0000 metros por 1 Rollo' },
      { name: 'precio_venta', type: 'NUMERIC(12,2)', note: 'Tarifa diferenciada mayorista o retail' },
    ],
    relations: [
      'N:1 con productos y unidades_medida',
      'Garantiza descuento atómico de stock al vender por fracción o empaque cerrado',
    ],
  },
  {
    id: 'almacenes',
    name: 'almacenes',
    category: 'Unidades y Stock',
    description:
      'Representa las ubicaciones físicas de FerreCastor: Piso de Venta (Mostrador), Depósito Principal y Almacén de Carga Pesada.',
    fields: [
      { name: 'id_almacen', type: 'SERIAL', key: 'PK', note: 'Identificador del depósito' },
      { name: 'nombre', type: 'VARCHAR(80)', note: 'Mostrador · Depósito Central · Carga Pesada' },
      { name: 'tipo_ubicacion', type: 'ENUM', note: 'RETAIL | DEPOSITO | CARGA_PESADA' },
      { name: 'permite_retiro_express', type: 'BOOLEAN', note: 'Habilitado para entrega móvil en tienda' },
    ],
    relations: ['1:N con inventario_almacen y movimientos_inventario'],
  },
  {
    id: 'inventario_almacen',
    name: 'inventario_almacen',
    category: 'Unidades y Stock',
    description:
      'Tabla pivote transaccional que registra la existencia real en unidad base, stock comprometido y umbral mínimo de seguridad por almacén.',
    fields: [
      { name: 'id_inventario', type: 'BIGSERIAL', key: 'PK', note: 'Registro único producto-almacén' },
      { name: 'id_producto', type: 'UUID', key: 'FK', note: 'Artículo inventariado' },
      { name: 'id_almacen', type: 'INT', key: 'FK', note: 'Ubicación física del stock' },
      { name: 'stock_actual_base', type: 'NUMERIC(14,4)', note: 'Existencia disponible en unidad base' },
      { name: 'stock_minimo_seguridad', type: 'NUMERIC(14,4)', note: 'Disparador de alerta de reabastecimiento' },
    ],
    relations: [
      'Índice único compuesto (id_producto, id_almacen)',
      'Genera alertas automáticas cuando stock_actual_base <= stock_minimo_seguridad',
    ],
  },
  {
    id: 'cotizaciones',
    name: 'cotizaciones',
    category: 'Operación Móvil',
    description:
      'Permite a contratistas y técnicos armar listas de materiales desde la app móvil (ej. Remodelación de baño) y emitir PDF con vigencia limitada.',
    fields: [
      { name: 'id_cotizacion', type: 'UUID', key: 'PK', note: 'Identificador de proforma' },
      { name: 'id_cliente', type: 'UUID', key: 'FK', note: 'Contratista o cliente retail' },
      { name: 'titulo_proyecto', type: 'VARCHAR(120)', note: 'Nombre de obra o lista de materiales' },
      { name: 'fecha_vencimiento', type: 'TIMESTAMP', note: 'Vigencia de precios garantizados' },
      { name: 'estado', type: 'ENUM', note: 'BORRADOR | EMITIDA | CONVERTIDA_PEDIDO' },
    ],
    relations: ['1:N con detalle_cotizacion y 1:1 opcional con pedidos'],
  },
  {
    id: 'despachos_qr',
    name: 'despachos_qr',
    category: 'Operación Móvil',
    description:
      'Controla la entrega física en almacén mediante un token QR firmado criptográficamente en la factura para confirmación desde el teléfono del despachador.',
    fields: [
      { name: 'id_despacho', type: 'UUID', key: 'PK', note: 'Registro de orden de salida' },
      { name: 'id_pedido', type: 'UUID', key: 'FK', note: 'Pedido pagado o autorizado para retiro' },
      { name: 'id_operario', type: 'UUID', key: 'FK', note: 'Despachador que valida en almacén' },
      { name: 'token_qr_hash', type: 'VARCHAR(128)', note: 'Código único anti-duplicidad impreso en factura' },
      { name: 'fecha_confirmacion', type: 'TIMESTAMP', note: 'Marca exacta de salida efectiva del depósito' },
    ],
    relations: ['1:1 con pedidos · Desencadena cierre de reserva de stock en inventario_almacen'],
  },
];

export interface UserStory {
  id: string;
  role: string;
  module: string;
  need: string;
  benefit: string;
  acceptance: string;
}

export const USER_STORIES: UserStory[] = [
  {
    id: 'HU-01',
    role: 'Administrador de Almacén',
    module: 'Web · Unidades Múltiples',
    need: 'Configurar equivalencias entre unidades base y presentaciones comerciales (ej. 1 rollo = 100 metros)',
    benefit: 'Evitar errores de conteo al recibir compras mayoristas y vender fracciones al detalle',
    acceptance: 'Al vender 25 m de un rollo abierto, el sistema descuenta 25.00 unidades base y refleja 0.75 rollos restantes.',
  },
  {
    id: 'HU-02',
    role: 'Jefe de Compras',
    module: 'Web · Alertas y Almacenes',
    need: 'Recibir alertas automáticas cuando artículos críticos alcancen su stock mínimo de seguridad',
    benefit: 'Planificar órdenes de reposición antes de sufrir quiebres de stock en mostrador o depósito pesado',
    acceptance: 'Cuando stock_actual_base <= stock_minimo_seguridad, se genera notificación inmediata con sugerencia de compra.',
  },
  {
    id: 'HU-03',
    role: 'Contratista / Electricista',
    module: 'Móvil · Cotizador PDF',
    need: 'Agrupar materiales en una lista de proyecto y exportarla en PDF con precios vigentes',
    benefit: 'Presentar presupuestos formales a clientes finales sin acudir presencialmente a tienda',
    acceptance: 'El PDF incluye desglose por unidad de medida, impuestos, código de cotización y fecha límite de validez.',
  },
  {
    id: 'HU-04',
    role: 'Cliente Minorista',
    module: 'Móvil · Retiro Express',
    need: 'Buscar repuestos por medida de rosca, voltaje (110V/220V) o código de barras y pagar para retiro express',
    benefit: 'Asegurar disponibilidad real en mostrador y retirar sin hacer fila en caja',
    acceptance: 'Al confirmar el pago, el stock queda reservado y el usuario recibe su factura digital con código QR.',
  },
  {
    id: 'HU-05',
    role: 'Operario Despachador',
    module: 'Móvil · Verificación QR',
    need: 'Escanear el código QR de la factura del cliente y marcar ítem por ítem en almacén',
    benefit: 'Garantizar entregas exactas y registrar trazabilidad de salida del depósito en tiempo real',
    acceptance: 'Un QR ya despachado bloquea entregas duplicadas y registra usuario, almacén y hora de salida.',
  },
];

export interface TechStackRow {
  layer: string;
  suggested: string;
  ferrecastorChoice: string;
  rationale: string;
}

export const TECH_STACK_MATRIX: TechStackRow[] = [
  {
    layer: 'Backend (API REST)',
    suggested: 'Node.js (NestJS/Express), Python (Django/FastAPI) o C# (.NET Core)',
    ferrecastorChoice: 'Node.js con NestJS / Express y TypeScript',
    rationale: 'Tipado estricto compartido en validaciones de stock, soporte nativo para transacciones ACID y alta concurrencia en escaneo QR.',
  },
  {
    layer: 'Base de Datos',
    suggested: 'Relacional (PostgreSQL o MySQL)',
    ferrecastorChoice: 'PostgreSQL 16 (Relacional + soporte JSONB)',
    rationale: 'Garantiza integridad referencial y bloqueo transaccional en ventas simultáneas, combinando columnas estrictas con atributos técnicos variables en JSONB.',
  },
  {
    layer: 'Frontend Web Administrativo',
    suggested: 'React.js, Angular o Vue.js',
    ferrecastorChoice: 'React.js + TypeScript + Tailwind CSS',
    rationale: 'Paneles administrativos densos con tablas de inventario multi-almacén, filtros instantáneos y gráficos de reposición de alta legibilidad.',
  },
  {
    layer: 'Aplicación Móvil',
    suggested: 'Flutter o React Native',
    ferrecastorChoice: 'Flutter o React Native (Multiplataforma Android / iOS)',
    rationale: 'Un solo código base con acceso nativo a cámara para lectura de códigos de barras/QR y generación local de cotizaciones PDF.',
  },
  {
    layer: 'Seguridad y Despacho',
    suggested: 'Autenticación por roles + Validación QR',
    ferrecastorChoice: 'JWT con RBAC (Admin, Contratista, Cliente, Despachador) + Tokens QR firmados',
    rationale: 'Segrega vistas sensibles de costos mayoristas respecto al catálogo minorista y previene falsificación de comprobantes de retiro.',
  },
];

export const SYSTEM_MODULES = {
  web: [
    {
      title: 'Inventario Multirrubro Dinámico',
      summary:
        'Organiza el catálogo de FerreCastor mediante taxonomías técnicas especializadas que evitan la dispersión de referencias.',
      details: [
        'Herramientas: Manuales, eléctricas, neumáticas y de medición de precisión.',
        'Materiales: Construcción pesada, plomería, electricidad, cerrajería y pintura.',
        'Atributos técnicos indexados: Marca, calibre, diámetro de rosca, tensión nominal (110V/220V) y código universal EAN/UPC.',
      ],
    },
    {
      title: 'Manejo de Unidades de Medida Múltiples',
      summary:
        'Resuelve el problema central del comercio ferretero separando la unidad de almacenamiento (unidad base) de las presentaciones comerciales.',
      details: [
        'Conductores eléctricos: Compra por carrete/rollo (100 m) y venta al detalle por metro lineal.',
        'Fijaciones y tornillería: Recepción por caja cerrada (25 kg) y despacho fraccionado por kilogramo o unidad.',
        'Recubrimientos y químicos: Almacenamiento en litros/galones con venta por cuarto, galón o cuñete de 5 galones.',
      ],
    },
    {
      title: 'Gestión de Múltiples Almacenes y Depósitos',
      summary:
        'Separa lógicamente las existencias físicas para evitar prometer mercadería ubicada en depósitos externos como entrega inmediata en mostrador.',
      details: [
        'Piso de Venta (Mostrador): Stock listo para retiro express e inmediato.',
        'Depósito Principal: Reserva operativa para reposición interna y pedidos de volumen.',
        'Almacén de Carga Pesada: Cemento, acero estructural, tuberías largas y agregados con logística diferenciada.',
      ],
    },
    {
      title: 'Módulo de Reabastecimiento y Alertas',
      summary:
        'Monitorea continuamente los puntos de reorden por artículo y ubicación, generando avisos proactivos antes del agotamiento.',
      details: [
        'Umbrales configurables por rotación histórica (alta rotación como cemento, PVC y cable #12).',
        'Generación asistida de solicitudes de reposición interna (Depósito -> Mostrador) y órdenes de compra a proveedores.',
      ],
    },
  ],
  mobile: [
    {
      title: 'Perfil del Cliente / Profesional de la Construcción',
      summary:
        'Experiencia móvil orientada a contratistas, maestros de obra y público general disponible las 24 horas.',
      details: [
        'Buscador por Códigos y Especificaciones: Filtros instantáneos por marca, medida de rosca, voltaje (110V/220V) o escaneo de código de barras.',
        'Cotizador de Proyectos: Creación de listas de materiales por obra (ej. "Lista para remodelación de baño") y exportación formal en PDF con vigencia limitada.',
        'Pasarela de Pago y Retiro Express: Carrito con pago digital seguro y reserva automática en mostrador para retirar sin hacer fila.',
      ],
    },
    {
      title: 'Perfil del Despachador (Uso en Almacén)',
      summary:
        'Interfaz operativa de alto contraste diseñada para acelerar la verificación física de pedidos en bodega.',
      details: [
        'Lectura de código QR de la factura directamente desde la cámara del teléfono móvil.',
        'Checklist interactivo de surtido con cantidades convertidas a la presentación exacta a entregar.',
        'Confirmación de salida del almacén con sello de tiempo y bloqueo automático contra doble despacho.',
      ],
    },
  ],
};
