import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, ClipboardList, Eye, Clock, CheckCircle, XCircle, Inbox } from 'lucide-react';
import { Card, Badge, LoadingSpinner } from '../../components/common';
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
  updatedAt: string;
  user: { id: string; nama: string; email: string };
  teknisi?: { id: string; nama: string };
  kerusakans?: { kerusakan: { id: string; kode: string; nama: string; severity: string } }[];
  _count?: { attachments: number; histories: number };
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const DaftarAnalisisPage: React.FC = () => {
  const [kasuses, setKasuses] = useState<Kasus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [prioritasFilter, setPrioritasFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    loadKasuses();
  }, [page, searchQuery, statusFilter, prioritasFilter]);

  const loadKasuses = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter) params.append('status', statusFilter);
      if (prioritasFilter) params.append('prioritas', prioritasFilter);

      const response = await api.get(`/kasus?${params}`);
      
      if (response.data.success) {
        setKasuses(response.data.data || []);
        setPagination(response.data.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        });
      }
    } catch (error) {
      console.error('Load kasuses error:', error);
      toast.error('Gagal memuat data kasus');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'warning' | 'info' | 'success' | 'danger' | 'default'; icon: React.ReactNode }> = {
      MENUNGGU: { variant: 'warning', icon: <Clock className="h-3 w-3" /> },
      DIPROSES: { variant: 'info', icon: <ClipboardList className="h-3 w-3" /> },
      SELESAI: { variant: 'success', icon: <CheckCircle className="h-3 w-3" /> },
      DITOLAK: { variant: 'danger', icon: <XCircle className="h-3 w-3" /> },
    };
    const { variant, icon } = config[status] || { variant: 'default' as const, icon: null };
    return (
      <Badge variant={variant} size="sm" className="inline-flex items-center gap-1">
        {icon}
        {status}
      </Badge>
    );
  };

  const getPrioritasBadge = (prioritas: string) => {
    const variants: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
      URGENT: 'danger',
      TINGGI: 'warning',
      SEDANG: 'info',
      RENDAH: 'default',
    };
    return <Badge variant={variants[prioritas] || 'default'} size="sm">{prioritas}</Badge>;
  };

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      KRITIS: 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400',
      TINGGI: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400',
      SEDANG: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400',
      RENDAH: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400',
    };
    return colors[severity] || 'text-gray-600 bg-gray-100';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Stats
  const stats = {
    total: pagination.total,
    menunggu: kasuses.filter(k => k.status === 'MENUNGGU').length,
    diproses: kasuses.filter(k => k.status === 'DIPROSES').length,
    selesai: kasuses.filter(k => k.status === 'SELESAI').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
          Analisis Kasus
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Analisis dan tangani kasus troubleshooting dari user
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card padding="sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
              <ClipboardList className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-secondary-900 dark:text-white">
                {pagination.total}
              </p>
              <p className="text-xs text-secondary-500">Total Kasus</p>
            </div>
          </div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
              <Clock className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-secondary-900 dark:text-white">
                {stats.menunggu}
              </p>
              <p className="text-xs text-secondary-500">Menunggu</p>
            </div>
          </div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Search className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-secondary-900 dark:text-white">
                {stats.diproses}
              </p>
              <p className="text-xs text-secondary-500">Diproses</p>
            </div>
          </div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-secondary-900 dark:text-white">
                {stats.selesai}
              </p>
              <p className="text-xs text-secondary-500">Selesai</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Cari judul kasus atau nama user..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="h-5 w-5" />}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
          <select
            value={prioritasFilter}
            onChange={(e) => {
              setPrioritasFilter(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Prioritas</option>
            <option value="URGENT">Urgent</option>
            <option value="TINGGI">Tinggi</option>
            <option value="SEDANG">Sedang</option>
            <option value="RENDAH">Rendah</option>
          </select>
        </div>
      </Card>

      {/* Kasus List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : kasuses.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Inbox className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
              Tidak ada kasus
            </h3>
            <p className="text-secondary-500">
              Belum ada kasus yang masuk atau sesuai dengan filter yang dipilih
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {kasuses.map((kasus) => (
            <Card key={kasus.id} padding="md" className="hover:shadow-md transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Main Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-secondary-900 dark:text-white truncate">
                          {kasus.judul}
                        </h3>
                        {getStatusBadge(kasus.status)}
                        {getPrioritasBadge(kasus.prioritas)}
                      </div>
                      <p className="text-sm text-secondary-500 mt-1 line-clamp-2">
                        {kasus.deskripsi}
                      </p>
                      
                      {/* Kerusakan Tags */}
                      {kasus.kerusakans && kasus.kerusakans.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {kasus.kerusakans.slice(0, 3).map((item) => (
                            <span
                              key={item.kerusakan.id}
                              className={`text-xs px-2 py-0.5 rounded-full ${getSeverityColor(item.kerusakan.severity)}`}
                            >
                              {item.kerusakan.nama}
                            </span>
                          ))}
                          {kasus.kerusakans.length > 3 && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary-100 dark:bg-secondary-700 text-secondary-600 dark:text-secondary-400">
                              +{kasus.kerusakans.length - 3} lainnya
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* User & Meta Info */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end lg:text-right">
                  <div>
                    <p className="text-sm font-medium text-secondary-900 dark:text-white">
                      {kasus.user.nama}
                    </p>
                    <p className="text-xs text-secondary-500">{kasus.user.email}</p>
                  </div>
                  <div className="text-xs text-secondary-400">
                    <p>{formatDate(kasus.createdAt)}</p>
                    <p>{formatTime(kasus.createdAt)}</p>
                  </div>
                </div>

                {/* Action */}
                <div className="flex lg:flex-col gap-2">
                  <Link to={`/teknisi/analisis/${kasus.id}`} className="flex-1 lg:flex-none">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Eye className="h-4 w-4" />}
                      fullWidth
                    >
                      Analisis
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">
              Menampilkan {kasuses.length} dari {pagination.total} kasus
              <span className="hidden sm:inline"> • Halaman {page} dari {pagination.totalPages}</span>
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">Prev</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page >= pagination.totalPages}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">Next</span>
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default DaftarAnalisisPage;