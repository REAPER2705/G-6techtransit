import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
  Bus,
  UserCheck,
  Users,
  Navigation,
  MapPin,
  Trash2,
  X,
  Loader2
} from 'lucide-react';
import { api } from '../utils/api';
import ConfirmDialog from './ConfirmDialog';

const TransportCsvImport = ({ onImportComplete }) => {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [importResult, setImportResult] = useState(null);

  const resetState = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setImportResult(null);
    setPreviewData(null);
    setPreviewLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/admin/transport/import/preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setPreviewData(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to parse transport CSV');
      setSelectedFile(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const res = await api.post('/admin/transport/import/confirm', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setImportResult(res.data);
      toast.success('Transport CSV import completed');
      if (typeof onImportComplete === 'function') {
        onImportComplete();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Transport CSV import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadCredentials = () => {
    if (!importResult?.credentialsCsv) return;
    const blob = new Blob([importResult.credentialsCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `driver-credentials-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      const res = await api.delete('/admin/transport/clear-all?includeStudents=true');
      const d = res.data?.deleted || {};
      toast.success(
        `Cleared ${d.buses ?? 0} buses, ${d.drivers ?? 0} drivers, ${d.routes ?? 0} routes, ${d.stops ?? 0} stops, ${d.students ?? 0} students`
      );
      resetState();
      setClearConfirmOpen(false);
      if (typeof onImportComplete === 'function') {
        onImportComplete();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to clear transport data');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <section className="card p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-orange-500/20">
            <FileSpreadsheet className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Automated Transport Import</h2>
            <p className="text-xs text-slate-400">
              Upload CSV or Excel (.xlsx) to automatically create drivers, buses, routes, stops, and student assignments.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            disabled={clearingAll}
            className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs text-red-300 font-medium flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All
          </button>
          {(selectedFile || previewData || importResult) && (
            <button
              type="button"
              onClick={resetState}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 flex items-center gap-1.5 transition"
            >
              <X className="w-3.5 h-3.5" />
              Clear Preview
            </button>
          )}
          <label className="cursor-pointer px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium flex items-center gap-2 transition">
            <Upload className="w-4 h-4" />
            {selectedFile ? 'Choose Another File' : 'Upload CSV / Excel'}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {previewLoading && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 text-slate-300 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
          Validating CSV and checking existing buses, drivers, and routes...
        </div>
      )}

      {previewData && !importResult && (
        <div className="space-y-4">
          {/* Preview Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Bus className="w-3.5 h-3.5 text-orange-400" />
                Unique Buses
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.uniqueBuses}</p>
              <p className="text-[11px] text-slate-400">
                {previewData.summary.newBuses} new · {previewData.summary.existingBuses} existing
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                Drivers
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.uniqueDrivers}</p>
              <p className="text-[11px] text-slate-400">
                {previewData.summary.newDrivers} new · {previewData.summary.existingDrivers} existing
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Navigation className="w-3.5 h-3.5 text-blue-400" />
                Routes
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.uniqueRoutes}</p>
              <p className="text-[11px] text-slate-400">Direction: to_college</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                Total Stops
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.totalStops}</p>
              <p className="text-[11px] text-slate-400">From {previewData.summary.totalRows} rows</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Students
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.uniqueStudents ?? 0}</p>
              <p className="text-[11px] text-slate-400">
                {previewData.summary.newStudents ?? 0} new · {previewData.summary.existingStudents ?? 0} existing
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                Conflicts
              </div>
              <p className="text-xl font-bold text-white">{previewData.summary.conflictCount}</p>
              <p className="text-[11px] text-slate-400">Flagged for verification</p>
            </div>
          </div>

          {/* Conflicts & Warnings */}
          {previewData.conflicts?.length > 0 && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 space-y-1.5">
              <p className="text-sm font-semibold text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Conflicts Flagged for Admin Verification
              </p>
              {previewData.conflicts.map((c, idx) => (
                <p key={idx} className="text-xs text-red-200">{c.message}</p>
              ))}
            </div>
          )}

          {previewData.warnings?.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
              <p className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Validation Warnings
              </p>
              <ul className="list-disc list-inside text-xs text-amber-200 space-y-0.5">
                {previewData.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Preview Table */}
          <div className="overflow-x-auto max-h-72 rounded-xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-300 sticky top-0">
                <tr>
                  <th className="p-3">Bus</th>
                  <th className="p-3">Number Plate</th>
                  <th className="p-3">Driver</th>
                  <th className="p-3">Username</th>
                  <th className="p-3">Route</th>
                  <th className="p-3">Stops</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                {previewData.buses.map((b) => (
                  <tr key={b.busCode} className="hover:bg-white/5">
                    <td className="p-3 font-semibold">{b.busCode}</td>
                    <td className="p-3 font-mono">
                      {b.numberPlate || '—'}
                      {b.pendingAdminVerify && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-sans">
                          Temp
                        </span>
                      )}
                    </td>
                    <td className="p-3">{b.driverName || '—'}</td>
                    <td className="p-3 font-mono text-slate-300">
                      {b.driverUsername}
                      <span className="ml-1.5 text-[10px] text-slate-400">({b.driverStatus})</span>
                    </td>
                    <td className="p-3 max-w-[200px] truncate">{b.routeName}</td>
                    <td className="p-3">{b.stopCount}</td>
                    <td className="p-3">
                      {b.status === 'conflict' ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300" title={b.conflictReason}>
                          Verify
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                          Ready ({b.busStatus})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 transition"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {importing ? 'Importing Transport Data...' : 'Confirm & Import All Records'}
            </button>
          </div>
        </div>
      )}

      {/* Import Result Summary */}
      {importResult && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-300">{importResult.message}</p>
                <p className="text-xs text-slate-300 mt-1">
                  Buses: {importResult.summary.busesCreated} created, {importResult.summary.busesUpdated} updated ·{' '}
                  Drivers: {importResult.summary.driversCreated} created, {importResult.summary.driversExisting} existing ·{' '}
                  Routes: {importResult.summary.routesCreated} created, {importResult.summary.routesUpdated} updated ·{' '}
                  Stops: {importResult.summary.stopsCreated} created, {importResult.summary.stopsUpdated} updated ·{' '}
                  Students: {importResult.summary.studentsCreated ?? 0} created, {importResult.summary.assignmentsUpserted ?? 0} assigned
                </p>
              </div>
            </div>

            {importResult.credentialsCsv && (
              <button
                type="button"
                onClick={handleDownloadCredentials}
                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold flex items-center gap-2 shrink-0 transition"
              >
                <Download className="w-4 h-4" />
                Download Driver Credentials ({importResult.createdCredentials.length})
              </button>
            )}
          </div>

          {importResult.verificationRequired?.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
              <p className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Records Flagged for Admin Verification ({importResult.verificationRequired.length})
              </p>
              {importResult.verificationRequired.map((item) => (
                <p key={item.busCode} className="text-xs text-amber-200">
                  <strong>{item.busCode}</strong> ({item.numberPlate || 'No plate'}): {item.reason}
                </p>
              ))}
            </div>
          )}

          {importResult.errors?.length > 0 && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 space-y-1.5">
              <p className="text-sm font-semibold text-red-300">
                Failed Records ({importResult.errors.length})
              </p>
              {importResult.errors.map((err, idx) => (
                <p key={idx} className="text-xs text-red-200">
                  <strong>{err.busCode}</strong>: {err.reason}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear All Transport Data?"
        message="This will permanently delete all buses, drivers, routes, stops, student accounts, and student assignments. Admin accounts are preserved. This cannot be undone."
        confirmLabel={clearingAll ? 'Clearing...' : 'Clear All'}
        onCancel={() => !clearingAll && setClearConfirmOpen(false)}
        onConfirm={handleClearAll}
      />
    </section>
  );
};

export default TransportCsvImport;
