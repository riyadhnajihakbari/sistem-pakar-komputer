import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, Briefcase, Eye, UserCheck, Clock } from 'lucide-react';
import { Card, Badge, LoadingSpinner, EmptyState } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Kasus {
  id: string;
  judul: string;
  deskripsi: string;
  status: string;
  prioritas: string;
  createdAt: string;
  user: { nama: string; email: string };
  teknisi?: { nama: string };
  diagnosa?: { id: string };
  kerusakans?: { kerusakan: { id: string; kode: string; nama: string; severity: string } }[];
  _count?: { attachments: number; histories: number };
}

const KasusMasukPage: React.FC = () => {
  const [kasuses, setKasuses] = useState<Kasus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [prioritasFilter, setPrioritasFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadKasuses();
  }, [page, searchQuery, statusFilter, prioritasFilter]);

  const loadKasuses = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '10' });
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter) params.append('status', statusFilter);
      if (prioritasFilter) params.append('prioritas', prioritasFilter);

      const response = await api.get(`/kasus?${params}`);
      setKasuses(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (error) {
      toast.error('Gagal memuat data kasus');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'MENUNGGU': return <Badge variant="warning" size="sm">Menunggu</Badge>;
      case 'DIPROSES': return <Badge variant="info" size="sm">Diproses</Badge>;
      case 'SELESAI': return <Badge variant="success" size="sm">Selesai</Badge>;
      case 'DITOLAK': return <Badge variant="danger" size="sm">Ditolak</Badge>;
      default: return <Badge size="sm">{status}</Badge>;
    }
  };

  const getPrioritasBadge = (prioritas: string) => {
    switch (prioritas) {
      case 'URGENT': return <Badge variant="danger" size="sm">Urgent</Badge>;
      case 'TINGGI': return <Badge variant="warning" size="sm">Tinggi</Badge>;
      case 'SEDANG': return <Badge variant="info" size="sm">Sedang</Badge>;
      default: return <Badge variant="default" size="sm">Rendah</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Kasus Masuk</h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Kelola kasus troubleshooting dari user ({total} kasus)
        </p>
      </div>

      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Cari judul atau nama user..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              leftIcon={<Search className="h-5 w-5" />}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm"
          >
            <option value="">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
          <select
            value={prioritasFilter}
            onChange={(e) => { setPrioritasFilter(e.target.value); setPage(1); }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm"
          >
            <option value="">Semua Prioritas</option>
            <option value="URGENT">Urgent</option>
            <option value="TINGGI">Tinggi</option>
            <option value="SEDANG">Sedang</option>
            <option value="RENDAH">Rendah</option>
          </select>
        </div>
      </Card>

      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : kasuses.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-12 w-12" />}
            title="Tidak ada kasus"
            description="Belum ada kasus yang masuk atau sesuai filter"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50 dark:bg-secondary-700/50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Kasus</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">User</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Prioritas</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Teknisi</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Tanggal</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-400">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {kasuses.map((kasus) => (
                  <tr key={kasus.id} className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-secondary-900 dark:text-white">{kasus.judul}</p>
                        <p className="text-xs text-secondary-500 truncate max-w-xs">{kasus.deskripsi}</p>
                        {/* Tampilkan jumlah kerusakan jika ada */}
                        {kasus.kerusakans && kasus.kerusakans.length > 0 && (
                          <p className="text-xs text-primary-600 dark:text-primary-400 mt-1">
                            {kasus.kerusakans.length} kerusakan terdeteksi
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm text-secondary-900 dark:text-white">{kasus.user.nama}</p>
                        <p className="text-xs text-secondary-500">{kasus.user.email}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">{getPrioritasBadge(kasus.prioritas)}</td>
                    <td className="py-3 px-4">{getStatusBadge(kasus.status)}</td>
                    <td className="py-3 px-4">
                      {kasus.teknisi ? (
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="h-3.5 w-3.5 text-green-600" />
                          <span className="text-sm text-secondary-900 dark:text-white">{kasus.teknisi.nama}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-yellow-600" />
                          <span className="text-sm text-secondary-500">Belum ditugaskan</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-secondary-500">
                      {new Date(kasus.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end">
                        {/* Link ke halaman Analisis Kasus dengan ID */}
                        <Link to={`/teknisi/analisis/${kasus.id}`}>
                          <Button variant="ghost" size="sm" leftIcon={<Eye className="h-4 w-4" />}>
                            Detail
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-secondary-200 dark:border-secondary-700">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">
              Halaman {page} dari {totalPages}
            </p>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(page - 1)} 
                disabled={page <= 1} 
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Prev
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(page + 1)} 
                disabled={page >= totalPages} 
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default KasusMasukPage;