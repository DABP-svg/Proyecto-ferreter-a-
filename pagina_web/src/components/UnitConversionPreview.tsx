import { useState } from 'react';
import { UNIT_CONVERSION_SAMPLES } from '../data/ferrecastorData';

export default function UnitConversionPreview() {
  const [selectedSku, setSelectedSku] = useState(UNIT_CONVERSION_SAMPLES[0].sku);
  const [saleMode, setSaleMode] = useState<'base' | 'presentation'>('presentation');
  const [quantity, setQuantity] = useState<number>(2);
  const [warehouse, setWarehouse] = useState<'mostrador' | 'deposito'>('mostrador');

  const item =
    UNIT_CONVERSION_SAMPLES.find((sample) => sample.sku === selectedSku) ??
    UNIT_CONVERSION_SAMPLES[0];

  const deductedBase = saleMode === 'base' ? quantity : quantity * item.factor;
  const availableBefore =
    warehouse === 'mostrador' ? item.mostradorStockBase : item.depositoStockBase;
  const remainingAfter = availableBefore - deductedBase;
  const totalPrice = deductedBase * item.unitPriceBase;
  const totalWarehouseAfter =
    item.mostradorStockBase + item.depositoStockBase - deductedBase;
  const triggersAlert = remainingAfter < 0 || totalWarehouseAfter <= item.minStockBase;

  return (
    <div className="my-8 border border-[#E5DFD3] bg-[#FBF9F5]">
      <div className="border-b border-[#E5DFD3] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#78716C]">
            Simulador Operativo · Lógica FerreCastor
          </p>
          <h4 className="font-serif text-lg font-medium text-[#1C1917] mt-0.5">
            Conversión de Unidades y Descuento por Almacén
          </h4>
        </div>
        <span className="text-xs font-mono text-[#57534E] tabular-nums">
          Factor: 1 {item.presentationUnit} = {item.factor} {item.baseUnit}
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white">
        {/* Controls */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="sku-select"
              className="block text-xs font-medium text-[#57534E] mb-1.5"
            >
              Artículo del Catálogo
            </label>
            <select
              id="sku-select"
              value={selectedSku}
              onChange={(e) => setSelectedSku(e.target.value)}
              className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:outline-none focus:border-[#9A3412]"
            >
              {UNIT_CONVERSION_SAMPLES.map((sample) => (
                <option key={sample.sku} value={sample.sku}>
                  {sample.sku} — {sample.product}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                Unidad de Venta
              </span>
              <div className="flex bg-[#EFEAE0] p-1 rounded">
                <button
                  type="button"
                  onClick={() => setSaleMode('base')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    saleMode === 'base'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {item.baseUnit}
                </button>
                <button
                  type="button"
                  onClick={() => setSaleMode('presentation')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                    saleMode === 'presentation'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {item.presentationUnit.split(' ')[0]}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="qty-input"
                className="block text-xs font-medium text-[#57534E] mb-1.5"
              >
                Cantidad a Despachar
              </label>
              <input
                id="qty-input"
                type="number"
                min={1}
                max={250}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#9A3412]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#57534E] mb-1.5">
              Almacén de Salida
            </span>
            <div className="flex bg-[#EFEAE0] p-1 rounded">
              <button
                type="button"
                onClick={() => setWarehouse('mostrador')}
                className={`flex-1 py-1.5 px-3 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  warehouse === 'mostrador'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Piso de Venta (Mostrador)
              </button>
              <button
                type="button"
                onClick={() => setWarehouse('deposito')}
                className={`flex-1 py-1.5 px-3 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  warehouse === 'deposito'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Depósito Principal
              </button>
            </div>
          </div>
        </div>

        {/* Computed Output */}
        <div className="border border-[#E5DFD3] bg-[#FBF9F5] p-4 flex flex-col justify-between">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between items-baseline border-b border-[#E5DFD3] pb-2">
              <span className="text-[#57534E]">Descuento en Unidad Base</span>
              <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                {deductedBase} {item.baseUnit}(s)
              </span>
            </div>
            <div className="flex justify-between items-baseline border-b border-[#E5DFD3] pb-2">
              <span className="text-[#57534E]">Existencia Previa en Almacén</span>
              <span className="font-mono text-[#1C1917] tabular-nums">
                {availableBefore} {item.baseUnit}
              </span>
            </div>
            <div className="flex justify-between items-baseline border-b border-[#E5DFD3] pb-2">
              <span className="text-[#57534E]">Saldo Resultante</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  remainingAfter < 0 ? 'text-[#9A3412]' : 'text-[#1C1917]'
                }`}
              >
                {remainingAfter} {item.baseUnit}
              </span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-[#57534E]">Subtotal Facturado</span>
              <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                ${totalPrice.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E5DFD3] text-xs">
            {remainingAfter < 0 ? (
              <p className="text-[#9A3412] font-medium">
                Bloqueo preventivo: stock insuficiente en {warehouse === 'mostrador' ? 'Mostrador' : 'Depósito'}. Requiere transferencia interna.
              </p>
            ) : triggersAlert ? (
              <p className="text-[#9A3412] font-medium">
                Alerta activa: el inventario consolidado ({totalWarehouseAfter} {item.baseUnit}) alcanzó el stock mínimo de seguridad ({item.minStockBase} {item.baseUnit}).
              </p>
            ) : (
              <p className="text-[#57534E]">
                Operación válida: cobertura suficiente sobre el umbral mínimo ({item.minStockBase} {item.baseUnit}).
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
