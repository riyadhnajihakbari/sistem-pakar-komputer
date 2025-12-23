import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle, AlertTriangle, Info, Trash2, Check } from 'lucide-react';
import { Card, Badge, LoadingSpinner, EmptyState } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Notifikasi {
  id: string;
  judul: string;
  pesan: string;
  tipe: string;
  severity: string;
  isRead: boolean;
  createdAt: string;
}

const UserNotifikasiPage: React.FC = () => {
  const [notifikasis, setNotifikasis] = useState<Notifikasi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    loadNotifikasis();
  }, [filter]);

  const loadNotifikasis = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filter === 'unread') params.append('isRead', 'false');
      
      const response = await api.get(`/notifikasi?${params}`);
      setNotifikasis(response.data.data || []);
    } catch (error) {
      toast.error('Gagal memuat notifikasi');
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifikasi/${id}/read`);
      setNotifikasis(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      toast.error('Gagal menandai notifikasi');
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifikasi/read-all');
      setNotifikasis(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('Semua notifikasi ditandai sudah dibaca');
    } catch (error) {
      toast.error('Gagal menandai notifikasi');
    }
  };

  const deleteNotifikasi = async (id: string) => {
    try {
      await api.delete(`/notifikasi/${id}`);
      setNotifikasis(prev => prev.filter(n => n.id !== id));
      toast.success('Notifikasi dihapus');
    } catch (error) {
      toast.error('Gagal menghapus notifikasi');
    }
  };

  const getIcon = (severity: string) => {
    switch (severity) {
      case 'KRITIS': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'TINGGI': return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'INFO': return <Info className="h-5 w-5 text-blue-500" />;
      default: return <Bell className="h-5 w-5 text-secondary-400" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'KRITIS': return <Badge variant="danger" size="sm">Kritis</Badge>;
      case 'TINGGI': return <Badge variant="warning" size="sm">Tinggi</Badge>;
      case 'SEDANG': return <Badge variant="info" size="sm">Sedang</Badge>;
      default: return <Badge variant="default" size="sm">Info</Badge>;
    }
  };

  const unreadCount = notifikasis.filter(n => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Notifikasi</h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" leftIcon={<Check className="h-4 w-4" />} onClick={markAllAsRead}>
            Tandai Semua Dibaca
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            filter === 'all' ? 'bg-primary-600 text-white' : 'bg-secondary-100 dark:bg-secondary-700 text-secondary-600 dark:text-secondary-400'
          }`}
        >
          Semua
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            filter === 'unread' ? 'bg-primary-600 text-white' : 'bg-secondary-100 dark:bg-secondary-700 text-secondary-600 dark:text-secondary-400'
          }`}
        >
          Belum Dibaca
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : notifikasis.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell className="h-12 w-12" />}
            title="Tidak ada notifikasi"
            description={filter === 'unread' ? 'Semua notifikasi sudah dibaca' : 'Belum ada notifikasi'}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {notifikasis.map((notif) => (
            <Card
              key={notif.id}
              className={`transition-colors ${!notif.isRead ? 'border-l-4 border-l-primary-500 bg-primary-50/50 dark:bg-primary-900/10' : ''}`}
              padding="sm"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-1">{getIcon(notif.severity)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`text-sm font-medium ${!notif.isRead ? 'text-secondary-900 dark:text-white' : 'text-secondary-600 dark:text-secondary-400'}`}>
                      {notif.judul}
                    </h3>
                    {getSeverityBadge(notif.severity)}
                    {!notif.isRead && <Badge variant="primary" size="sm">Baru</Badge>}
                  </div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">{notif.pesan}</p>
                  <p className="text-xs text-secondary-400 mt-2">
                    {new Date(notif.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!notif.isRead && (
                    <button
                      onClick={() => markAsRead(notif.id)}
                      className="p-1.5 rounded-lg text-secondary-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                      title="Tandai sudah dibaca"
                    >
                      <CheckCircle className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotifikasi(notif.id)}
                    className="p-1.5 rounded-lg text-secondary-400 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserNotifikasiPage;
