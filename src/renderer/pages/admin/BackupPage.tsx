import React, { useState, useEffect } from 'react';
import { Database, Download, Upload, Trash2, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, Badge, Modal, LoadingSpinner, EmptyState, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface BackupData {
  id: string;
  filename: string;
  size: number;
  createdAt: string;
  status: string;
}

const BackupPage: React.FC = () => {
  const [backups, setBackups] = useState<BackupData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupData | null>(null);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/backup');
      setBackups(response.data.data || []);
    } catch (error) {
      console.error('Failed to load backups:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createBackup = async () => {
    setIsCreating(true);
    try {
      await api.post('/backup/create');
      toast.success('Backup berhasil dibuat');
      loadBackups();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal membuat backup');
    } finally {
      setIsCreating(false);
    }
  };

  const restoreBackup = async () => {
    if (!selectedBackup) return;
    
    setIsRestoring(true);
    try {
      await api.post(`/backup/${selectedBackup.id}/restore`);
      toast.success('Database berhasil direstore');
      setShowRestoreModal(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal restore backup');
    } finally {
      setIsRestoring(false);
    }
  };

  const downloadBackup = async (backup: BackupData) => {
    try {
      const response = await api.get(`/backup/${backup.id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', backup.filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Backup berhasil diunduh');
    } catch (error) {
      toast.error('Gagal mengunduh backup');
    }
  };

  const deleteBackup = async (id: string) => {
    try {
      await api.delete(`/backup/${id}`);
      toast.success('Backup berhasil dihapus');
      loadBackups();
    } catch (error) {
      toast.error('Gagal menghapus backup');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Backup & Restore</h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola backup database sistem pakar
          </p>
        </div>
        <Button leftIcon={<Database className="h-4 w-4" />} onClick={createBackup} isLoading={isCreating}>
          Buat Backup Baru
        </Button>
      </div>

      <Alert variant="warning" title="Perhatian">
        Restore database akan mengganti seluruh data dengan data dari backup. 
        Pastikan untuk membuat backup terlebih dahulu sebelum melakukan restore.
      </Alert>

      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : backups.length === 0 ? (
          <EmptyState
            icon={<Database className="h-12 w-12" />}
            title="Belum ada backup"
            description="Buat backup pertama untuk mengamankan data"
            action={
              <Button onClick={createBackup} leftIcon={<Database className="h-4 w-4" />}>
                Buat Backup Sekarang
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50 dark:bg-secondary-700/50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Nama File
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Ukuran
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Tanggal
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Status
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {backups.map((backup) => (
                  <tr key={backup.id} className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Database className="h-5 w-5 text-primary-500" />
                        <span className="text-sm font-medium text-secondary-900 dark:text-white">
                          {backup.filename}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-secondary-600 dark:text-secondary-400">
                      {formatSize(backup.size)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-sm text-secondary-600 dark:text-secondary-400">
                        <Clock className="h-4 w-4" />
                        {new Date(backup.createdAt).toLocaleString('id-ID')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={backup.status === 'COMPLETED' ? 'success' : 'warning'} size="sm">
                        {backup.status === 'COMPLETED' ? 'Selesai' : backup.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => downloadBackup(backup)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedBackup(backup); setShowRestoreModal(true); }}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors"
                          title="Restore"
                        >
                          <Upload className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteBackup(backup.id)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={showRestoreModal}
        onClose={() => setShowRestoreModal(false)}
        title="Konfirmasi Restore"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="danger">
            <strong>Peringatan!</strong> Restore akan mengganti seluruh data database dengan data dari backup{' '}
            <strong>{selectedBackup?.filename}</strong>. Tindakan ini tidak dapat dibatalkan.
          </Alert>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setShowRestoreModal(false)} fullWidth>
              Batal
            </Button>
            <Button variant="danger" onClick={restoreBackup} isLoading={isRestoring} fullWidth>
              Ya, Restore Sekarang
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default BackupPage;
