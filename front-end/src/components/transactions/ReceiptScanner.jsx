import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuArrowDownLeft, LuArrowRight, LuArrowUpRight, LuCamera, LuCheck, LuCheckCheck, LuCircleAlert, LuFileImage, LuImagePlus, LuLockKeyhole, LuRotateCw, LuScanLine, LuSparkles, LuTrash2, LuCloudUpload, LuX } from 'react-icons/lu';
import toast from 'react-hot-toast';
import * as api from '../../api/transactionApi';
import { parseReceipt } from '../../utils/receiptParser';
import { getErrorMessage } from '../../utils/format';
import { localDate } from '../../utils/finance';
import '../../styles/receipt-scanner.css';

const emptyForm = { type: '', amount: '', date: '', time: '', category: '', note: '', bank: '', reference: '' };
const steps = ['Tải ảnh', 'Nhận diện', 'Xác nhận'];
const displayAmount = value => {
  if (value === '') return '';
  const [integer, decimal] = String(value).split('.');
  return `${Number(integer || 0).toLocaleString('vi-VN')}${decimal === undefined ? '' : `,${decimal}`}`;
};

async function rotatedImage(file, rotation) {
  if (!rotation) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const sideways = rotation % 180 !== 0;
    canvas.width = sideways ? bitmap.height : bitmap.width;
    canvas.height = sideways ? bitmap.width : bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image conversion failed')), 'image/png'));
  } finally { bitmap.close(); }
}

export default function ReceiptScanner({ categories, onClose }) {
  const [file, setFile] = useState(null), [preview, setPreview] = useState('');
  const [rotation, setRotation] = useState(0), [dragging, setDragging] = useState(false);
  const [form, setForm] = useState(emptyForm), [duplicate, setDuplicate] = useState(false);
  const [amountError, setAmountError] = useState('');
  const [scan, setScan] = useState({ state: 'idle', message: '', progress: 0 });
  const [saving, setSaving] = useState(false), [manual, setManual] = useState(false);
  const workerRef = useRef(null), alive = useRef(true), uploadRef = useRef(null), cameraRef = useRef(null);
  const scanning = scan.state === 'scanning';
  const reviewing = scan.state === 'success' || manual;
  const step = reviewing ? 2 : scanning ? 1 : 0;
  const canClose = !saving;
  useEffect(() => { alive.current = true; return () => { alive.current = false; workerRef.current?.terminate(); }; }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keydown = event => { if (event.key === 'Escape' && canClose) onClose(); };
    document.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', keydown); };
  }, [onClose, canClose]);

  const change = (key, value) => { setForm(previous => ({ ...previous, [key]: value })); if (key === 'amount') setAmountError(''); setDuplicate(false); };
  const chooseFile = selected => {
    if (!selected || scanning || saving) return;
    if (!selected.type.startsWith('image/') || selected.size > 10 * 1024 * 1024) {
      setScan({ state: 'error', message: 'Vui lòng chọn ảnh có dung lượng tối đa 10 MB.', progress: 0 }); return;
    }
    setFile(selected); setPreview(URL.createObjectURL(selected)); setRotation(0);
    setForm(emptyForm); setManual(false); setDuplicate(false); setAmountError(''); setScan({ state: 'idle', message: '', progress: 0 });
  };
  const removeFile = () => { setFile(null); setPreview(''); setRotation(0); setForm(emptyForm); setManual(false); setDuplicate(false); setAmountError(''); setScan({ state: 'idle', message: '', progress: 0 }); };
  const recognize = async () => {
    if (!file || scanning) return;
    setManual(false); setScan({ state: 'scanning', message: 'Đang chuẩn bị dữ liệu nhận diện...', progress: 0 });
    let worker;
    try {
      const image = await rotatedImage(file, rotation);
      const { createWorker } = await import('tesseract.js');
      worker = await createWorker('vie+eng', 1, { logger: value => {
        if (!alive.current) return;
        if (value.status === 'recognizing text') setScan({ state: 'scanning', message: 'Đang đọc thông tin trên hóa đơn...', progress: Math.round(value.progress * 100) });
      } });
      workerRef.current = worker;
      if (!alive.current) return;
      const result = await worker.recognize(image);
      if (!alive.current) return;
      if (!result.data.text.trim()) throw new Error('No text recognized');
      const parsed = parseReceipt(result.data.text, categories);
      setForm({ type: parsed.type, amount: parsed.amount, date: parsed.date, time: parsed.time, category: parsed.category, note: parsed.content, bank: parsed.bank, reference: parsed.reference });
      setDuplicate(false); setScan({ state: 'success', message: 'Đã nhận diện. Hãy kiểm tra lại thông tin trước khi lưu.', progress: 100 });
    } catch {
      if (alive.current) setScan({ state: 'error', message: 'Không thể nhận diện ảnh. Hãy thử lại hoặc nhập thông tin thủ công.', progress: 0 });
    } finally { if (worker) { await worker.terminate(); if (workerRef.current === worker) workerRef.current = null; } }
  };
  const save = async event => {
    event.preventDefault(); if (saving || scanning || !reviewing) return;
    if (!(Number(form.amount) > 0)) { setAmountError('Số tiền phải lớn hơn 0.'); return; }
    if (!form.type || !form.category || !form.date) return;
    setSaving(true);
    try {
      const reference = form.reference.trim().toLocaleLowerCase('vi-VN');
      const existing = await api.getTransactions(reference ? {} : { startDate: `${form.date}T00:00:00+07:00`, endDate: `${form.date}T23:59:59.999+07:00` });
      const transactions = existing.data.data.transactions;
      const referenceDuplicate = reference && transactions.some(tx => (tx.note || '').split(' · ').some(part => part.trim().toLocaleLowerCase('vi-VN') === `mã: ${reference}`));
      const similar = transactions.some(tx => tx.type === form.type && Number(tx.amount) === Number(form.amount) && localDate(tx.date) === form.date);
      if ((referenceDuplicate || similar) && !duplicate) { setDuplicate(referenceDuplicate ? 'reference' : 'similar'); return; }
      const metadata = [form.reference.trim() && `Mã: ${form.reference.trim()}`, form.bank.trim()].filter(Boolean).join(' · ');
      const available = 500 - metadata.length - (metadata && form.note.trim() ? 3 : 0);
      const note = [metadata, form.note.trim().slice(0, Math.max(0, available))].filter(Boolean).join(' · ');
      await api.createTransaction({ type: form.type, amount: Number(form.amount), date: `${form.date}T${form.time || '12:00'}:00+07:00`, category: form.category, note });
      toast.success('Đã thêm giao dịch'); onClose();
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { if (alive.current) setSaving(false); }
  };
  const close = () => { if (canClose) onClose(); };
  return createPortal(<div className="receipt-modal-root" onDragOver={event => event.preventDefault()}>
    <div className="receipt-modal-backdrop" onClick={close} />
    <section role="dialog" aria-modal="true" aria-label="Quét hóa đơn" className="receipt-modal">
      <header className="receipt-header"><span className="receipt-header-icon"><LuScanLine /></span><div><h2>Quét hóa đơn</h2><p>Biến hóa đơn thành giao dịch chỉ trong vài bước</p></div><button type="button" className="receipt-icon-button receipt-close" aria-label="Đóng hộp thoại" onClick={close} disabled={!canClose}><LuX /></button></header>
      <div className="receipt-steps" aria-label="Các bước quét hóa đơn">{steps.map((label, index) => <div key={label} className={`receipt-step ${index === step ? 'is-current' : ''} ${index < step ? 'is-done' : ''}`}><span>{index < step ? <LuCheck /> : index + 1}</span><strong>{label}</strong>{index < 2 && <i />}</div>)}</div>
      <div className={`receipt-body ${reviewing ? 'is-reviewing' : ''}`}>
        <div className="receipt-image-column">
          <div className="receipt-section-title"><div><h3>Ảnh hóa đơn</h3><p>Tải ảnh rõ nét để nhận diện chính xác hơn</p></div>{file && <span className="receipt-ready"><LuCheck /> Đã tải ảnh</span>}</div>
          <input ref={uploadRef} className="receipt-file-input" type="file" accept="image/*" aria-label="Tải ảnh hóa đơn" disabled={scanning || saving} onChange={event => { chooseFile(event.target.files?.[0]); event.target.value = ''; }} />
          <input ref={cameraRef} className="receipt-file-input" type="file" accept="image/*" capture="environment" aria-label="Chụp ảnh bằng camera" disabled={scanning || saving} onChange={event => { chooseFile(event.target.files?.[0]); event.target.value = ''; }} />
          {!preview ? <div className={`receipt-dropzone ${dragging ? 'is-dragging' : ''}`} onDragEnter={event => { event.preventDefault(); setDragging(true); }} onDragOver={event => event.preventDefault()} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }} onDrop={event => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files?.[0]); }}>
            <span className="receipt-upload-icon"><LuCloudUpload /></span><h3>Kéo & thả ảnh vào đây</h3><p>hoặc chọn ảnh từ thiết bị của bạn</p><div className="receipt-upload-actions"><button type="button" className="receipt-button receipt-button-primary" onClick={() => uploadRef.current?.click()}><LuImagePlus /> Chọn ảnh</button><button type="button" className="receipt-button receipt-button-secondary" onClick={() => cameraRef.current?.click()}><LuCamera /> Chụp ảnh</button></div><small>Hỗ trợ ảnh JPG, PNG và ảnh chụp màn hình · Tối đa 10 MB</small>
          </div> : <div className="receipt-preview"><div className="receipt-preview-top"><span><LuFileImage /> Ảnh đã chọn</span><div><button type="button" aria-label="Đổi ảnh" disabled={scanning || saving} onClick={() => uploadRef.current?.click()}><LuImagePlus /></button><button type="button" aria-label="Xoay ảnh" disabled={scanning || saving} onClick={() => { setRotation(value => (value + 90) % 360); setManual(false); setDuplicate(false); setScan({ state: 'idle', message: '', progress: 0 }); }}><LuRotateCw /></button><button type="button" aria-label="Xóa ảnh" disabled={scanning || saving} onClick={removeFile}><LuTrash2 /></button></div></div><div className="receipt-preview-image"><img src={preview} alt="Ảnh hóa đơn đã chọn" style={{ transform: `rotate(${rotation}deg)` }} /></div><p title={file.name}>{file.name}</p></div>}
          <div className="receipt-privacy"><LuLockKeyhole /><span>Ảnh được xử lý trên thiết bị và không lưu lên máy chủ.</span></div>
        </div>
        {reviewing ? <form id="receipt-review-form" onSubmit={save} className="receipt-review-column">
          <div className="receipt-section-title"><div><h3>Thông tin giao dịch</h3><p>Kiểm tra và chỉnh sửa trước khi lưu</p></div><span className="receipt-review-icon"><LuSparkles /></span></div>
          <div className="receipt-notice"><LuCircleAlert /><span>{manual ? 'Nhập thông tin từ hóa đơn của bạn.' : 'Kết quả nhận diện có thể chưa chính xác. Vui lòng kiểm tra lại.'}</span></div>
          <fieldset className="receipt-field"><legend>Loại giao dịch</legend><div className="receipt-type-options"><button type="button" className={`receipt-type income ${form.type === 'income' ? 'is-selected' : ''}`} aria-pressed={form.type === 'income'} onClick={() => { setForm(prev => ({ ...prev, type: 'income', category: '' })); setDuplicate(false); }}><LuArrowDownLeft /> Thu nhập</button><button type="button" className={`receipt-type expense ${form.type === 'expense' ? 'is-selected' : ''}`} aria-pressed={form.type === 'expense'} onClick={() => { setForm(prev => ({ ...prev, type: 'expense', category: '' })); setDuplicate(false); }}><LuArrowUpRight /> Chi tiêu</button></div></fieldset>
          <label className="receipt-field">Số tiền <span className="receipt-money"><input aria-label="Số tiền (đ)" inputMode="decimal" value={displayAmount(form.amount)} onChange={event => { const value = event.target.value.replace(/\./g, '').replace(',', '.'); if (value === '' || /^\d{0,15}(\.\d{0,2})?$/.test(value)) change('amount', value); }} placeholder="0" required /><b>₫</b></span></label>
          {amountError && <p className="receipt-amount-error" role="alert">{amountError}</p>}
          <div className="receipt-grid"><label className="receipt-field">Ngày giao dịch<input type="date" required value={form.date} onChange={event => change('date', event.target.value)} /></label><label className="receipt-field">Danh mục<select value={form.category} required onChange={event => change('category', event.target.value)}><option value="">Chọn danh mục</option>{categories.filter(c => c.type === form.type).map(c => <option value={c.id || c._id} key={c.id || c._id}>{c.name}</option>)}</select></label></div>
          <div className="receipt-grid"><label className="receipt-field">Giờ giao dịch <small>(không bắt buộc)</small><input type="time" value={form.time} onChange={event => change('time', event.target.value)} /></label><label className="receipt-field">Ngân hàng <small>(không bắt buộc)</small><input value={form.bank} onChange={event => change('bank', event.target.value)} placeholder="Tên ngân hàng" maxLength={100} /></label></div>
          <label className="receipt-field">Mã giao dịch <small>(không bắt buộc)</small><input value={form.reference} onChange={event => change('reference', event.target.value)} placeholder="Mã tham chiếu" maxLength={100} /></label>
          <label className="receipt-field">Nội dung / ghi chú<input maxLength={500} value={form.note} onChange={event => change('note', event.target.value)} placeholder="Thêm nội dung giao dịch" /></label>
          {duplicate && <p className="receipt-duplicate" role="alert"><LuCircleAlert /> {duplicate === 'reference' ? 'Mã giao dịch ngân hàng đã xuất hiện trong giao dịch khác.' : 'Có giao dịch cùng ngày, loại và số tiền.'} Kiểm tra lại hoặc nhấn Lưu để tiếp tục.</p>}
        </form> : <div className="receipt-guide-column"><span className="receipt-guide-icon"><LuSparkles /></span><h3>{scanning ? 'Đang nhận diện hóa đơn' : 'Thông tin sẽ được điền tự động'}</h3><p>{scanning ? 'Vui lòng đợi trong giây lát. Bạn có thể xem lại mọi thông tin trước khi lưu.' : 'Sau khi chọn ảnh, chúng tôi sẽ hỗ trợ đọc số tiền, ngày và nội dung giao dịch.'}</p>{scanning ? <div className="receipt-progress"><div><span>{scan.message}</span><strong>{scan.progress}%</strong></div><div className="receipt-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={scan.progress}><span style={{ width: `${scan.progress}%` }} /></div></div> : <div className="receipt-guide-list"><div><span>01</span> Tải ảnh hóa đơn hoặc ảnh chuyển khoản</div><div><span>02</span> Nhận diện thông tin ngay trên thiết bị</div><div><span>03</span> Kiểm tra và xác nhận giao dịch</div></div>}{scan.state === 'error' && <div className="receipt-error" role="alert"><LuCircleAlert /> {scan.message}<button type="button" onClick={() => { setManual(true); setForm(emptyForm); }}>Nhập thủ công</button></div>}</div>}
      </div>
      <footer className="receipt-footer"><span><LuLockKeyhole /> Thông tin của bạn được bảo mật</span><div><button type="button" className="receipt-button receipt-button-secondary" onClick={close} disabled={saving}>Hủy</button>{reviewing ? <button type="submit" form="receipt-review-form" className="receipt-button receipt-button-primary" disabled={saving || !form.type || !form.category}>{saving ? 'Đang lưu...' : duplicate ? 'Vẫn lưu giao dịch' : 'Lưu giao dịch'} <LuCheckCheck /></button> : <button type="button" className="receipt-button receipt-button-primary" onClick={recognize} disabled={!file || scanning}>{scanning ? 'Đang nhận diện...' : 'Nhận diện ảnh'} <LuArrowRight /></button>}</div></footer>
    </section>
  </div>, document.getElementById('root'));
}
