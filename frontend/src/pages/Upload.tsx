import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Download,
  Info
} from 'lucide-react';
import api from '../services/api';

export const Upload: React.FC = () => {
  const navigate = useNavigate();
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [bank, setBank] = useState('HDFC');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [progress, setProgress] = useState(0);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
        setError('');
      } else {
        setError('Only CSV bank statement files are supported.');
      }
    }
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile);
        setError('');
      } else {
        setError('Only CSV bank statement files are supported.');
      }
    }
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setSuccess('');
    setProgress(30);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setProgress(60);
      const res = await api.post('/transactions/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setProgress(100);
      setSuccess(`Successfully imported ${res.data.length} transactions! Running financial engines...`);
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to upload and parse statement. Check formatting.');
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  // Generates and triggers download of a mock CSV statement
  const downloadMockCSV = (bankName: 'HDFC' | 'SBI') => {
    let headers = "";
    let dataRows = "";
    
    if (bankName === 'HDFC') {
      headers = "Date,Narration,Value Date,Chq./Ref.No.,Withdrawal Amt.,Deposit Amt.,Closing Balance\n";
      dataRows = [
        "01/05/2026,SALARY CREDITED,01/05/2026,TXN10001,,125000.00,125000.00",
        "02/05/2026,HOUSE RENT PAY,02/05/2026,TXN10002,22000.00,,103000.00",
        "03/05/2026,SWIGGY BANGALORE,03/05/2026,TXN10003,450.00,,102550.00",
        "04/05/2026,ZOMATO FOOD DELIV,04/05/2026,TXN10004,820.00,,101730.00",
        "06/05/2026,AMAZON SELLER IND,06/05/2026,TXN10005,3200.00,,98530.00",
        "08/05/2026,UBER RIDE SHARING,08/05/2026,TXN10006,350.00,,98180.00",
        "10/05/2026,JIO RECHARGE MOB,10/05/2026,TXN10007,749.00,,97431.00",
        "12/05/2026,NETFLIX INDIA,12/05/2026,TXN10008,649.00,,96782.00",
        "14/05/2026,APOLLO PHARMACY,14/05/2026,TXN10009,1200.00,,95582.00",
        "15/05/2026,ZERODHA MUTUAL FUND,15/05/2026,TXN10010,15000.00,,80582.00",
        "18/05/2026,SWIGGY BANGALORE,18/05/2026,TXN10011,540.00,,80042.00",
        "18/05/2026,SWIGGY BANGALORE,18/05/2026,TXN10011,540.00,,79502.00", // Duplicate entry
        "20/05/2026,OLA CAB RIDE,20/05/2026,TXN10012,420.00,,79082.00",
        "22/05/2026,ZOMATO FOOD DELIV,22/05/2026,TXN10013,650.00,,78432.00",
        "24/05/2026,ELECTRICITY BILL GPAY,24/05/2026,TXN10014,4200.00,,74232.00",
        "25/05/2026,AMAZON SELLER IND,25/05/2026,TXN10015,18900.00,,55332.00", // Large Shopping Spike
        "28/05/2026,BOOKMYSHOW TICKETS,28/05/2026,TXN10016,1200.00,,54132.00"
      ].join("\n");
    } else {
      headers = "Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance\n";
      dataRows = [
        "01/06/2026,01/06/2026,SALARY OFFSHORE PAY,,130000.00,,130000.00",
        "02/06/2026,02/06/2026,UPI-RENT PAY-GPAY,,22000.00,,108000.00",
        "04/06/2026,04/06/2026,SWIGGY FOOD ORDER,,620.00,,107380.00",
        "06/06/2026,06/06/2026,AMAZON SHOPPING,,4200.00,,103180.00",
        "09/06/2026,09/06/2026,SHELL PETROL PUMP,,1500.00,,101680.00",
        "11/06/2026,11/06/2026,AIRTEL DTH BILL,,999.00,,100681.00",
        "15/06/2026,15/06/2026,GROWW SIP PAYMENT,,15000.00,,85681.00",
        "18/06/2026,18/06/2026,SPOTIFY MUSIC,,179.00,,85502.00",
        "20/06/2026,20/06/2026,FORTIS HOSPITAL HOSP,,8500.00,,77002.00",
        "22/06/2026,22/06/2026,ZOMATO FOOD DELIV,,740.00,,76262.00",
        "24/06/2026,24/06/2026,ELECTRICITY BOARD BILL,,3800.00,,72462.00",
        "25/06/2026,25/06/2026,AMAZON BRAND ELECTRONICS,,54000.00,,18462.00", // Large Anomaly
        "30/06/2026,30/06/2026,ATM CASH WITHDRAWAL,,5000.00,,13112.00"
      ].join("\n");
    }

    const csvContent = headers + dataRows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `finsight_${bankName.toLowerCase()}_sample.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-gradient">Import Bank Statement</h1>
        <p className="text-text-secondary text-sm">Upload statement files from supported banks for ingestion</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Drag and Drop Uploader */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-bold">1. Select Statement Bank Issuer</h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['HDFC', 'SBI', 'ICICI', 'Axis Bank'].map((b) => (
                <button
                  key={b}
                  onClick={() => setBank(b)}
                  className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                    bank === b 
                      ? 'bg-primary/15 border-primary text-primary' 
                      : 'bg-white/5 border-cardBorder text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Upload Area */}
          <div className="glass-panel border border-cardBorder p-8 rounded-2xl flex flex-col items-center">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`w-full border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center space-y-4 transition-all cursor-pointer ${
                dragActive ? 'border-primary bg-primary/5' : 'border-cardBorder bg-white/2 hover:bg-white/5'
              }`}
              onClick={() => document.getElementById('file-upload-input')?.click()}
            >
              <input
                id="file-upload-input"
                type="file"
                className="hidden"
                accept=".csv"
                onChange={handleFileInput}
              />
              
              <div className="p-4 bg-primary/10 rounded-full border border-primary/20 text-primary">
                <UploadCloud size={32} className="animate-pulse" />
              </div>

              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-text-primary">Drag & Drop statement CSV here</p>
                <p className="text-xs text-text-secondary">or click to browse local folders</p>
              </div>

              <span className="text-[10px] bg-white/5 border border-cardBorder text-text-muted px-3 py-1 rounded-full">
                Supported formats: CSV
              </span>
            </div>

            {file && (
              <div className="w-full mt-6 bg-white/5 border border-cardBorder p-4 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className="text-accent-cyan" size={24} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate text-text-primary">{file.name}</p>
                    <p className="text-xs text-text-secondary">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="text-xs text-accent-rose hover:underline font-semibold"
                >
                  Remove
                </button>
              </div>
            )}

            {/* Error or Success alerts */}
            {error && (
              <div className="w-full mt-4 flex items-center space-x-2 bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs p-3 rounded-lg">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="w-full mt-4 flex items-center space-x-2 bg-accent-emerald/10 border border-accent-emerald/20 text-accent-emerald text-xs p-3 rounded-lg">
                <CheckCircle2 size={16} />
                <span>{success}</span>
              </div>
            )}

            {/* Progress bar */}
            {loading && (
              <div className="w-full mt-6 space-y-2">
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span className="flex items-center"><Loader2 size={12} className="animate-spin mr-1.5" /> Parsing statement...</span>
                  <span>{progress}%</span>
                </div>
              </div>
            )}

            {file && !loading && (
              <button
                onClick={handleUpload}
                className="w-full mt-6 bg-primary hover:bg-primary-dark text-white font-bold py-3.5 px-4 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-primary/25"
              >
                Injest Statement Details
              </button>
            )}
          </div>
        </div>

        {/* Informative Side Cards */}
        <div className="space-y-6">
          {/* Mock Downloader */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-accent-cyan">
              <Download size={20} />
              <h3 className="font-bold text-text-primary">Recruiter Sandbox</h3>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Don't have a statement ready? Download one of our pre-built mock statements below to instantly test the upload parsing!
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={() => downloadMockCSV('HDFC')}
                className="flex items-center justify-between w-full text-xs bg-white/5 hover:bg-white/10 border border-cardBorder p-3 rounded-xl transition-all"
              >
                <span className="font-medium text-text-primary">HDFC Mock Statement</span>
                <Download size={14} className="text-text-muted" />
              </button>
              <button
                onClick={() => downloadMockCSV('SBI')}
                className="flex items-center justify-between w-full text-xs bg-white/5 hover:bg-white/10 border border-cardBorder p-3 rounded-xl transition-all"
              >
                <span className="font-medium text-text-primary">SBI Mock Statement</span>
                <Download size={14} className="text-text-muted" />
              </button>
            </div>
          </div>

          {/* Guidelines */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-3">
            <div className="flex items-center space-x-2 text-primary">
              <Info size={16} />
              <h4 className="font-bold text-xs uppercase tracking-wider text-text-primary">Statement Guidelines</h4>
            </div>
            <ul className="text-xs text-text-secondary space-y-2 list-disc list-inside">
              <li>Ensure the first line or subsequent row contains key finance headers.</li>
              <li>Required fields are Date, Narration/Description, Debit/Credit, and Balance.</li>
              <li>Files must be strictly CSV (.csv) formatted.</li>
              <li>Data is processed locally on our secure sandboxed models.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Upload;
