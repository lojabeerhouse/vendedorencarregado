import {
  collection, doc, getDocs, getDoc, setDoc, deleteDoc,
  writeBatch, Timestamp, type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Seller, SellerConfig, UploadedDataset } from '../types';
import type { MatchedTransaction } from './transactionMatcher';
import type { CommissionReport } from './commissionEngine';

// ── Constantes ────────────────────────────────────────────────────────────────

const CHUNK_SIZE = 500; // rows por chunk de rawData
const BATCH_LIMIT = 499; // max ops por batch do Firestore

// ── Paths ─────────────────────────────────────────────────────────────────────

const appSellersCol  = (uid: string) => collection(db, 'users', uid, 'appSellers');
const appSellerDoc   = (uid: string, id: string) => doc(db, 'users', uid, 'appSellers', id);

const transactionsCol = (uid: string) => collection(db, 'users', uid, 'transactions');
const transactionDoc  = (uid: string, id: string) => doc(db, 'users', uid, 'transactions', id);

const datasetsCol    = (uid: string) => collection(db, 'users', uid, 'datasets');
const datasetDoc     = (uid: string, id: string) => doc(db, 'users', uid, 'datasets', id);
const rawChunksCol   = (uid: string, dsId: string) => collection(db, 'users', uid, 'datasets', dsId, 'rawChunks');

// reportConfig é uma subcoleção com dois documentos fixos:
//   "sellerConfigs" → { sellers: SellerConfig[], activeSellerId: string }
//   "report"        → { json: string } (CommissionReport serializado)
const sellerConfigsDoc = (uid: string) => doc(db, 'users', uid, 'reportConfig', 'sellerConfigs');
const reportConfigDoc  = (uid: string) => doc(db, 'users', uid, 'reportConfig', 'report');

const manualPaymentsCol = (uid: string) => collection(db, 'users', uid, 'manualPayments');
const manualPaymentDoc  = (uid: string, id: string) => doc(db, 'users', uid, 'manualPayments', id);

// ── Conversores Seller ────────────────────────────────────────────────────────

function sellerToDoc(seller: Seller): DocumentData {
  const { createdAt, ...rest } = seller;
  return {
    ...rest,
    ...(createdAt !== undefined
      ? { createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt }
      : {}),
  };
}

function docToSeller(data: DocumentData, id: string): Seller {
  const createdAt = data.createdAt instanceof Timestamp
    ? data.createdAt.toDate()
    : data.createdAt
      ? new Date(data.createdAt as string | number)
      : undefined;
  return { ...data, id, ...(createdAt ? { createdAt } : {}) } as Seller;
}

// ── Conversor MatchedTransaction ──────────────────────────────────────────────

function txToDoc(tx: MatchedTransaction): DocumentData {
  // Remove campos undefined (Firestore não aceita)
  const d: Record<string, unknown> = {};
  (Object.entries(tx) as [string, unknown][]).forEach(([k, v]) => {
    if (v !== undefined) d[k] = v;
  });
  return d;
}

function docToTx(data: DocumentData, id: string): MatchedTransaction {
  return { ...data, id } as MatchedTransaction;
}

// ── App Sellers ───────────────────────────────────────────────────────────────

export async function fetchAppSellers(uid: string): Promise<Seller[]> {
  const snap = await getDocs(appSellersCol(uid));
  return snap.docs.map(d => docToSeller(d.data(), d.id));
}

export async function saveAppSeller(uid: string, seller: Seller): Promise<void> {
  await setDoc(appSellerDoc(uid, seller.id), sellerToDoc(seller));
}

export async function deleteAppSeller(uid: string, id: string): Promise<void> {
  await deleteDoc(appSellerDoc(uid, id));
}

// ── Transactions ──────────────────────────────────────────────────────────────

export async function fetchTransactions(uid: string): Promise<MatchedTransaction[]> {
  const snap = await getDocs(transactionsCol(uid));
  return snap.docs.map(d => docToTx(d.data(), d.id));
}

export async function batchSaveTransactions(uid: string, txs: MatchedTransaction[]): Promise<void> {
  for (let i = 0; i < txs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    txs.slice(i, i + BATCH_LIMIT).forEach(tx => {
      batch.set(transactionDoc(uid, tx.id), txToDoc(tx));
    });
    await batch.commit();
  }
}

export async function saveTransactionDoc(uid: string, tx: MatchedTransaction): Promise<void> {
  await setDoc(transactionDoc(uid, tx.id), txToDoc(tx));
}

// ── Seller Configs (ReportContext) ────────────────────────────────────────────

export async function fetchSellerConfigs(uid: string): Promise<{ sellers: SellerConfig[]; activeSellerId: string }> {
  const snap = await getDoc(sellerConfigsDoc(uid));
  if (!snap.exists()) return { sellers: [], activeSellerId: '' };
  const d = snap.data();
  return {
    sellers: (d.sellers ?? []) as SellerConfig[],
    activeSellerId: (d.activeSellerId ?? '') as string,
  };
}

export async function saveSellerConfigs(uid: string, sellers: SellerConfig[], activeSellerId: string): Promise<void> {
  await setDoc(sellerConfigsDoc(uid), { sellers, activeSellerId });
}

// ── Datasets (ReportContext) ──────────────────────────────────────────────────

export async function fetchDatasets(uid: string): Promise<UploadedDataset[]> {
  const metaSnap = await getDocs(datasetsCol(uid));
  const datasets: UploadedDataset[] = [];

  for (const metaDoc of metaSnap.docs) {
    const meta = metaDoc.data();
    const chunksSnap = await getDocs(rawChunksCol(uid, metaDoc.id));
    const rawData = chunksSnap.docs
      .sort((a, b) => ((a.data().index as number) ?? 0) - ((b.data().index as number) ?? 0))
      .flatMap(c => JSON.parse(c.data().data as string) as unknown[]);

    datasets.push({
      id:         metaDoc.id,
      fileName:   meta.fileName as string,
      fileType:   meta.fileType as UploadedDataset['fileType'],
      uploadedAt: meta.uploadedAt as string,
      periodKey:  meta.periodKey as string,
      rowCount:   meta.rowCount as number,
      rawData,
    });
  }

  return datasets;
}

export async function saveDataset(uid: string, ds: UploadedDataset): Promise<void> {
  // 1. Metadata
  await setDoc(datasetDoc(uid, ds.id), {
    fileName:   ds.fileName,
    fileType:   ds.fileType,
    uploadedAt: ds.uploadedAt,
    periodKey:  ds.periodKey,
    rowCount:   ds.rowCount,
  });

  // 2. Apaga chunks antigos
  const oldChunks = await getDocs(rawChunksCol(uid, ds.id));
  if (!oldChunks.empty) {
    const del = writeBatch(db);
    oldChunks.docs.forEach(c => del.delete(c.ref));
    await del.commit();
  }

  // 3. Grava novos chunks
  const chunks: unknown[][] = [];
  for (let i = 0; i < ds.rawData.length; i += CHUNK_SIZE) {
    chunks.push(ds.rawData.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length > 0) {
    const batch = writeBatch(db);
    chunks.forEach((chunk, idx) => {
      batch.set(
        doc(rawChunksCol(uid, ds.id), `chunk_${idx}`),
        { index: idx, data: JSON.stringify(chunk) },
      );
    });
    await batch.commit();
  }
}

export async function deleteDatasetDoc(uid: string, id: string): Promise<void> {
  const chunks = await getDocs(rawChunksCol(uid, id));
  if (!chunks.empty) {
    const batch = writeBatch(db);
    chunks.docs.forEach(c => batch.delete(c.ref));
    await batch.commit();
  }
  await deleteDoc(datasetDoc(uid, id));
}

export async function clearAllDatasets(uid: string): Promise<void> {
  const metas = await getDocs(datasetsCol(uid));
  for (const m of metas.docs) {
    const chunks = await getDocs(rawChunksCol(uid, m.id));
    if (!chunks.empty) {
      const batch = writeBatch(db);
      chunks.docs.forEach(c => batch.delete(c.ref));
      await batch.commit();
    }
    await deleteDoc(m.ref);
  }
}

// ── Commission Report ─────────────────────────────────────────────────────────

export async function fetchReport(uid: string): Promise<CommissionReport | null> {
  const snap = await getDoc(reportConfigDoc(uid));
  if (!snap.exists()) return null;
  const json = snap.data().json as string | undefined;
  return json ? (JSON.parse(json) as CommissionReport) : null;
}

export async function saveReport(uid: string, report: CommissionReport | null): Promise<void> {
  if (report === null) {
    await deleteDoc(reportConfigDoc(uid));
  } else {
    await setDoc(reportConfigDoc(uid), { json: JSON.stringify(report) });
  }
}

// ── Manual Payments ───────────────────────────────────────────────────────────

export interface ManualPayment {
  id: string;
  date: string;
  seller: string;
  amount: number;
  method: 'pix' | 'transfer' | 'cash';
  notes: string;
}

export async function fetchManualPayments(uid: string): Promise<ManualPayment[]> {
  const snap = await getDocs(manualPaymentsCol(uid));
  return snap.docs.map(d => ({ ...d.data(), id: d.id } as ManualPayment));
}

export async function saveManualPayment(uid: string, p: ManualPayment): Promise<void> {
  await setDoc(manualPaymentDoc(uid, p.id), p);
}

export async function deleteManualPaymentDoc(uid: string, id: string): Promise<void> {
  await deleteDoc(manualPaymentDoc(uid, id));
}
