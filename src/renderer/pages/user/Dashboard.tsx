import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Cpu,
  HardDrive,
  History,
  MemoryStick,
  MonitorCheck,
  Search,
  Thermometer,
  Wrench,
} from 'lucide-react';
import { Card, Badge, LoadingSpinner } from '../../components/common';
import Button from '../../components/common/Button';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';

interface SystemHealth {
  cpu: { usage: number; temp: number };
  ram: { usage: number; total: number };
  disk: { usage: number; total: number; health: string };
  status: 'good' | 'warning' | 'critical';
}

interface RecentDiagnosa {
  id: string;
  createdAt: string;
  status: string;
  results: {
    kerusakan: { nama: string; severity: string };
    cfFinal: number;
  }[];
}

interface Notification {
  id: string;
  judul: string;
  pesan: string;
  severity: string;
  createdAt: string;
  isRead: boolean;
}

const UserDashboard: React.FC = () => {
  const { user } = useAuth();
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [recentDiagnosas, setRecentDiagnosas] = useState<RecentDiagnosa[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [healthRes, diagnosaRes, notifRes] = await Promise.all([
        api.get('/agent/health').catch(() => ({ data: { data: null } })),
        api.get('/diagnosa/history?limit=3'),
        api.get('/notifikasi?limit=5&isRead=false'),
      ]);

      setSystemHealth(healthRes.data.data);
      setRecentDiagnosas(diagnosaRes.data.data || []);
      setNotifications(notifRes.data.data || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getHealthColor = (value: number, type: 'usage' | 'temp') => {
    if (type === 'temp') {
      if (value >= 85) return 'text-red-500';
      if (value >= 70) return 'text-yellow-500';
      return 'text-green-500';
    }
    if (value >= 90) return 'text-red-500';
    if (value >= 70) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'good':
        return <Badge variant="success">Baik</Badge>;
      case 'warning':
        return <Badge variant="warning">Perhatian</Badge>;
      case 'critical':
        return <Badge variant="danger">Kritis</Badge>;
      default:
        return <Badge>Unknown</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Selamat Datang, {user?.nama}! 👋
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Pantau kesehatan komputer dan diagnosa kerusakan dengan mudah
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/user/konsultasi">
            <Button leftIcon={<Search className="h-4 w-4" />}>
              Konsultasi Gejala
            </Button>
          </Link>
          <Link to="/user/scan-laptop">
            <Button variant="outline" leftIcon={<MonitorCheck className="h-4 w-4" />}>
              Scan Laptop
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
            <Cpu className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-secondary-400">CPU</p>
            <p className={`text-2xl font-bold ${systemHealth ? getHealthColor(systemHealth.cpu.usage, 'usage') : 'text-secondary-400'}`}>
              {systemHealth ? `${systemHealth.cpu.usage}%` : '-'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
            <MemoryStick className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-secondary-400">RAM</p>
            <p className={`text-2xl font-bold ${systemHealth ? getHealthColor(systemHealth.ram.usage, 'usage') : 'text-secondary-400'}`}>
              {systemHealth ? `${systemHealth.ram.usage}%` : '-'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <HardDrive className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-secondary-400">Storage</p>
            <p className={`text-2xl font-bold ${systemHealth ? getHealthColor(systemHealth.disk.usage, 'usage') : 'text-secondary-400'}`}>
              {systemHealth ? `${systemHealth.disk.usage}%` : '-'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
            <Thermometer className="h-6 w-6 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-secondary-400">Suhu CPU</p>
            <p className={`text-2xl font-bold ${systemHealth ? getHealthColor(systemHealth.cpu.temp, 'temp') : 'text-secondary-400'}`}>
              {systemHealth ? `${systemHealth.cpu.temp}°C` : '-'}
            </p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health Card */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Status Kesehatan Sistem
            </h2>
            {systemHealth && getStatusBadge(systemHealth.status)}
          </div>

          {systemHealth ? (
            <div className="space-y-4">
              {/* CPU */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-secondary-600 dark:text-secondary-400">CPU Usage</span>
                  <span className={getHealthColor(systemHealth.cpu.usage, 'usage')}>
                    {systemHealth.cpu.usage}%
                  </span>
                </div>
                <div className="h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      systemHealth.cpu.usage >= 90
                        ? 'bg-red-500'
                        : systemHealth.cpu.usage >= 70
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${systemHealth.cpu.usage}%` }}
                  />
                </div>
              </div>

              {/* RAM */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-secondary-600 dark:text-secondary-400">RAM Usage</span>
                  <span className={getHealthColor(systemHealth.ram.usage, 'usage')}>
                    {systemHealth.ram.usage}%
                  </span>
                </div>
                <div className="h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      systemHealth.ram.usage >= 90
                        ? 'bg-red-500'
                        : systemHealth.ram.usage >= 70
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${systemHealth.ram.usage}%` }}
                  />
                </div>
              </div>

              {/* Storage */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-secondary-600 dark:text-secondary-400">Storage Usage</span>
                  <span className={getHealthColor(systemHealth.disk.usage, 'usage')}>
                    {systemHealth.disk.usage}%
                  </span>
                </div>
                <div className="h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      systemHealth.disk.usage >= 90
                        ? 'bg-red-500'
                        : systemHealth.disk.usage >= 70
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${systemHealth.disk.usage}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-secondary-400 mx-auto mb-3" />
              <p className="text-secondary-600 dark:text-secondary-400 mb-4">
                Agent belum terhubung. Scan laptop untuk melihat status sistem.
              </p>
              <Link to="/user/scan-laptop">
                <Button size="sm">Scan Sekarang</Button>
              </Link>
            </div>
          )}
        </Card>

        {/* Notifications */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Notifikasi
            </h2>
            <Link
              to="/user/notifikasi"
              className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              Lihat Semua
            </Link>
          </div>

          {notifications.length > 0 ? (
            <div className="space-y-3">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="flex gap-3 p-3 rounded-lg bg-secondary-50 dark:bg-secondary-700/50"
                >
                  <div
                    className={`flex-shrink-0 p-2 rounded-lg ${
                      notif.severity === 'KRITIS'
                        ? 'bg-red-100 text-red-600 dark:bg-red-900/30'
                        : notif.severity === 'TINGGI'
                        ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30'
                        : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30'
                    }`}
                  >
                    {notif.severity === 'KRITIS' || notif.severity === 'TINGGI' ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Bell className="h-4 w-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-secondary-900 dark:text-white truncate">
                      {notif.judul}
                    </p>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate">
                      {notif.pesan}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-2" />
              <p className="text-sm text-secondary-600 dark:text-secondary-400">
                Tidak ada notifikasi baru
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Diagnosa */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
            Riwayat Diagnosa Terakhir
          </h2>
          <Link
            to="/user/riwayat"
            className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
          >
            Lihat Semua
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {recentDiagnosas.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-secondary-200 dark:border-secondary-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500 dark:text-secondary-400">
                    Tanggal
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500 dark:text-secondary-400">
                    Hasil Diagnosa
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500 dark:text-secondary-400">
                    Tingkat Kepastian
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500 dark:text-secondary-400">
                    Status
                  </th>
                  <th className="text-right py-3 px-4"></th>
                </tr>
              </thead>
              <tbody>
                {recentDiagnosas.map((diagnosa) => (
                  <tr
                    key={diagnosa.id}
                    className="border-b border-secondary-100 dark:border-secondary-800 last:border-0"
                  >
                    <td className="py-3 px-4 text-sm text-secondary-900 dark:text-white">
                      {new Date(diagnosa.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      {diagnosa.results.length > 0 ? (
                        <span className="text-sm text-secondary-900 dark:text-white">
                          {diagnosa.results[0].kerusakan.nama}
                        </span>
                      ) : (
                        <span className="text-sm text-secondary-500">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {diagnosa.results.length > 0 ? (
                        <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                          {(diagnosa.results[0].cfFinal * 100).toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-sm text-secondary-500">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={diagnosa.status === 'SELESAI' ? 'success' : 'warning'}
                        size="sm"
                      >
                        {diagnosa.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link to={`/user/hasil-diagnosa/${diagnosa.id}`}>
                        <Button variant="ghost" size="sm">
                          Detail
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <History className="h-12 w-12 text-secondary-400 mx-auto mb-3" />
            <p className="text-secondary-600 dark:text-secondary-400 mb-4">
              Belum ada riwayat diagnosa
            </p>
            <Link to="/user/konsultasi">
              <Button size="sm" leftIcon={<Wrench className="h-4 w-4" />}>
                Mulai Diagnosa
              </Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
};

export default UserDashboard;
