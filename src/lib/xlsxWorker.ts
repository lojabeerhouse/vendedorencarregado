import {
  detectFileType,
  parseShopeeWallet,
  parseShopeeOrders,
  parseMLOrders,
  parseMLStatement,
  type FileType,
} from './xlsxParser';

type WorkerRequest =
  | { id: string; op: 'detect'; file: File }
  | { id: string; op: 'parse';  file: File; fileType: FileType };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.op === 'detect') {
      const result = await detectFileType(req.file);
      self.postMessage({ id: req.id, ok: true, result });
    } else {
      let result: unknown[];
      switch (req.fileType) {
        case 'shopee_wallet': result = await parseShopeeWallet(req.file); break;
        case 'shopee_orders': result = await parseShopeeOrders(req.file); break;
        case 'ml_orders':     result = await parseMLOrders(req.file);     break;
        case 'ml_statement':  result = await parseMLStatement(req.file);  break;
        default: throw new Error('Tipo de arquivo desconhecido.');
      }
      self.postMessage({ id: req.id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({ id: req.id, ok: false, error: String(err) });
  }
};
