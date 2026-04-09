import { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload, FileSpreadsheet, X, CheckCircle, AlertCircle,
  Loader2, PlayCircle, Trash2, Info,
} from 'lucide-react';
import { type FileType } from '../../lib/xlsxParser';
import {
  buildShopeeCommissions, buildMLCommissions,
  extractSellerPayments, buildCommissionReport,
} from '../../lib/commissionEngine';
import { useReport } from '../../contexts/useReport';

// ── Tipos ──────────────────────────────────────────────────────────────────

type ParseStatus = 'idle' | 'detecting' | 'parsing' | 'done' | 'error';

interface FileEntry {
  id: string;
  file: File;
  fileType: FileType | 'unknown';
  parseStatus: ParseStatus;
  error?: string;
  rowCount?: number;
}

const FILE_TYPE_LABELS: Record<FileType | 'unknown', { label: string; color: string; badge: string }> = {
  shopee_wallet:  { label: 'Carteira Shopee',       color: 'text-orange-600', badge: 'bg-orange-100 text-orange-700' },
  shopee_orders:  { label: 'Pedidos Shopee',         color: 'text-orange-500', badge: 'bg-orange-50 text-orange-600' },
  ml_orders:      { label: 'Vendas Mercado Livre',   color: 'text-yellow-600', badge: 'bg-yellow-100 text-yellow-700' },
  ml_statement:   { label: 'Extrato Mercado Pago',   color: 'text-blue-600',   badge: 'bg-blue-100 text-blue-700' },
  unknown:        { label: 'Tipo desconhecido',       color: 'text-gray-400',   badge: 'bg-gray-100 text-gray-500' },
};

const INSTRUCTIONS = [
  {
    channel: '🟠 Shopee',
    files: [
      { name: 'Carteira / Wallet', hint: 'my_balance_transaction_report_shopee_*.xlsx', desc: 'Painel Shopee → Finanças → Relatório da Carteira' },
      { name: 'Relatório de Pedidos', hint: 'Order_all_*.xlsx', desc: 'Painel Shopee → Meus Pedidos → Exportar' },
    ],
  },
  {
    channel: '🟡 Mercado Livre',
    files: [
      { name: 'Relatório de Vendas', hint: 'vendas_do_mercado_livre_*.xlsx', desc: 'ML Sellers → Relatórios → Vendas' },
      { name: 'Extrato Mercado Pago', hint: 'extrato_mercado_livre_pago_*.xlsx', desc: 'Mercado Pago → Conta → Extrato (1 por mês)' },
    ],
  },
];

// ── Componente ────────────────────────────────────────────────────────────

export default function EncarregadoUpload() {
  const { datasets, addDataset, removeDataset, clearDatasets, report, setReport, sellers, activeSellerId } = useReport();
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [generating, setGenerating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Web Worker ────────────────────────────────────────────────────────────
  const workerRef  = useRef<Worker | null>(null);
  const pendingRef = useRef<Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>>(new Map());

  useEffect(() => {
    const worker = new Worker(
      new URL('../../lib/xlsxWorker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.onmessage = (e: MessageEvent<{ id: string; ok: boolean; result?: unknown; error?: string }>) => {
      const cb = pendingRef.current.get(e.data.id);
      if (!cb) return;
      pendingRef.current.delete(e.data.id);
      if (e.data.ok) cb.resolve(e.data.result);
      else cb.reject(new Error(e.data.error ?? 'Worker error'));
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  const callWorker = useCallback(<T,>(msg: Record<string, unknown> & { id: string }): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      pendingRef.current.set(msg.id, { resolve: resolve as (v: unknown) => void, reject });
      workerRef.current!.postMessage(msg);
    }), []);

  const activeSeller = sellers.find((s) => s.id === activeSellerId) ?? sellers[0] ?? null;

  // ── Adicionar arquivos ──────────────────────────────────────────────────
  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newEntries: FileEntry[] = Array.from(files).map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      fileType: 'unknown',
      parseStatus: 'detecting',
    }));
    setEntries((prev) => [...prev, ...newEntries]);

    // Detectar todos em paralelo no worker — não bloqueia a UI
    newEntries.forEach((entry) => {
      callWorker<FileType>({ id: entry.id, op: 'detect', file: entry.file })
        .then((ft) =>
          setEntries((prev) =>
            prev.map((e) => e.id === entry.id ? { ...e, fileType: ft, parseStatus: 'idle' } : e)
          )
        )
        .catch(() =>
          setEntries((prev) =>
            prev.map((e) => e.id === entry.id ? { ...e, fileType: 'unknown', parseStatus: 'idle' } : e)
          )
        );
    });
  }, [callWorker]);

  // ── Processar arquivo individual ────────────────────────────────────────
  const processEntry = useCallback(async (id: string) => {
    const entry = entries.find((e) => e.id === id);
    if (!entry || entry.parseStatus === 'parsing' || entry.fileType === 'unknown') return;

    setEntries((prev) => prev.map((e) => e.id === id ? { ...e, parseStatus: 'parsing' } : e));

    try {
      const rows = await callWorker<unknown[]>({
        id: `parse-${id}`,
        op: 'parse',
        file: entry.file,
        fileType: entry.fileType as Exclude<FileType, 'unknown'>,
      });

      const periodKey = guessPeriodKey(entry.file.name);
      addDataset({
        id,
        fileName: entry.file.name,
        fileType: entry.fileType as Exclude<FileType, 'unknown'>,
        uploadedAt: new Date().toISOString(),
        periodKey,
        rowCount: rows.length,
        rawData: rows,
      });

      setEntries((prev) =>
        prev.map((e) => e.id === id ? { ...e, parseStatus: 'done', rowCount: rows.length } : e)
      );
    } catch (err) {
      setEntries((prev) =>
        prev.map((e) => e.id === id ? { ...e, parseStatus: 'error', error: String(err) } : e)
      );
    }
  }, [entries, addDataset, callWorker]);

  const processAll = useCallback(() => {
    entries
      .filter((e) => e.parseStatus === 'idle' && e.fileType !== 'unknown')
      .forEach((e) => processEntry(e.id));
  }, [entries, processEntry]);

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    removeDataset(id);
  };

  // ── Gerar relatório ─────────────────────────────────────────────────────
  const generateReport = useCallback(async () => {
    setGenerating(true);
    try {
      const shopeeWallets = datasets
        .filter((d) => d.fileType === 'shopee_wallet')
        .flatMap((d) => d.rawData) as import('../../lib/xlsxParser').ShopeeWalletRow[];
      const shopeeOrders = datasets
        .filter((d) => d.fileType === 'shopee_orders')
        .flatMap((d) => d.rawData) as import('../../lib/xlsxParser').ShopeeOrderRow[];
      const mlOrders = datasets
        .filter((d) => d.fileType === 'ml_orders')
        .flatMap((d) => d.rawData) as import('../../lib/xlsxParser').MLOrderRow[];
      const mlStatements = datasets
        .filter((d) => d.fileType === 'ml_statement')
        .flatMap((d) => d.rawData) as import('../../lib/xlsxParser').MLStatementRow[];

      if (!activeSeller) throw new Error('Nenhum vendedor configurado. Acesse Config. Comissões primeiro.');

      const shopeeEntries = buildShopeeCommissions(shopeeWallets, shopeeOrders, activeSeller.pct);
      const mlEntries     = buildMLCommissions(mlStatements, mlOrders, activeSeller.pct);
      const payments      = extractSellerPayments(mlStatements, activeSeller.bankAliases);

      const r = buildCommissionReport(
        activeSeller.id,
        activeSeller.name,
        activeSeller.pct,
        shopeeEntries,
        mlEntries,
        payments,
      );

      setReport(r);
    } finally {
      setGenerating(false);
    }
  }, [datasets, activeSeller, setReport]);

  // ── Derivados ───────────────────────────────────────────────────────────
  const pendingCount = entries.filter((e) => e.parseStatus === 'idle' && e.fileType !== 'unknown').length;
  const hasDatasets  = datasets.length > 0;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload de Relatórios</h1>
        <p className="text-gray-500 text-sm mt-1">
          Faça upload das planilhas de vendas e extratos para gerar o relatório de comissões
        </p>
      </div>

      {/* Instruções de quais arquivos enviar */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-blue-800 font-semibold">
          <Info size={16} />
          Quais arquivos enviar?
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {INSTRUCTIONS.map((inst) => (
            <div key={inst.channel} className="space-y-2">
              <p className="text-sm font-semibold text-blue-900">{inst.channel}</p>
              {inst.files.map((f) => (
                <div key={f.name} className="bg-white rounded-xl p-3 border border-blue-100">
                  <p className="text-xs font-semibold text-gray-800">{f.name}</p>
                  <p className="text-xs text-blue-600 font-mono mt-0.5">{f.hint}</p>
                  <p className="text-xs text-gray-500 mt-1">{f.desc}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="text-xs text-blue-700">
          💡 Você pode enviar múltiplos extratos de meses diferentes de uma vez.
          O sistema detecta o tipo automaticamente e consolida tudo.
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`bg-white rounded-2xl border-2 border-dashed p-10 flex flex-col items-center gap-3 cursor-pointer transition-colors ${
          dragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary hover:bg-gray-50'
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Upload size={28} className="text-primary" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-gray-900">Arraste arquivos aqui ou clique para selecionar</p>
          <p className="text-sm text-gray-500 mt-1">Aceita arquivos .xlsx — múltiplos de uma vez</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {/* Lista de arquivos */}
      {entries.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Arquivos ({entries.length})</h2>
            <div className="flex gap-2">
              {pendingCount > 0 && (
                <button
                  onClick={processAll}
                  className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  <PlayCircle size={15} />
                  Processar todos ({pendingCount})
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {entries.map((entry) => {
              const cfg = FILE_TYPE_LABELS[entry.fileType];
              return (
                <div key={entry.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50">
                  <FileSpreadsheet size={20} className="text-green-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{entry.file.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cfg.badge}`}>
                        {cfg.label}
                      </span>
                      {entry.rowCount !== undefined && (
                        <span className="text-xs text-gray-400">{entry.rowCount} linhas</span>
                      )}
                    </div>
                  </div>

                  {/* Status */}
                  {entry.parseStatus === 'detecting' && (
                    <span className="text-xs text-gray-400 flex items-center gap-1 shrink-0">
                      <Loader2 size={12} className="animate-spin" /> Detectando…
                    </span>
                  )}
                  {entry.parseStatus === 'idle' && entry.fileType !== 'unknown' && (
                    <button
                      onClick={() => processEntry(entry.id)}
                      className="text-xs font-medium text-primary hover:underline shrink-0"
                    >
                      Processar
                    </button>
                  )}
                  {entry.parseStatus === 'idle' && entry.fileType === 'unknown' && (
                    <span className="text-xs text-red-400 shrink-0">Tipo não identificado</span>
                  )}
                  {entry.parseStatus === 'parsing' && (
                    <span className="text-xs text-gray-400 flex items-center gap-1 animate-pulse shrink-0">
                      <Loader2 size={12} className="animate-spin" /> Lendo…
                    </span>
                  )}
                  {entry.parseStatus === 'done' && (
                    <CheckCircle size={18} className="text-green-500 shrink-0" />
                  )}
                  {entry.parseStatus === 'error' && (
                    <div className="flex items-center gap-1 shrink-0">
                      <AlertCircle size={16} className="text-red-400" />
                      <span className="text-xs text-red-500 max-w-32 truncate" title={entry.error}>
                        {entry.error}
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => removeEntry(entry.id)}
                    className="text-gray-300 hover:text-red-400 shrink-0 ml-1"
                  >
                    <X size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Datasets carregados */}
      {hasDatasets && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">Dados carregados ({datasets.length} arquivos)</h2>
              <p className="text-xs text-gray-500 mt-0.5">Estes dados serão usados para gerar o relatório de comissões</p>
            </div>
            <button
              onClick={() => { clearDatasets(); setEntries([]); setReport(null); }}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500"
            >
              <Trash2 size={13} /> Limpar tudo
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['shopee_wallet','shopee_orders','ml_orders','ml_statement'] as FileType[]).map((ft) => {
              const count = datasets.filter((d) => d.fileType === ft).length;
              const rows  = datasets.filter((d) => d.fileType === ft).reduce((s, d) => s + d.rowCount, 0);
              const cfg   = FILE_TYPE_LABELS[ft];
              return (
                <div key={ft} className={`rounded-xl p-3 border ${count > 0 ? 'border-green-200 bg-green-50' : 'border-gray-100 bg-gray-50'}`}>
                  <p className="text-xs font-semibold text-gray-700">{cfg.label}</p>
                  <p className={`text-2xl font-bold mt-1 ${count > 0 ? 'text-green-600' : 'text-gray-300'}`}>{count}</p>
                  {count > 0 && <p className="text-xs text-gray-500">{rows} linhas</p>}
                </div>
              );
            })}
          </div>

          {/* Gerar relatório */}
          <div className="border-t border-gray-100 pt-4">
            {!activeSeller && (
              <div className="mb-3 flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-2.5 border border-amber-200">
                Nenhum vendedor configurado. Acesse <Link to="/encarregado/seller-config" className="font-semibold underline">Config. Comissões</Link> para criar um vendedor antes de gerar o relatório.
              </div>
            )}
            <div className="flex items-center justify-between">
              <div>
                {activeSeller && (
                  <>
                    <p className="text-sm font-semibold text-gray-900">
                      Vendedor: <span className="text-primary">{activeSeller.name}</span>
                    </p>
                    <p className="text-xs text-gray-500">
                      Comissão: {(activeSeller.pct * 100).toFixed(0)}% sobre total líquido
                    </p>
                  </>
                )}
              </div>
              <button
                onClick={generateReport}
                disabled={generating || !activeSeller}
                className="flex items-center gap-2 bg-primary hover:bg-primary-dark disabled:bg-gray-300 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
              >
                {generating ? (
                  <><Loader2 size={16} className="animate-spin" /> Gerando…</>
                ) : (
                  <><PlayCircle size={16} /> Gerar Relatório</>
                )}
              </button>
            </div>

            {report && (
              <div className="mt-3 flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-xl px-4 py-2.5 border border-green-200">
                <CheckCircle size={16} />
                Relatório gerado! Acesse a aba <strong>Comissões</strong> para visualizar.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function guessPeriodKey(filename: string): string {
  // Tenta extrair YYYYMM ou YYYY_MM do nome do arquivo
  const m1 = filename.match(/(\d{4})[-_]?(\d{2})/);
  if (m1) return `${m1[1]}-${m1[2]}`;
  const m2 = filename.match(/(\d{2})[-_](\d{4})/);
  if (m2) return `${m2[2]}-${m2[1]}`;
  return new Date().toISOString().slice(0, 7);
}
