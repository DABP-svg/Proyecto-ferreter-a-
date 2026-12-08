import { useState } from 'react';
import { DER_ENTITIES, DerEntity } from '../data/ferrecastorData';

export default function DerExplorer() {
  const [selectedId, setSelectedId] = useState<string>('conversiones_unidad');

  const activeEntity: DerEntity =
    DER_ENTITIES.find((entity) => entity.id === selectedId) ?? DER_ENTITIES[0];

  return (
    <div className="my-8 border border-[#E5DFD3] bg-[#FBF9F5]">
      <div className="border-b border-[#E5DFD3] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#78716C]">
            Figura 2 · Esquema Relacional Interactivo
          </p>
          <h4 className="font-serif text-lg font-medium text-[#1C1917] mt-0.5">
            Modelo Entidad-Relación (DER) de FerreCastor
          </h4>
        </div>
        <div className="flex flex-wrap gap-1 bg-[#EFEAE0] p-1 rounded-md">
          {DER_ENTITIES.map((entity) => {
            const isSelected = entity.id === activeEntity.id;
            return (
              <button
                key={entity.id}
                type="button"
                onClick={() => setSelectedId(entity.id)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#1C1917] font-semibold shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {entity.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Architectural connection diagram */}
      <div className="px-5 py-4 border-b border-[#E5DFD3] bg-white overflow-x-auto">
        <svg
          viewBox="0 0 760 118"
          className="w-full min-w-[580px] h-auto"
          role="img"
          aria-label="Diagrama de relaciones principales entre productos, conversiones, almacenes, cotizaciones y despachos QR"
        >
          {/* Connection lines */}
          <line x1="125" y1="58" x2="215" y2="34" stroke="#D6CEBE" strokeWidth="1.5" />
          <line x1="125" y1="58" x2="215" y2="86" stroke="#D6CEBE" strokeWidth="1.5" />
          <line x1="365" y1="86" x2="435" y2="86" stroke="#D6CEBE" strokeWidth="1.5" />
          <line x1="365" y1="34" x2="435" y2="34" stroke="#D6CEBE" strokeWidth="1.5" />
          <line x1="585" y1="34" x2="635" y2="34" stroke="#D6CEBE" strokeWidth="1.5" />

          {/* Nodes */}
          {[
            { id: 'productos', label: 'productos', sub: 'Catálogo SKU', x: 10, y: 36, w: 120 },
            { id: 'conversiones_unidad', label: 'conversiones_unidad', sub: '1:N Factores', x: 215, y: 12, w: 150 },
            { id: 'inventario_almacen', label: 'inventario_almacen', sub: 'Stock Base', x: 215, y: 64, w: 150 },
            { id: 'almacenes', label: 'almacenes', sub: 'Mostrador / Dep.', x: 435, y: 64, w: 145 },
            { id: 'cotizaciones', label: 'cotizaciones', sub: 'Proforma PDF', x: 435, y: 12, w: 145 },
            { id: 'despachos_qr', label: 'despachos_qr', sub: 'Validación QR', x: 635, y: 12, w: 115 },
          ].map((node) => {
            const active = node.id === activeEntity.id;
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={44}
                  rx={4}
                  fill={active ? '#1C1917' : '#FBF9F5'}
                  stroke={active ? '#9A3412' : '#D6CEBE'}
                  strokeWidth={active ? 1.5 : 1}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + 19}
                  textAnchor="middle"
                  fill={active ? '#FFFFFF' : '#1C1917'}
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2}
                  y={node.y + 34}
                  textAnchor="middle"
                  fill={active ? '#D6CEBE' : '#78716C'}
                  fontSize="9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Entity Detail */}
      <div className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div className="flex items-baseline gap-3">
            <h5 className="font-mono text-base font-semibold text-[#9A3412]">
              {activeEntity.name}
            </h5>
            <span className="text-xs text-[#78716C]">{activeEntity.category}</span>
          </div>
        </div>
        <p className="text-sm text-[#44403C] leading-relaxed mb-4">
          {activeEntity.description}
        </p>

        <div className="overflow-x-auto border border-[#E5DFD3] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DFD3] bg-[#F4F0E8] text-[#57534E]">
                <th className="py-2 px-3 font-medium">Atributo</th>
                <th className="py-2 px-3 font-medium">Tipo SQL</th>
                <th className="py-2 px-3 font-medium">Clave</th>
                <th className="py-2 px-3 font-medium">Descripción</th>
              </tr>
            </thead>
            <tbody>
              {activeEntity.fields.map((field) => (
                <tr key={field.name} className="border-b border-[#F1EDE4] last:border-b-0">
                  <td className="py-2 px-3 font-mono font-medium text-[#1C1917]">{field.name}</td>
                  <td className="py-2 px-3 font-mono text-[#57534E]">{field.type}</td>
                  <td className="py-2 px-3 font-mono text-[#9A3412] font-semibold">
                    {field.key ?? '—'}
                  </td>
                  <td className="py-2 px-3 text-[#44403C]">{field.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E5DFD3] text-xs text-[#57534E] space-y-1">
          {activeEntity.relations.map((rel) => (
            <p key={rel}>Relación · {rel}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
