import { Dispatch, FormEvent, SetStateAction, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  DollarSign,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ApkProduct,
  ApkUserAccount,
  hashCredential,
  INITIAL_APK_ACCOUNTS,
  INITIAL_APK_PRODUCTS,
  INITIAL_PAYROLL,
  PayrollRecord,
} from '../data/apkDatabaseSeed';

const STORAGE_KEY = 'ferrecastor_apk_db_v1';

export interface ApkDbState {
  products: ApkProduct[];
  accounts: ApkUserAccount[];
  payroll: PayrollRecord[];
}

export function loadApkDb(): ApkDbState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ApkDbState;
      if (
        Array.isArray(parsed.products) &&
        parsed.products.length >= 20 &&
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.payroll)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean initial seed
  }
  return {
    products: INITIAL_APK_PRODUCTS,
    accounts: INITIAL_APK_ACCOUNTS,
    payroll: INITIAL_PAYROLL,
  };
}

type AdminTab = 'catalogo' | 'nuevo' | 'inventario' | 'nomina' | 'cerradas';

interface ApkSimulatorProps {
  db?: ApkDbState;
  setDb?: Dispatch<SetStateAction<ApkDbState>>;
  currentUserId?: number | null;
  setCurrentUserId?: Dispatch<SetStateAction<number | null>>;
  bcvRate?: number;
}

export default function ApkSimulator({
  db: externalDb,
  setDb: externalSetDb,
  currentUserId: externalUserId,
  setCurrentUserId: externalSetUserId,
  bcvRate = 54.8,
}: ApkSimulatorProps) {
  const [internalDb, setInternalDb] = useState<ApkDbState>(() => loadApkDb());
  const [internalUserId, setInternalUserId] = useState<number | null>(null);

  const db = externalDb ?? internalDb;
  const setDb = externalSetDb ?? setInternalDb;
  const currentUserId = externalUserId !== undefined ? externalUserId : internalUserId;
  const setCurrentUserId = externalSetUserId ?? setInternalUserId;

  // Unified Login State (NO "Administrador" section/tab)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // App Workspace State
  const [adminTab, setAdminTab] = useState<AdminTab>('catalogo');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('Todos');
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [draftPriceBase, setDraftPriceBase] = useState('');
  const [draftPricePres, setDraftPricePres] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // New Product Form State
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newDept, setNewDept] = useState<ApkProduct['department']>('Herramientas');
  const [newSpecs, setNewSpecs] = useState('');
  const [newBaseUnit, setNewBaseUnit] = useState('Pieza');
  const [newPresUnit, setNewPresUnit] = useState('Caja (10 pzas)');
  const [newFactor, setNewFactor] = useState('10');
  const [newPriceBase, setNewPriceBase] = useState('12.50');
  const [newPricePres, setNewPricePres] = useState('118.00');
  const [newStockMostrador, setNewStockMostrador] = useState('15');
  const [newStockDeposito, setNewStockDeposito] = useState('60');
  const [newMinStock, setNewMinStock] = useState('20');

  // Payroll Form State
  const [payEmployeeId, setPayEmployeeId] = useState<number>(0);
  const [payPeriod, setPayPeriod] = useState('Quincena 2 · Dic 2026');
  const [payBonus, setPayBonus] = useState('35');
  const [payDeduction, setPayDeduction] = useState('25');

  // Closed Account Promotion State
  const [promoteDeptMap, setPromoteDeptMap] = useState<Record<number, string>>({});
  const [promoteSalaryMap, setPromoteSalaryMap] = useState<Record<number, string>>({});

  // Client Quote Cart State
  const [cartQuantities, setCartQuantities] = useState<Record<number, number>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  const currentUser = db.accounts.find((a) => a.id === currentUserId) ?? null;

  const notify = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3500);
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      setAuthError('Ingresa tu usuario y contraseña.');
      return;
    }

    const found = db.accounts.find(
      (acc) => acc.username.toLowerCase() === cleanUser
    );

    if (!found || found.passwordHash !== hashCredential(password)) {
      setAuthError('Credenciales inválidas. Verifica usuario y contraseña.');
      return;
    }

    if (found.status === 'CERRADA') {
      setAuthError(
        'Esta cuenta está cerrada y no tiene acceso al sistema. Un usuario autorizado debe reactivarla.'
      );
      return;
    }

    setCurrentUserId(found.id);
    setUsername('');
    setPassword('');
    setAdminTab('catalogo');
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password || !regFullName.trim() || !regEmail.trim()) {
      setAuthError('Completa todos los campos obligatorios.');
      return;
    }

    if (db.accounts.some((a) => a.username.toLowerCase() === cleanUser)) {
      setAuthError('Ese nombre de usuario ya existe.');
      return;
    }

    const nextId = Math.max(0, ...db.accounts.map((a) => a.id)) + 1;
    const newAccount: ApkUserAccount = {
      id: nextId,
      username: cleanUser,
      passwordHash: hashCredential(password),
      fullName: regFullName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim() || '+57 300 000 0000',
      role: 'CLIENTE',
      status: 'ACTIVA',
    };

    setDb((prev) => ({ ...prev, accounts: [...prev.accounts, newAccount] }));
    setAuthMode('login');
    setPassword('');
    setRegFullName('');
    setRegEmail('');
    setRegPhone('');
    setAuthNotice('Cuenta creada correctamente. Ya puedes iniciar sesión.');
  };

  const handleResetDatabase = () => {
    const fresh: ApkDbState = {
      products: INITIAL_APK_PRODUCTS,
      accounts: INITIAL_APK_ACCOUNTS,
      payroll: INITIAL_PAYROLL,
    };
    setDb(fresh);
    setCurrentUserId(null);
    setCartQuantities({});
    notify('Base de datos restaurada con 22 productos y cuentas iniciales.');
  };

  const handleCreateProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!newSku.trim() || !newName.trim() || !newBrand.trim()) return;

    const nextId = Math.max(0, ...db.products.map((p) => p.id)) + 1;
    const product: ApkProduct = {
      id: nextId,
      sku: newSku.trim().toUpperCase(),
      name: newName.trim(),
      brand: newBrand.trim(),
      department: newDept,
      specs: newSpecs.trim() || 'Especificación técnica estándar',
      baseUnit: newBaseUnit.trim() || 'Pieza',
      presentationUnit: newPresUnit.trim() || 'Unidad',
      conversionFactor: Math.max(1, Number(newFactor) || 1),
      priceBase: Math.max(0.01, Number(newPriceBase) || 1),
      pricePresentation: Math.max(0.01, Number(newPricePres) || 1),
      stockMostrador: Math.max(0, Number(newStockMostrador) || 0),
      stockDeposito: Math.max(0, Number(newStockDeposito) || 0),
      minStock: Math.max(0, Number(newMinStock) || 0),
      published: true,
    };

    setDb((prev) => ({ ...prev, products: [product, ...prev.products] }));
    setNewSku('');
    setNewName('');
    setNewBrand('');
    setNewSpecs('');
    setAdminTab('catalogo');
    notify(`Producto ${product.sku} publicado en el catálogo de la app.`);
  };

  const handleSavePrice = (productId: number) => {
    const pBase = Number(draftPriceBase);
    const pPres = Number(draftPricePres);
    if (!(pBase > 0) || !(pPres > 0)) return;

    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId
          ? { ...p, priceBase: Number(pBase.toFixed(2)), pricePresentation: Number(pPres.toFixed(2)) }
          : p
      ),
    }));
    setEditingPriceId(null);
    notify('Precios actualizados en base de datos.');
  };

  const handleTogglePublish = (productId: number) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, published: !p.published } : p
      ),
    }));
  };

  const handleAdjustStock = (
    productId: number,
    location: 'stockMostrador' | 'stockDeposito',
    delta: number
  ) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        return { ...p, [location]: Math.max(0, p[location] + delta) };
      }),
    }));
  };

  const handlePayPayroll = (recordId: number) => {
    const today = new Date().toISOString().slice(0, 10);
    setDb((prev) => ({
      ...prev,
      payroll: prev.payroll.map((r) =>
        r.id === recordId ? { ...r, status: 'PAGADO', paidAt: today } : r
      ),
    }));
    notify('Pago de nómina confirmado y registrado.');
  };

  const handleCreatePayroll = (e: FormEvent) => {
    e.preventDefault();
    const employees = db.accounts.filter(
      (a) => a.role === 'EMPLEADO' && a.status === 'ACTIVA'
    );
    const target =
      employees.find((emp) => emp.id === payEmployeeId) ?? employees[0];
    if (!target) return;

    const base = target.baseSalary ?? 650;
    const bonuses = Math.max(0, Number(payBonus) || 0);
    const deductions = Math.max(0, Number(payDeduction) || 0);
    const nextId = Math.max(0, ...db.payroll.map((p) => p.id)) + 1;

    const entry: PayrollRecord = {
      id: nextId,
      employeeId: target.id,
      employeeName: target.fullName,
      roleTitle: target.department ?? 'Operario FerreCastor',
      period: payPeriod.trim() || 'Periodo Actual',
      baseSalary: base,
      bonuses,
      deductions,
      netPay: Number((base + bonuses - deductions).toFixed(2)),
      status: 'PAGADO',
      paidAt: new Date().toISOString().slice(0, 10),
    };

    setDb((prev) => ({ ...prev, payroll: [entry, ...prev.payroll] }));
    notify(`Nómina pagada a ${target.fullName} ($${entry.netPay.toFixed(2)}).`);
  };

  const handlePromoteClosedAccount = (accountId: number) => {
    const assignedDept = promoteDeptMap[accountId] || 'Mostrador Técnico';
    const assignedSalary = Math.max(300, Number(promoteSalaryMap[accountId] || '680'));

    setDb((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              status: 'ACTIVA',
              role: 'EMPLEADO',
              department: assignedDept,
              baseSalary: assignedSalary,
              closedReason: undefined,
              closedAt: undefined,
            }
          : acc
      ),
    }));
    notify('Cuenta reactivada como Empleado con acceso completo al sistema.');
  };

  const handleCloseOwnAccount = () => {
    if (!currentUser || currentUser.role === 'ADMIN') return;
    const today = new Date().toISOString().slice(0, 10);
    setDb((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              status: 'CERRADA',
              closedReason: 'Cuenta cerrada voluntariamente por el usuario',
              closedAt: today,
            }
          : acc
      ),
    }));
    setCurrentUserId(null);
    setAuthNotice('Tu cuenta fue cerrada. Solo un usuario autorizado puede convertirla en empleado.');
  };

  const filteredProducts = db.products.filter((p) => {
    const matchesSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept =
      departmentFilter === 'Todos' || p.department === departmentFilter;
    const visibleToUser =
      currentUser?.role === 'ADMIN' || currentUser?.role === 'EMPLEADO' || p.published;
    return matchesSearch && matchesDept && visibleToUser;
  });

  const activeEmployees = db.accounts.filter(
    (a) => a.role === 'EMPLEADO' && a.status === 'ACTIVA'
  );
  const closedAccounts = db.accounts.filter((a) => a.status === 'CERRADA');
  const lowStockCount = db.products.filter(
    (p) => p.stockMostrador + p.stockDeposito <= p.minStock
  ).length;

  return (
    <div className="bg-white border border-[#E5DFD3]">
      <div className="px-6 py-4 border-b border-[#E5DFD3] bg-[#F4F0E8]/70 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
            APK Android FerreCastor · Base Autónoma ({db.products.length} Productos)
          </p>
          <h2 className="font-serif text-xl font-medium text-[#1C1917] mt-0.5">
            {currentUser
              ? 'Aplicación Android — Panel de Control y Operación'
              : 'Aplicación Android — Inicio de Sesión Unificado'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentUser && (
            <span className="text-xs font-mono text-[#44403C]">
              Sesión: <strong className="text-[#1C1917]">{currentUser.username}</strong> ({currentUser.role})
            </span>
          )}
          <button
            type="button"
            onClick={handleResetDatabase}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] bg-white text-[#57534E] hover:text-[#1C1917] rounded cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restaurar Base (22 productos)
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => setCurrentUserId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C1917] text-white rounded hover:bg-[#292524] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cerrar Sesión
            </button>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div className="px-6 py-2.5 bg-[#FBF9F5] border-b border-[#E5DFD3] text-xs font-medium text-[#9A3412] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Unauthenticated Unified Login Screen — enters directly on Login (ZERO "Administrador" section) */}
      {!currentUser ? (
        <div className="p-6 sm:p-10 flex justify-center">
          <div className="w-full max-w-sm border border-[#1C1917] rounded-2xl bg-[#FBF9F5] p-6 shadow-sm">
            <div className="text-center pb-5 border-b border-[#E5DFD3]">
              <p className="font-serif text-2xl font-semibold text-[#1C1917]">FerreCastor</p>
              <p className="text-xs text-[#57534E] mt-1">
                {authMode === 'login'
                  ? 'Inicia sesión con tu usuario del sistema'
                  : 'Registro de nueva cuenta'}
              </p>
            </div>

            {authMode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="apk-user" className="block text-xs font-medium text-[#44403C] mb-1">
                    Usuario
                  </label>
                  <input
                    id="apk-user"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nombre de usuario"
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                <div>
                  <label htmlFor="apk-pass" className="block text-xs font-medium text-[#44403C] mb-1">
                    Contraseña
                  </label>
                  <input
                    id="apk-pass"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu clave"
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-[#9A3412] font-medium leading-relaxed">{authError}</p>
                )}
                {authNotice && (
                  <p className="text-xs text-[#14532D] font-medium leading-relaxed">{authNotice}</p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-medium bg-[#9A3412] text-white rounded hover:bg-[#7C2D12] transition-colors cursor-pointer"
                >
                  Ingresar a la Aplicación
                </button>

                <div className="pt-3 border-t border-[#E5DFD3] text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                  >
                    ¿No tienes cuenta? Regístrate aquí
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-[#44403C] mb-1">
                    Nombre completo
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-user" className="block text-xs font-medium text-[#44403C] mb-1">
                    Usuario
                  </label>
                  <input
                    id="reg-user"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-[#44403C] mb-1">
                    Correo electrónico
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-medium text-[#44403C] mb-1">
                    Teléfono
                  </label>
                  <input
                    id="reg-phone"
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-pass" className="block text-xs font-medium text-[#44403C] mb-1">
                    Contraseña
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-sm rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                {authError && <p className="text-xs text-[#9A3412] font-medium">{authError}</p>}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-medium bg-[#1C1917] text-white rounded hover:bg-[#292524] transition-colors cursor-pointer"
                >
                  Crear Cuenta
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                  >
                    Volver a iniciar sesión
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        /* Authenticated App Shell */
        <div>
          {/* Navigation Bar inside APK Simulator */}
          <div className="px-6 py-3 border-b border-[#E5DFD3] bg-[#FBF9F5] flex flex-wrap items-center justify-between gap-4">
            {currentUser.role === 'ADMIN' ? (
              <div className="flex flex-wrap gap-1 bg-[#EFEAE0] p-1 rounded">
                {[
                  { id: 'catalogo' as AdminTab, label: `Publicado (${db.products.length})`, icon: Package },
                  { id: 'nuevo' as AdminTab, label: 'Postear Producto', icon: Plus },
                  { id: 'inventario' as AdminTab, label: `Inventario (${lowStockCount} alertas)`, icon: AlertTriangle },
                  { id: 'nomina' as AdminTab, label: 'Pagos de Nómina', icon: Wallet },
                  { id: 'cerradas' as AdminTab, label: `Cuentas Cerradas (${closedAccounts.length})`, icon: Users },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = adminTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAdminTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#1C1917] shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-4 text-xs text-[#44403C]">
                <span>
                  Bienvenido, <strong className="text-[#1C1917]">{currentUser.fullName}</strong>
                </span>
                {currentUser.department && (
                  <span>Área: {currentUser.department}</span>
                )}
              </div>
            )}

            {currentUser.role !== 'ADMIN' && (
              <button
                type="button"
                onClick={handleCloseOwnAccount}
                className="text-xs text-[#9A3412] hover:underline cursor-pointer"
              >
                Cerrar mi cuenta
              </button>
            )}
          </div>

          {/* ADMIN TAB: CATALOGO PUBLICADO + CAMBIAR PRECIOS */}
          {(currentUser.role !== 'ADMIN' || adminTab === 'catalogo') && (
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="relative flex-1 min-w-[240px] max-w-md">
                  <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por SKU, producto o marca..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#D6CEBE] bg-[#FBF9F5] rounded focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                <div className="flex flex-wrap gap-1 bg-[#EFEAE0] p-1 rounded">
                  {['Todos', 'Herramientas', 'Electricidad', 'Plomería', 'Construcción', 'Pintura', 'Cerrajería'].map(
                    (dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setDepartmentFilter(dept)}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                          departmentFilter === dept
                            ? 'bg-white text-[#1C1917] shadow-xs'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {dept}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProducts.map((product) => {
                  const totalStock = product.stockMostrador + product.stockDeposito;
                  const isEditing = editingPriceId === product.id;

                  return (
                    <div
                      key={product.id}
                      className="border border-[#E5DFD3] bg-[#FBF9F5] p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#78716C]">
                          <span className="text-[#9A3412] font-semibold">{product.sku}</span>
                          <span>
                            {product.department} · {product.brand}
                          </span>
                        </div>
                        <h4 className="font-serif text-base font-medium text-[#1C1917] mt-1.5 leading-snug">
                          {product.name}
                        </h4>
                        <p className="text-xs text-[#57534E] mt-1">{product.specs}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E5DFD3] space-y-2.5">
                        {isEditing ? (
                          <div className="space-y-2 bg-white p-2.5 border border-[#D6CEBE]">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] text-[#57534E]">
                                  Precio {product.baseUnit}
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={draftPriceBase}
                                  onChange={(e) => setDraftPriceBase(e.target.value)}
                                  className="w-full border border-[#D6CEBE] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#57534E]">
                                  Precio {product.presentationUnit.split(' ')[0]}
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={draftPricePres}
                                  onChange={(e) => setDraftPricePres(e.target.value)}
                                  className="w-full border border-[#D6CEBE] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingPriceId(null)}
                                className="px-2 py-1 text-xs text-[#57534E] cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSavePrice(product.id)}
                                className="px-2.5 py-1 text-xs bg-[#1C1917] text-white rounded cursor-pointer"
                              >
                                Guardar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-baseline justify-between">
                            <div>
                              <span className="font-mono text-base font-semibold text-[#1C1917] tabular-nums">
                                ${product.priceBase.toFixed(2)}
                              </span>
                              <span className="text-xs text-[#57534E]"> / {product.baseUnit}</span>
                              <span className="block font-mono text-[11px] text-[#9A3412] tabular-nums">
                                Bs. {(product.priceBase * bcvRate).toFixed(2)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="font-mono text-xs font-medium text-[#44403C] tabular-nums">
                                ${product.pricePresentation.toFixed(2)}
                              </span>
                              <span className="text-[11px] text-[#78716C] block">
                                {product.presentationUnit}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="font-mono text-[#57534E] tabular-nums">
                            Stock: {totalStock} {product.baseUnit}
                          </span>

                          {currentUser.role === 'ADMIN' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPriceId(product.id);
                                  setDraftPriceBase(String(product.priceBase));
                                  setDraftPricePres(String(product.pricePresentation));
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                              >
                                <DollarSign className="w-3 h-3" />
                                Precio
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(product.id)}
                                className="text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                              >
                                {product.published ? 'Ocultar' : 'Publicar'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setCartQuantities((prev) => ({
                                    ...prev,
                                    [product.id]: (prev[product.id] ?? 0) + 1,
                                  }))
                                }
                                className="px-2.5 py-1 text-xs bg-[#1C1917] text-white rounded cursor-pointer"
                              >
                                Cotizar ({cartQuantities[product.id] ?? 0})
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ADMIN TAB: POSTEAR NUEVO PRODUCTO */}
          {currentUser.role === 'ADMIN' && adminTab === 'nuevo' && (
            <form onSubmit={handleCreateProduct} className="p-6 max-w-3xl space-y-5">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                  Publicar Nuevo Producto en FerreCastor
                </h3>
                <p className="text-xs text-[#57534E] mt-1">
                  El artículo quedará disponible de inmediato en el catálogo de la aplicación móvil y en la tabla de inventario.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">SKU</label>
                  <input
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="EJ: HER-SIE-185"
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Nombre Técnico</label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Sierra Circular 7-1/4'' 1800W"
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Marca</label>
                  <input
                    required
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    placeholder="Bosch / DeWalt"
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Departamento</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as ApkProduct['department'])}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  >
                    <option value="Herramientas">Herramientas</option>
                    <option value="Electricidad">Electricidad</option>
                    <option value="Plomería">Plomería</option>
                    <option value="Construcción">Construcción</option>
                    <option value="Pintura">Pintura</option>
                    <option value="Cerrajería">Cerrajería</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Especificaciones</label>
                  <input
                    value={newSpecs}
                    onChange={(e) => setNewSpecs(e.target.value)}
                    placeholder="110V · Rosca 1/2''"
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Unidad Base</label>
                  <input
                    value={newBaseUnit}
                    onChange={(e) => setNewBaseUnit(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Presentación</label>
                  <input
                    value={newPresUnit}
                    onChange={(e) => setNewPresUnit(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Factor</label>
                  <input
                    type="number"
                    min={1}
                    value={newFactor}
                    onChange={(e) => setNewFactor(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Precio Base ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPriceBase}
                    onChange={(e) => setNewPriceBase(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Precio Pres. ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPricePres}
                    onChange={(e) => setNewPricePres(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Stock Mostrador</label>
                  <input
                    type="number"
                    min={0}
                    value={newStockMostrador}
                    onChange={(e) => setNewStockMostrador(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Stock Depósito</label>
                  <input
                    type="number"
                    min={0}
                    value={newStockDeposito}
                    onChange={(e) => setNewStockDeposito(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    min={0}
                    value={newMinStock}
                    onChange={(e) => setNewMinStock(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono rounded"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#9A3412] text-white rounded hover:bg-[#7C2D12] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Publicar Producto en la App
              </button>
            </form>
          )}

          {/* ADMIN TAB: REVISAR INVENTARIO */}
          {currentUser.role === 'ADMIN' && adminTab === 'inventario' && (
            <div className="p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                    Control de Inventario Multialmacén ({db.products.length} Referencias)
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Ajusta existencias en Mostrador o Depósito y supervisa alertas de stock mínimo de seguridad.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#9A3412] font-medium">
                  {lowStockCount} artículos requieren reposición
                </span>
              </div>

              <div className="overflow-x-auto border border-[#E5DFD3]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#1C1917] text-white">
                      <th className="py-2.5 px-3 font-medium">SKU</th>
                      <th className="py-2.5 px-3 font-medium">Producto</th>
                      <th className="py-2.5 px-3 font-medium text-right">Mostrador</th>
                      <th className="py-2.5 px-3 font-medium text-right">Depósito</th>
                      <th className="py-2.5 px-3 font-medium text-right">Total / Mín.</th>
                      <th className="py-2.5 px-3 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.products.map((p) => {
                      const total = p.stockMostrador + p.stockDeposito;
                      const isLow = total <= p.minStock;
                      return (
                        <tr key={p.id} className="border-b border-[#E5DFD3] last:border-b-0 even:bg-[#FBF9F5]">
                          <td className="py-2.5 px-3 font-mono text-[#9A3412]">{p.sku}</td>
                          <td className="py-2.5 px-3 text-[#1C1917] font-medium">
                            {p.name}
                            <span className="block text-[11px] font-normal text-[#78716C]">
                              Unidad base: {p.baseUnit}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, 'stockMostrador', -5)}
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-white cursor-pointer"
                              >
                                -5
                              </button>
                              <span className="w-10 text-center">{p.stockMostrador}</span>
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, 'stockMostrador', 5)}
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-white cursor-pointer"
                              >
                                +5
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, 'stockDeposito', -10)}
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-white cursor-pointer"
                              >
                                -10
                              </button>
                              <span className="w-12 text-center">{p.stockDeposito}</span>
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, 'stockDeposito', 10)}
                                className="px-1.5 py-0.5 border border-[#D6CEBE] bg-white cursor-pointer"
                              >
                                +10
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {total} / {p.minStock}
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            {isLow ? (
                              <span className="text-[#9A3412]">Reabastecer</span>
                            ) : (
                              <span className="text-[#44403C]">Óptimo</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADMIN TAB: PAGOS DE NÓMINA */}
          {currentUser.role === 'ADMIN' && adminTab === 'nomina' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                  Gestión de Pagos de Nómina
                </h3>
                <p className="text-xs text-[#57534E] mt-1">
                  Emite y registra pagos quincenales o mensuales para los empleados activos (incluyendo cuentas cerradas promovidas a empleado).
                </p>
              </div>

              <form
                onSubmit={handleCreatePayroll}
                className="p-4 border border-[#E5DFD3] bg-[#FBF9F5] grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Empleado Activo
                  </label>
                  <select
                    value={payEmployeeId || (activeEmployees[0]?.id ?? 0)}
                    onChange={(e) => setPayEmployeeId(Number(e.target.value))}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-xs rounded"
                  >
                    {activeEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName} — {emp.department ?? 'Empleado'} (Base ${emp.baseSalary ?? 650})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">Periodo</label>
                  <input
                    value={payPeriod}
                    onChange={(e) => setPayPeriod(e.target.value)}
                    className="w-full border border-[#D6CEBE] bg-white px-3 py-2 text-xs rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">Bono ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={payBonus}
                      onChange={(e) => setPayBonus(e.target.value)}
                      className="w-full border border-[#D6CEBE] bg-white px-2 py-2 text-xs font-mono rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">Desc. ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={payDeduction}
                      onChange={(e) => setPayDeduction(e.target.value)}
                      className="w-full border border-[#D6CEBE] bg-white px-2 py-2 text-xs font-mono rounded"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 text-xs font-medium bg-[#9A3412] text-white rounded hover:bg-[#7C2D12] cursor-pointer whitespace-nowrap"
                >
                  Pagar Nómina
                </button>
              </form>

              <div className="overflow-x-auto border border-[#E5DFD3]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#1C1917] text-white">
                      <th className="py-2.5 px-3 font-medium">Empleado</th>
                      <th className="py-2.5 px-3 font-medium">Área</th>
                      <th className="py-2.5 px-3 font-medium">Periodo</th>
                      <th className="py-2.5 px-3 font-medium text-right">Base</th>
                      <th className="py-2.5 px-3 font-medium text-right">Bonos</th>
                      <th className="py-2.5 px-3 font-medium text-right">Neto</th>
                      <th className="py-2.5 px-3 font-medium">Estado / Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.payroll.map((rec) => (
                      <tr key={rec.id} className="border-b border-[#E5DFD3] last:border-b-0 even:bg-[#FBF9F5]">
                        <td className="py-2.5 px-3 font-medium text-[#1C1917]">{rec.employeeName}</td>
                        <td className="py-2.5 px-3 text-[#57534E]">{rec.roleTitle}</td>
                        <td className="py-2.5 px-3 text-[#44403C]">{rec.period}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">${rec.baseSalary.toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">${rec.bonuses.toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#1C1917]">
                          ${rec.netPay.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3">
                          {rec.status === 'PAGADO' ? (
                            <span className="text-[#14532D] font-medium">
                              Pagado ({rec.paidAt})
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePayPayroll(rec.id)}
                              className="px-2.5 py-1 text-xs font-medium bg-[#1C1917] text-white rounded cursor-pointer"
                            >
                              Registrar Pago
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADMIN TAB: CUENTAS CERRADAS -> VOLVER EMPLEADO Y DAR ACCESO */}
          {currentUser.role === 'ADMIN' && adminTab === 'cerradas' && (
            <div className="p-6 space-y-5">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#1C1917]">
                  Cuentas Cerradas y Habilitación de Empleados
                </h3>
                <p className="text-xs text-[#57534E] mt-1">
                  Selecciona cualquier cuenta cerrada para convertirla en Empleado, asignarle área y salario, y habilitar inmediatamente su acceso al sistema FerreCastor.
                </p>
              </div>

              {closedAccounts.length === 0 ? (
                <div className="p-6 border border-[#E5DFD3] bg-[#FBF9F5] text-sm text-[#57534E]">
                  No hay cuentas cerradas pendientes de revisión en este momento.
                </div>
              ) : (
                <div className="space-y-3">
                  {closedAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="border border-[#E5DFD3] bg-[#FBF9F5] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3 text-xs font-mono">
                          <span className="text-[#9A3412] font-semibold">@{acc.username}</span>
                          <span className="text-[#78716C]">Cerrada: {acc.closedAt ?? 'N/D'}</span>
                          <span className="text-[#57534E]">Rol previo: {acc.role}</span>
                        </div>
                        <h4 className="font-serif text-base font-medium text-[#1C1917]">
                          {acc.fullName}
                        </h4>
                        <p className="text-xs text-[#57534E]">
                          {acc.email} · {acc.phone} · Motivo: {acc.closedReason ?? 'Baja registrada'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Área para ${acc.fullName}`}
                          value={promoteDeptMap[acc.id] ?? 'Mostrador Técnico'}
                          onChange={(e) =>
                            setPromoteDeptMap((prev) => ({ ...prev, [acc.id]: e.target.value }))
                          }
                          className="border border-[#D6CEBE] bg-white px-2.5 py-1.5 text-xs rounded"
                        >
                          <option value="Mostrador Técnico">Mostrador Técnico</option>
                          <option value="Almacén Carga Pesada">Almacén Carga Pesada</option>
                          <option value="Despacho QR">Despacho QR</option>
                          <option value="Ventas Retail">Ventas Retail</option>
                        </select>

                        <input
                          type="number"
                          min={300}
                          aria-label={`Salario base para ${acc.fullName}`}
                          value={promoteSalaryMap[acc.id] ?? String(acc.baseSalary ?? 680)}
                          onChange={(e) =>
                            setPromoteSalaryMap((prev) => ({ ...prev, [acc.id]: e.target.value }))
                          }
                          className="w-24 border border-[#D6CEBE] bg-white px-2.5 py-1.5 text-xs font-mono rounded"
                          placeholder="Salario"
                        />

                        <button
                          type="button"
                          onClick={() => handlePromoteClosedAccount(acc.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C1917] text-white rounded hover:bg-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Volver Empleado y Dar Acceso
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Active Employees Summary */}
              <div className="pt-4 border-t border-[#E5DFD3]">
                <h4 className="font-serif text-base font-medium text-[#1C1917] mb-3 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#9A3412]" />
                  Empleados Activos con Acceso ({activeEmployees.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeEmployees.map((emp) => (
                    <div key={emp.id} className="p-3 border border-[#E5DFD3] bg-white text-xs">
                      <p className="font-medium text-[#1C1917]">{emp.fullName}</p>
                      <p className="font-mono text-[#9A3412] mt-0.5">@{emp.username}</p>
                      <p className="text-[#57534E] mt-1">
                        {emp.department} · Base ${emp.baseSalary ?? 680}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
