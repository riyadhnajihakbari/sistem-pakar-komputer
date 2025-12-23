import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../utils/api';
import {
  History,
  Clock,
  ChevronRight,
  Filter,
  ScanLine,
  Stethoscope,
  Loader2,
} from 'lucide-react';

interface DiagnosaHistory {
  id: string;
  metode: string;
  status: string;
  createdAt: string;
  gejalas: Array<{
    gejala: { kode: string; nama: string };
    cfUser: number;
  }>;
  results: Array<{
    kerusakan: { kode: string; nama: string; severity: string };
    cfFinal: number;
    ranking: number;
  }>;
}

const RiwayatPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data: historyData, isLoading } = useQuery({
    queryKey: ['diagnosa-history', page, statusFilter],
    queryFn: async () => {
      const response = await api.get('/diagnosa/history', {
        params: { page, limit: 10, status: statusFilter || undefined },
      });
      return response.data;
    },
  });

  const diagnosas: DiagnosaHistory[] = historyData?.data || [];
  const pagination = historyData?.pagination;

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'RENDAH':
        return 'badge-success';
      case 'SEDANG':
        return 'badge-warning';
      case 'TINGGI':
        return 'badge-danger';
      case 'KRITIS':
        return 'badge bg-red-600 text-white';
      default:
        return 'badge-gray';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Riwayat Diagnosa
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Lihat semua hasil diagnosa sebelumnya
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="select"
          >
            <option value="">Semua Status</option>
            <option value="SELESAI">Selesai</option>
            <option value="PROSES">Proses</option>
            <option value="BATAL">Batal</option>
          </select>
        </div>
      </div>

      {/* History List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      ) : diagnosas.length > 0 ? (
        <div className="space-y-4">
          {diagnosas.map((diagnosa) => (
            <Link
              key={diagnosa.id}
              to={`/user/hasil-diagnosa/${diagnosa.id}`}
              className="card-hover block p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl ${
                      diagnosa.metode === 'SCAN'
                        ? 'bg-blue-100 dark:bg-blue-900/30'
                        : 'bg-purple-100 dark:bg-purple-900/30'
                    }`}
                  >
                    {diagnosa.metode === 'SCAN' ? (
                      <ScanLine className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Stethoscope className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`badge ${
                          diagnosa.metode === 'SCAN' ? 'badge-info' : 'badge-primary'
                        }`}
                      >
                        {diagnosa.metode === 'SCAN' ? 'Auto Scan' : 'Manual'}
                      </span>
                      <span className="flex items-center gap-1 text-sm text-gray-500">
                        <Clock className="w-4 h-4" />
                        {new Date(diagnosa.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {/* Results Summary */}
                    {diagnosa.results.length > 0 ? (
                      <div className="mt-2">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {diagnosa.results[0].kerusakan.nama}
                          {diagnosa.results.length > 1 && (
                            <span className="text-gray-500 text-sm ml-1">
                              +{diagnosa.results.length - 1} lainnya
                            </span>
                          )}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`badge ${getSeverityBadge(
                              diagnosa.results[0].kerusakan.severity
                            )}`}
                          >
                            {diagnosa.results[0].kerusakan.severity}
                          </span>
                          <span className="text-sm text-gray-500">
                            CF: {(diagnosa.results[0].cfFinal * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500 mt-2">Tidak terdeteksi masalah</p>
                    )}

                    {/* Gejala Count */}
                    <p className="text-sm text-gray-500 mt-2">
                      {diagnosa.gejalas.length} gejala dipilih
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center">
          <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">Belum ada riwayat diagnosa</p>
          <div className="flex gap-4 justify-center">
            <Link to="/user/konsultasi" className="btn-primary">
              Mulai Konsultasi
            </Link>
            <Link to="/user/scan-laptop" className="btn-secondary">
              Scan Sistem
            </Link>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Menampilkan {diagnosas.length} dari {pagination.total} diagnosa
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary btn-sm"
            >
              Sebelumnya
            </button>
            <span className="px-4 py-2 text-sm">
              {page} / {pagination.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="btn-secondary btn-sm"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RiwayatPage;
