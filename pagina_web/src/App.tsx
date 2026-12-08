import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogIn,
  LogOut,
  Package,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { SYSTEM_MODULES } from './data/ferrecastorData';
import { ApkProduct } from './data/apkDatabaseSeed';
import { useBcvRate } from './hooks/useBcvRate';
import ApkSimulator, { ApkDbState, loadApkDb } from './components/ApkSimulator';
import DerExplorer from './components/DerExplorer';
import UnitConversionPreview from './components/UnitConversionPreview';

const HERO_IMAGE_SRC = '/src/assets/images/ferrecastor_atelier_banner_1796692875884.jpg';

type PageView = 'inicio' | 'quienes_somos' | 'catalogo' | 'apk';

interface QuoteItem {
  product: ApkProduct;
  unitMode: 'base' | 'presentation';
  quantity: number;
}

export default function App() {
  const [db, setDb] = useState<ApkDbState>(() => loadApkDb());
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<PageView>('inicio');
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // BCV Exchange Rate Hook
  const {
    bcvRate,
    bcvUpdatedAt,
    bcvSource,
    bcvLoading,
    refreshFromBcv,
    setManualRate,
    formatBs,
  } = useBcvRate();
  const [usdCalcInput, setUsdCalcInput] = useState('100');
  const [manualRateInput, setManualRateInput] = useState('');

  // Catalog Filters & Contractor Quote Builder (separate Catalog view)
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('Todos');
  const [quoteName, setQuoteName] = useState('Lista de Materiales · Obra');
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  const [unitSelectionMap, setUnitSelectionMap] = useState<
    Record<number, 'base' | 'presentation'>
  >({});

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('ferrecastor_apk_db_v1', JSON.stringify(db));
    } catch {
      // Ignore storage errors
    }
  }, [db]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const currentUser = db.accounts.find((a) => a.id === currentUserId) ?? null;
  const publishedProducts = db.products.filter((p) => p.published);

  const goToPage = (page: PageView) => {
    setCurrentPage(page);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeaderAccountAction = () => {
    setMenuOpen(false);
    if (currentUser) {
      setCurrentUserId(null);
    } else {
      goToPage('apk');
    }
  };

  const filteredCatalog = publishedProducts.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.specs.toLowerCase().includes(q);
    const matchesDept =
      departmentFilter === 'Todos' || p.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const addToQuote = (product: ApkProduct) => {
    const unitMode = unitSelectionMap[product.id] ?? 'base';
    setQuoteItems((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.unitMode === unitMode
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.unitMode === unitMode
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, unitMode, quantity: 1 }];
    });
  };

  const updateQuoteQty = (productId: number, unitMode: 'base' | 'presentation', qty: number) => {
    if (qty <= 0) {
      setQuoteItems((prev) =>
        prev.filter((i) => !(i.product.id === productId && i.unitMode === unitMode))
      );
      return;
    }
    setQuoteItems((prev) =>
      prev.map((i) =>
        i.product.id === productId && i.unitMode === unitMode
          ? { ...i, quantity: qty }
          : i
      )
    );
  };

  const quoteTotalUsd = quoteItems.reduce((sum, item) => {
    const unitPrice =
      item.unitMode === 'base'
        ? item.product.priceBase
        : item.product.pricePresentation;
    return sum + unitPrice * item.quantity;
  }, 0);

  const pageLabels: Record<PageView, string> = {
    inicio: 'Página de inicio',
    quienes_somos: 'Quiénes somos',
    catalogo: 'Catálogo',
    apk: 'APK Android',
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Bar with Dropdown Menu + Iniciar Cuentas */}
      <header className="no-print sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E5DFD3]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => goToPage('inicio')}
            className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
          >
            FerreCastor
          </button>

          {/* Dropdown Navigation Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#1C1917] border border-[#D6CEBE] bg-white rounded hover:border-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Menú · {pageLabels[currentPage]}</span>
              <ChevronDown
                className={`w-4 h-4 text-[#57534E] transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-1/2 -translate-x-1/2 mt-2 w-56 bg-white border border-[#D6CEBE] shadow-lg rounded py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => goToPage('inicio')}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                    currentPage === 'inicio'
                      ? 'bg-[#F4F0E8] text-[#9A3412] font-semibold'
                      : 'text-[#1C1917] hover:bg-[#FBF9F5]'
                  }`}
                >
                  Página de inicio
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => goToPage('quienes_somos')}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                    currentPage === 'quienes_somos'
                      ? 'bg-[#F4F0E8] text-[#9A3412] font-semibold'
                      : 'text-[#1C1917] hover:bg-[#FBF9F5]'
                  }`}
                >
                  Quiénes somos
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => goToPage('catalogo')}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                    currentPage === 'catalogo'
                      ? 'bg-[#F4F0E8] text-[#9A3412] font-semibold'
                      : 'text-[#1C1917] hover:bg-[#FBF9F5]'
                  }`}
                >
                  Catálogo
                </button>
                <div className="my-1 border-t border-[#F1EDE4]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => goToPage('apk')}
                  className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors cursor-pointer ${
                    currentPage === 'apk'
                      ? 'bg-[#F4F0E8] text-[#9A3412] font-semibold'
                      : 'text-[#1C1917] hover:bg-[#FBF9F5]'
                  }`}
                >
                  <span>APK Android</span>
                  <Smartphone className="w-3.5 h-3.5 text-[#57534E]" />
                </button>
              </div>
            )}
          </div>

          {/* Primary Action: Iniciar Cuentas */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleHeaderAccountAction}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#9A3412] text-white rounded hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUser ? (
                <>
                  <LogOut className="w-3.5 h-3.5" />
                  Cerrar Sesión
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  Iniciar Cuentas
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* VIEW 1: PÁGINA DE INICIO (SOLO INICIO + BCV, SIN CATÁLOGO MEZCLADO) */}
        {currentPage === 'inicio' && (
          <div>
            <section className="border-b border-[#E5DFD3] bg-[#F4F0E8]/60">
              <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  <div className="lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] font-mono mb-4">
                        <span>FerreCastor</span>
                        <span aria-hidden="true">·</span>
                        <span>Ferretería Multirrubro</span>
                        <span aria-hidden="true">·</span>
                        <span>Tasa BCV: Bs. {bcvRate.toFixed(2)} / USD</span>
                      </div>

                      <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.8rem] font-medium leading-[1.15] text-[#1C1917] text-balance">
                        Suministro Técnico, Herramientas y Materiales de Construcción
                      </h1>

                      <p className="mt-5 text-base text-[#44403C] leading-relaxed max-w-2xl">
                        En FerreCastor centralizamos inventario de plomería, electricidad, herramientas pesadas, pintura y construcción con equivalencia exacta en unidades de medida y referencia cambiaria oficial BCV en tiempo real.
                      </p>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#D6CEBE] flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => goToPage('catalogo')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-white rounded hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Package className="w-4 h-4" />
                        Ver Catálogo Aparte
                      </button>

                      <button
                        type="button"
                        onClick={() => goToPage('apk')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#D6CEBE] bg-white text-[#1C1917] rounded hover:border-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4" />
                        Iniciar Cuentas / APK
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="h-full min-h-[260px] border border-[#D6CEBE] bg-[#EBE6DF] overflow-hidden relative">
                      {!imgFailed ? (
                        <img
                          src={HERO_IMAGE_SRC}
                          alt="Mesa técnica de ferretería FerreCastor con calibrador, acoples de cobre, cableado eléctrico y herramientas"
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EBE6DF] text-[#57534E]">
                          <Wrench className="w-8 h-8 mb-2 text-[#9A3412]" />
                          <p className="font-serif text-base text-[#1C1917]">FerreCastor</p>
                          <p className="text-xs mt-1">Ferretería Multirrubro</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* BCV Official Rate & Converter Section on Home */}
            <section className="max-w-[1200px] mx-auto px-6 py-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 bg-white border border-[#E5DFD3] p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                        Referencia Cambiaria · Banco Central de Venezuela
                      </p>
                      <h2 className="font-serif text-2xl font-medium text-[#1C1917] mt-1">
                        Tasa Oficial BCV del Día
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => void refreshFromBcv()}
                      disabled={bcvLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] bg-[#FBF9F5] text-[#1C1917] rounded hover:border-[#9A3412] cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${bcvLoading ? 'animate-spin' : ''}`} />
                      {bcvLoading ? 'Consultando...' : 'Actualizar BCV'}
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                    <div className="p-5 bg-[#FBF9F5] border border-[#E5DFD3]">
                      <span className="text-xs text-[#57534E] block">1 USD equivale a</span>
                      <p className="font-mono text-3xl font-semibold text-[#1C1917] tabular-nums mt-1">
                        Bs. {bcvRate.toFixed(2)}
                      </p>
                      <p className="text-xs text-[#78716C] mt-2 font-mono">
                        Fuente: {bcvSource === 'oficial' ? 'BCV Oficial' : bcvSource === 'manual' ? 'Ajuste Manual' : 'Tasa de Respaldo'} · {bcvUpdatedAt}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <label
                        htmlFor="bcv-calc-usd"
                        className="block text-xs font-medium text-[#44403C]"
                      >
                        Calculadora Rápida (USD a Bolívares BCV)
                      </label>
                      <input
                        id="bcv-calc-usd"
                        type="number"
                        min={0}
                        step="0.01"
                        value={usdCalcInput}
                        onChange={(e) => setUsdCalcInput(e.target.value)}
                        className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono tabular-nums rounded focus:outline-none focus:border-[#9A3412]"
                      />
                      <div className="p-3 bg-[#F4F0E8] border border-[#D6CEBE] flex items-baseline justify-between">
                        <span className="text-xs text-[#57534E]">Monto en Bolívares</span>
                        <span className="font-mono text-base font-semibold text-[#9A3412] tabular-nums">
                          {formatBs(Math.max(0, Number(usdCalcInput) || 0))}
                        </span>
                      </div>
                    </div>
                  </div>

                  {currentUser?.role === 'ADMIN' && (
                    <div className="mt-6 pt-5 border-t border-[#E5DFD3] flex flex-wrap items-center gap-3">
                      <span className="text-xs font-medium text-[#44403C]">
                        Ajustar tasa BCV manualmente:
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        value={manualRateInput}
                        onChange={(e) => setManualRateInput(e.target.value)}
                        placeholder={String(bcvRate)}
                        className="w-28 border border-[#D6CEBE] px-2.5 py-1.5 text-xs font-mono rounded"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = Number(manualRateInput);
                          if (val > 0) {
                            setManualRate(val);
                            setManualRateInput('');
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-[#1C1917] text-white rounded cursor-pointer"
                      >
                        Aplicar Tasa
                      </button>
                    </div>
                  )}
                </div>

                {/* 3 Focused Operational Pillars on Home */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white border border-[#E5DFD3] p-5">
                    <p className="text-xs font-mono text-[#9A3412] font-semibold">01 · Catálogo Multirrubro</p>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917] mt-1">
                      Herramientas y Materiales Técnicos
                    </h3>
                    <p className="text-xs text-[#44403C] mt-1.5 leading-relaxed">
                      Plomería, electricidad, construcción, pintura, cerrajería y medición profesional con precios en USD y Bs. BCV.
                    </p>
                    <button
                      type="button"
                      onClick={() => goToPage('catalogo')}
                      className="mt-3 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                    >
                      Abrir Catálogo →
                    </button>
                  </div>

                  <div className="bg-white border border-[#E5DFD3] p-5">
                    <p className="text-xs font-mono text-[#9A3412] font-semibold">02 · Quiénes Somos</p>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917] mt-1">
                      Mostrador, Depósito y Carga Pesada
                    </h3>
                    <p className="text-xs text-[#44403C] mt-1.5 leading-relaxed">
                      Conoce nuestra estructura multialmacén, el sistema de conversión de unidades y la arquitectura FerreCastor.
                    </p>
                    <button
                      type="button"
                      onClick={() => goToPage('quienes_somos')}
                      className="mt-3 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                    >
                      Conocer FerreCastor →
                    </button>
                  </div>

                  <div className="bg-white border border-[#E5DFD3] p-5">
                    <p className="text-xs font-mono text-[#9A3412] font-semibold">03 · Aplicación Móvil</p>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917] mt-1">
                      Acceso Directo APK Android
                    </h3>
                    <p className="text-xs text-[#44403C] mt-1.5 leading-relaxed">
                      Inicia sesión directamente en la aplicación móvil para operar inventario, publicaciones, precios, nómina y cuentas.
                    </p>
                    <button
                      type="button"
                      onClick={() => goToPage('apk')}
                      className="mt-3 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                    >
                      Entrar al Login APK →
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: QUIÉNES SOMOS */}
        {currentPage === 'quienes_somos' && (
          <div className="max-w-[1200px] mx-auto px-6 py-12 space-y-10">
            <div className="bg-white border border-[#E5DFD3] p-6 sm:p-10">
              <p className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                Identidad y Operación · FerreCastor
              </p>
              <h1 className="font-serif text-3xl font-medium text-[#1C1917] mt-1">
                Quiénes Somos
              </h1>
              <div className="mt-5 space-y-4 text-[15px] leading-[1.75] text-[#292524] max-w-3xl">
                <p>
                  <strong>FerreCastor</strong> es una ferretería multirrubro especializada en el suministro técnico para contratistas, maestros de obra, electricistas, plomeros y clientes particulares. Nacimos para resolver dos retos históricos del comercio ferretero: la precisión en las conversiones de unidades de medida y la sincronización en tiempo real entre mostrador y depósitos de carga pesada.
                </p>
                <p>
                  Nuestro ecosistema integra la administración web de compras mayoristas e inventarios con una aplicación móvil Android autónoma, permitiendo consultar especificaciones técnicas, cotizar listas de materiales y verificar despachos en almacén sin demoras.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 border border-[#E5DFD3] bg-[#FBF9F5]">
                  <h2 className="font-serif text-lg font-medium text-[#9A3412]">Módulos Web</h2>
                  <div className="mt-3 space-y-3">
                    {SYSTEM_MODULES.web.map((m) => (
                      <div key={m.title} className="pb-2.5 border-b border-[#E5DFD3] last:border-b-0">
                        <h3 className="text-sm font-semibold text-[#1C1917]">{m.title}</h3>
                        <p className="text-xs text-[#44403C] mt-1">{m.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 border border-[#E5DFD3] bg-[#FBF9F5]">
                  <h2 className="font-serif text-lg font-medium text-[#9A3412]">Módulos Móvil</h2>
                  <div className="mt-3 space-y-3">
                    {SYSTEM_MODULES.mobile.map((m) => (
                      <div key={m.title} className="pb-2.5 border-b border-[#E5DFD3] last:border-b-0">
                        <h3 className="text-sm font-semibold text-[#1C1917]">{m.title}</h3>
                        <p className="text-xs text-[#44403C] mt-1">{m.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <UnitConversionPreview />
              </div>

              <div className="mt-8">
                <DerExplorer />
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: CATÁLOGO APARTE */}
        {currentPage === 'catalogo' && (
          <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-12">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                  Catálogo Técnico · Tasa BCV: Bs. {bcvRate.toFixed(2)} / USD
                </p>
                <h1 className="font-serif text-3xl font-medium text-[#1C1917] mt-1">
                  Catálogo Completo de Productos
                </h1>
              </div>
              <span className="text-xs font-mono text-[#57534E] tabular-nums">
                {filteredCatalog.length} de {publishedProducts.length} artículos publicados
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-6">
                <div className="no-print bg-white border border-[#E5DFD3] p-5 space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por SKU, marca, medida de rosca, voltaje (110V)..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-[#D6CEBE] bg-[#FBF9F5] rounded focus:outline-none focus:border-[#9A3412]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1 bg-[#EFEAE0] p-1 rounded">
                    {[
                      'Todos',
                      'Herramientas',
                      'Electricidad',
                      'Plomería',
                      'Construcción',
                      'Pintura',
                      'Cerrajería',
                    ].map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setDepartmentFilter(dept)}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                          departmentFilter === dept
                            ? 'bg-white text-[#1C1917] shadow-xs'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredCatalog.map((product) => {
                    const selectedUnit = unitSelectionMap[product.id] ?? 'base';
                    const activePriceUsd =
                      selectedUnit === 'base'
                        ? product.priceBase
                        : product.pricePresentation;
                    const totalStock = product.stockMostrador + product.stockDeposito;

                    return (
                      <div
                        key={product.id}
                        className="bg-white border border-[#E5DFD3] p-5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#78716C]">
                            <span className="text-[#9A3412] font-semibold">{product.sku}</span>
                            <span>
                              {product.department} · {product.brand}
                            </span>
                          </div>

                          <h3 className="font-serif text-lg font-medium text-[#1C1917] mt-1.5 leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs text-[#57534E] mt-1">{product.specs}</p>
                        </div>

                        <div className="mt-4 pt-4 border-t border-[#F1EDE4] space-y-3">
                          <div className="flex gap-1 bg-[#F4F0E8] p-1 rounded">
                            <button
                              type="button"
                              onClick={() =>
                                setUnitSelectionMap((prev) => ({
                                  ...prev,
                                  [product.id]: 'base',
                                }))
                              }
                              className={`flex-1 py-1 px-2 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                                selectedUnit === 'base'
                                  ? 'bg-white text-[#1C1917] font-medium shadow-xs'
                                  : 'text-[#57534E]'
                              }`}
                            >
                              {product.baseUnit}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setUnitSelectionMap((prev) => ({
                                  ...prev,
                                  [product.id]: 'presentation',
                                }))
                              }
                              className={`flex-1 py-1 px-2 text-xs rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                                selectedUnit === 'presentation'
                                  ? 'bg-white text-[#1C1917] font-medium shadow-xs'
                                  : 'text-[#57534E]'
                              }`}
                            >
                              {product.presentationUnit}
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <span className="font-mono text-lg font-semibold text-[#1C1917] tabular-nums">
                                ${activePriceUsd.toFixed(2)}
                              </span>
                              <span className="block font-mono text-xs text-[#9A3412] tabular-nums">
                                {formatBs(activePriceUsd)}
                              </span>
                              <span className="text-[11px] text-[#57534E] block mt-0.5">
                                Stock: {totalStock} {product.baseUnit}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => addToQuote(product)}
                              className="px-3.5 py-2 text-xs font-medium bg-[#1C1917] text-white rounded hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Agregar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Cotizador de Proyectos */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5DFD3] p-5 print-sheet">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5DFD3]">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#9A3412]" />
                    <h3 className="font-serif text-lg font-medium text-[#1C1917]">
                      Cotizador de Proyecto
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#57534E] tabular-nums">
                    {quoteItems.length} ítems
                  </span>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="quote-project-name"
                    className="block text-xs font-medium text-[#57534E] mb-1"
                  >
                    Nombre de la Obra o Lista
                  </label>
                  <input
                    id="quote-project-name"
                    type="text"
                    value={quoteName}
                    onChange={(e) => setQuoteName(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-sm text-[#1C1917] rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                {quoteItems.length === 0 ? (
                  <p className="text-xs text-[#57534E] py-6 text-center border border-dashed border-[#D6CEBE] bg-[#FBF9F5]">
                    Agrega productos del catálogo para calcular tu presupuesto en USD y Bolívares BCV.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {quoteItems.map((item) => {
                      const price =
                        item.unitMode === 'base'
                          ? item.product.priceBase
                          : item.product.pricePresentation;
                      const unitLabel =
                        item.unitMode === 'base'
                          ? item.product.baseUnit
                          : item.product.presentationUnit;

                      return (
                        <div
                          key={`${item.product.id}-${item.unitMode}`}
                          className="pb-3 border-b border-[#F1EDE4] text-xs space-y-1.5"
                        >
                          <div className="flex justify-between gap-2">
                            <span className="font-medium text-[#1C1917]">
                              {item.product.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuoteQty(item.product.id, item.unitMode, 0)
                              }
                              aria-label="Quitar ítem"
                              className="text-[#78716C] hover:text-[#9A3412] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between text-[#57534E]">
                            <span>{unitLabel}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuoteQty(
                                    item.product.id,
                                    item.unitMode,
                                    item.quantity - 1
                                  )
                                }
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-[#FBF9F5] cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-mono tabular-nums text-[#1C1917]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuoteQty(
                                    item.product.id,
                                    item.unitMode,
                                    item.quantity + 1
                                  )
                                }
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-[#FBF9F5] cursor-pointer"
                              >
                                +
                              </button>
                              <span className="font-mono font-semibold text-[#1C1917] tabular-nums w-16 text-right">
                                ${(price * item.quantity).toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-[#E5DFD3] space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-[#44403C]">Total USD</span>
                    <span className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                      ${quoteTotalUsd.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#57534E]">Total BCV (Bs.)</span>
                    <span className="font-mono text-sm font-semibold text-[#9A3412] tabular-nums">
                      {formatBs(quoteTotalUsd)}
                    </span>
                  </div>

                  <div className="no-print flex gap-2 pt-2">
                    <button
                      type="button"
                      disabled={quoteItems.length === 0}
                      onClick={() => window.print()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-[#9A3412] text-white rounded hover:bg-[#7C2D12] disabled:opacity-50 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimir Cotización
                    </button>
                    {quoteItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setQuoteItems([])}
                        className="py-2 px-3 text-xs font-medium border border-[#D6CEBE] text-[#57534E] rounded hover:text-[#1C1917] cursor-pointer"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* VIEW 4: APK ANDROID (ENTRA DIRECTAMENTE EN EL LOGIN) */}
        {currentPage === 'apk' && (
          <div className="max-w-[1200px] mx-auto px-6 py-10">
            <ApkSimulator
              db={db}
              setDb={setDb}
              currentUserId={currentUserId}
              setCurrentUserId={setCurrentUserId}
              bcvRate={bcvRate}
            />
          </div>
        )}
      </main>

      <footer className="no-print border-t border-[#E5DFD3] bg-[#F4F0E8]/50 mt-12">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E]">
          <span>FerreCastor · Ferretería Multirrubro y Suministro Técnico</span>
          <span>Tasa BCV: Bs. {bcvRate.toFixed(2)} / USD</span>
        </div>
      </footer>
    </div>
  );
}
