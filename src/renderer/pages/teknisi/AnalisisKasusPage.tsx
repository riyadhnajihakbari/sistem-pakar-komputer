import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, User, AlertTriangle, CheckCircle, MessageSquare, Clock, Wrench } from 'lucide-react';
import { Card, Badge, LoadingSpinner, Modal } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';
import toast from 'react-hot-toast';

// Interface disesuaikan dengan response backend kasus.ts
interface KasusKerusakan {
  id: string;
  kerusakanId: string;
  kerusakan: {
    id: string;
    kode: string;
    nama: string;
    severity: string;
    kategori?: {
      id: string;
      nama: string;
    };
  };
}

interface KasusHistory {
  id: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  userId?: string;
  createdAt: string;
}

interface KasusAttachment {
  id: string;
  filename: string;
  filepath: string;
  mimetype: string;
  size: number;
  createdAt: string;
}

interface KasusDetail {
  id: string;
  judul: string;
  deskripsi: string;
  status: string;
  prioritas: string;
  catatanTeknisi?: string;
  diagnosaId?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  user: { 
    id: string; 
    nama: string; 
    email: string;
  };
  teknisi?: { 
    id: string; 
    nama: string;
    email: string;
  };
  kerusakans: KasusKerusakan[];
  attachments: KasusAttachment[];
  histories: KasusHistory[];
}

const AnalisisKasusPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [kasus, setKasus] = useState<KasusDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [catatan, setCatatan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadKasus();
    } else {
      // Jika tidak ada ID, redirect ke halaman kasus masuk
      toast.error('ID Kasus tidak ditemukan');
      navigate('/teknisi/kasus');
    }
  }, [id]);

  const loadKasus = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/kasus/${id}`);
      if (response.data.success) {
        setKasus(response.data.data);
      } else {
        toast.error(response.data.message || 'Gagal memuat data kasus');
        navigate('/teknisi/kasus');
      }
    } catch (error: any) {
      console.error('Load kasus error:', error);
      toast.error(error.response?.data?.message || 'Gagal memuat data kasus');
      navigate('/teknisi/kasus');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!newStatus) {
      toast.error('Pilih status');
      return;
    }
    setIsSubmitting(true);
    try {
      // Gunakan PATCH sesuai backend
      await api.patch(`/kasus/${id}/status`, { 
        status: newStatus, 
        catatanTeknisi: catatan 
      });
      toast.success('Status berhasil diupdate');
      setShowUpdateModal(false);
      setCatatan('');
      loadKasus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal update status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTakeCase = async () => {
    try {
      await api.post(`/kasus/${id}/take`);
      toast.success('Kasus berhasil diambil');
      loadKasus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal mengambil kasus');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'warning' | 'info' | 'success' | 'danger' | 'default'> = {
      MENUNGGU: 'warning',
      DIPROSES: 'info',
      SELESAI: 'success',
      DITOLAK: 'danger',
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  const getPrioritasBadge = (prioritas: string) => {
    const variants: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
      URGENT: 'danger',
      TINGGI: 'warning',
      SEDANG: 'info',
      RENDAH: 'default',
    };
    return <Badge variant={variants[prioritas] || 'default'}>{prioritas}</Badge>;
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
      KRITIS: 'danger',
      TINGGI: 'warning',
      SEDANG: 'info',
      RENDAH: 'default',
    };
    return <Badge variant={variants[severity] || 'default'} size="sm">{severity}</Badge>;
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      CREATED: 'Kasus Dibuat',
      STATUS_CHANGED: 'Status Diubah',
      ASSIGNED: 'Ditugaskan',
      COMMENT: 'Komentar',
    };
    return labels[action] || action;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!kasus) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Kasus Tidak Ditemukan</h2>
        <p className="text-secondary-500 mb-4">Kasus yang Anda cari tidak ditemukan atau sudah dihapus.</p>
        <Link to="/teknisi/kasus">
          <Button>Kembali ke Daftar Kasus</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/teknisi/kasus')}
          className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            {kasus.judul}
          </h1>
          <div className="flex gap-2 mt-1">
            {getStatusBadge(kasus.status)}
            {getPrioritasBadge(kasus.prioritas)}
          </div>
        </div>
        <div className="flex gap-2">
          {kasus.status === 'MENUNGGU' && !kasus.teknisi && (
            <Button
              onClick={handleTakeCase}
              leftIcon={<CheckCircle className="h-4 w-4" />}
            >
              Ambil Kasus
            </Button>
          )}
          {kasus.teknisi && !['SELESAI', 'DITOLAK'].includes(kasus.status) && (
            <Button
              variant="outline"
              onClick={() => {
                setNewStatus(kasus.status);
                setShowUpdateModal(true);
              }}
            >
              Update Status
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deskripsi Masalah */}
          <Card>
            <h2 className="text-lg font-semibold mb-4">Deskripsi Masalah</h2>
            <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
              {kasus.deskripsi}
            </p>
          </Card>

          {/* Kerusakan Terdeteksi - dari relasi kerusakans */}
          {kasus.kerusakans && kasus.kerusakans.length > 0 && (
            <Card>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Wrench className="h-5 w-5 text-primary-600" />
                Kerusakan Terkait
              </h2>
              <div className="space-y-3">
                {kasus.kerusakans.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-secondary-50 dark:bg-secondary-700/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-sm font-bold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium">{item.kerusakan.nama}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-secondary-500">
                            {item.kerusakan.kode}
                          </span>
                          {item.kerusakan.kategori && (
                            <span className="text-xs text-secondary-400">
                              • {item.kerusakan.kategori.nama}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {getSeverityBadge(item.kerusakan.severity)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Catatan Teknisi */}
          {kasus.catatanTeknisi && (
            <Card>
              <h2 className="text-lg font-semibold mb-4">Catatan Teknisi</h2>
              <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                {kasus.catatanTeknisi}
              </p>
            </Card>
          )}

          {/* Attachments */}
          {kasus.attachments && kasus.attachments.length > 0 && (
            <Card>
              <h2 className="text-lg font-semibold mb-4">Lampiran</h2>
              <div className="space-y-2">
                {kasus.attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className="flex items-center justify-between p-3 bg-secondary-50 dark:bg-secondary-700/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm">{attachment.filename}</p>
                      <p className="text-xs text-secondary-500">
                        {formatFileSize(attachment.size)}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm">
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Riwayat Kasus */}
          <Card>
            <h2 className="text-lg font-semibold mb-4">Riwayat Kasus</h2>
            {kasus.histories && kasus.histories.length > 0 ? (
              <div className="space-y-4">
                {kasus.histories.map((history) => (
                  <div key={history.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                      {history.action === 'STATUS_CHANGED' ? (
                        <Clock className="h-4 w-4 text-primary-600" />
                      ) : (
                        <MessageSquare className="h-4 w-4 text-primary-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">
                          {getActionLabel(history.action)}
                        </span>
                        {history.action === 'STATUS_CHANGED' && history.newValue && (
                          <Badge variant="info" size="sm">
                            {history.newValue}
                          </Badge>
                        )}
                      </div>
                      {history.newValue && history.action !== 'STATUS_CHANGED' && (
                        <p className="text-sm text-secondary-500 mt-1">
                          {history.newValue}
                        </p>
                      )}
                      {history.action === 'STATUS_CHANGED' && history.oldValue && (
                        <p className="text-xs text-secondary-400 mt-1">
                          Dari: {history.oldValue} → {history.newValue}
                        </p>
                      )}
                      <p className="text-xs text-secondary-400 mt-1">
                        {new Date(history.createdAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-secondary-500 text-center py-4">
                Belum ada riwayat
              </p>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Informasi User */}
          <Card>
            <h3 className="font-semibold mb-4">Informasi User</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                <User className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <p className="font-medium">{kasus.user.nama}</p>
                <p className="text-sm text-secondary-500">{kasus.user.email}</p>
              </div>
            </div>
          </Card>

          {/* Detail Kasus */}
          <Card>
            <h3 className="font-semibold mb-4">Detail Kasus</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-secondary-500">Status</span>
                {getStatusBadge(kasus.status)}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-secondary-500">Prioritas</span>
                {getPrioritasBadge(kasus.prioritas)}
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-500">Dibuat</span>
                <span>
                  {new Date(kasus.createdAt).toLocaleDateString('id-ID', {
                    dateStyle: 'medium',
                  })}
                </span>
              </div>
              {kasus.teknisi && (
                <div className="flex justify-between">
                  <span className="text-secondary-500">Teknisi</span>
                  <span className="font-medium">{kasus.teknisi.nama}</span>
                </div>
              )}
              {kasus.closedAt && (
                <div className="flex justify-between">
                  <span className="text-secondary-500">Selesai</span>
                  <span>
                    {new Date(kasus.closedAt).toLocaleDateString('id-ID', {
                      dateStyle: 'medium',
                    })}
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Diagnosa ID jika ada */}
          {kasus.diagnosaId && (
            <Card>
              <h3 className="font-semibold mb-4">Referensi Diagnosa</h3>
              <p className="text-xs text-secondary-500 break-all font-mono bg-secondary-50 dark:bg-secondary-700/50 p-2 rounded">
                {kasus.diagnosaId}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-3"
                onClick={() => {
                  // TODO: Implement view diagnosa detail
                  toast('Fitur lihat diagnosa akan segera hadir', {
                    icon: 'ℹ️',
                  });
                }}
              >
                Lihat Detail Diagnosa
              </Button>
            </Card>
          )}
        </div>
      </div>

      {/* Update Status Modal */}
      <Modal
        isOpen={showUpdateModal}
        onClose={() => {
          setShowUpdateModal(false);
          setCatatan('');
        }}
        title="Update Status Kasus"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">
              Status Baru
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="MENUNGGU">Menunggu</option>
              <option value="DIPROSES">Diproses</option>
              <option value="SELESAI">Selesai</option>
              <option value="DITOLAK">Ditolak</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">
              Catatan Teknisi
            </label>
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Tambahkan catatan untuk user..."
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-sm resize-none h-24 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              variant="ghost"
              onClick={() => {
                setShowUpdateModal(false);
                setCatatan('');
              }}
              fullWidth
            >
              Batal
            </Button>
            <Button
              onClick={handleUpdateStatus}
              isLoading={isSubmitting}
              fullWidth
            >
              Update Status
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AnalisisKasusPage;