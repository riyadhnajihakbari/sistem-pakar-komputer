import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../utils/api';
import {
  Stethoscope,
  ScanLine,
  History,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  Cpu,
  HardDrive,
  Thermometer,
  MemoryStick,
} from 'lucide-react';

const UserDashboard: React.FC = () => {
  const { user } = useAuth();

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['user-dashboard'],
    queryFn: async () => {
      const response = await api.get('/dashboard/user');
      return response.data;
    },
  });

  const data = dashboardData?.data;

  const quickActions = [
    {
      id: 'konsultasi',
      label: 'Konsultasi Gejala',
      description: 'Pilih gejala yang dialami komputer Anda',
      icon: Stethoscope,
      path: '/user/konsultasi',
      color: 'bg-blue-500',
    },
    {
      id: 'scan',
      label: 'Deteksi Kerusakan',
      description: 'Scan otomatis kondisi sistem',
      icon: ScanLine,
      path: '/user/scan-laptop',
      color: 'bg-green-500',
    },
    {
      id: 'riwayat',
      label: 'Riwayat Diagnosa',
      description: 'Lihat hasil diagnosa sebelumnya',
      icon: History,
      path: '/user/riwayat',
      color: 'bg-purple-500',
    },
    {
      id: 'kasus',
      label: 'Kirim ke Teknisi',
      description: 'Minta bantuan teknisi profesional',
      icon: Send,
      path: '/user/kirim-kasus',
      color: 'bg-orange-500',
    },
  ];

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'GOOD':
        return <CheckCircle className="w-8 h-8 text-green-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-8 h-8 text-yellow-500" />;
      case 'CRITICAL':
        return <AlertTriangle className="w-8 h-8 text-red-500" />;
      default:
        return <Activity className="w-8 h-8 text-gray-400" />;
    }
  };

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'text-green-600 dark:text-green-400';
      case 'WARNING':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'CRITICAL':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  const getHealthLabel = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'Baik';
      case 'WARNING':
        return 'Perlu Perhatian';
      case 'CRITICAL':
        return 'Kritis';
      default:
        return 'Belum Diketahui';
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="card p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Selamat Datang, {user?.nama}! 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Apa yang ingin Anda lakukan hari ini?
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action) => (
          <Link
            key={action.id}
            to={action.path}
            className="card-hover p-5 group"
          >
            <div
              className={`w-12 h-12 ${action.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
            >
              <action.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {action.label}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {action.description}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary-600" />
            Kondisi Sistem
          </h2>

          {isLoading ? (
            <div className="space-y-4">
              <div className="skeleton h-20 rounded-lg" />
              <div className="skeleton h-4 w-3/4" />
            </div>
          ) : data?.systemHealth ? (
            <div>
              <div className="flex items-center gap-4 mb-4">
                {getHealthIcon(data.systemHealth.status)}
                <div>
                  <p className={`text-xl font-bold ${getHealthColor(data.systemHealth.status)}`}>
                    {getHealthLabel(data.systemHealth.status)}
                  </p>
                  <p className="text-sm text-gray-500">
                    Terakhir scan:{' '}
                    {new Date(data.systemHealth.lastCheck).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              {/* Metrics */}
              {data.systemHealth.metrics && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Thermometer className="w-4 h-4" />
                      <span className="text-xs">CPU Temp</span>
                    </div>
                    <p className="font-semibold">
                      {data.systemHealth.metrics.cpuTemp || '-'}°C
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Cpu className="w-4 h-4" />
                      <span className="text-xs">CPU Usage</span>
                    </div>
                    <p className="font-semibold">
                      {data.systemHealth.metrics.cpuUsage || '-'}%
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <MemoryStick className="w-4 h-4" />
                      <span className="text-xs">RAM Usage</span>
                    </div>
                    <p className="font-semibold">
                      {data.systemHealth.metrics.ramUsage || '-'}%
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <HardDrive className="w-4 h-4" />
                      <span className="text-xs">Disk Usage</span>
                    </div>
                    <p className="font-semibold">
                      {data.systemHealth.metrics.diskUsage || '-'}%
                    </p>
                  </div>
                </div>
              )}

              {/* Issues */}
              {data.systemHealth.issues?.length > 0 && (
                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-1">
                    Masalah Terdeteksi:
                  </p>
                  <ul className="text-sm text-yellow-700 dark:text-yellow-400 space-y-1">
                    {data.systemHealth.issues.map((issue: string, i: number) => (
                      <li key={i}>• {issue}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <ScanLine className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500">Belum ada data scan</p>
              <Link to="/user/scan-laptop" className="btn-primary mt-4">
                Mulai Scan
              </Link>
            </div>
          )}
        </div>

        {/* Recent Diagnosa */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <History className="w-5 h-5 text-primary-600" />
              Diagnosa Terakhir
            </h2>
            <Link to="/user/riwayat" className="text-sm text-primary-600 hover:underline">
              Lihat Semua
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-16 rounded-lg" />
              ))}
            </div>
          ) : data?.recentDiagnosas?.length > 0 ? (
            <div className="space-y-3">
              {data.recentDiagnosas.map((diagnosa: {
                id: string;
                metode: string;
                results: Array<{
                  kerusakan: string;
                  severity: string;
                  cfFinal: number;
                }>;
                createdAt: string;
              }) => (
                <Link
                  key={diagnosa.id}
                  to={`/user/hasil-diagnosa/${diagnosa.id}`}
                  className="block p-4 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${diagnosa.metode === 'SCAN' ? 'badge-info' : 'badge-primary'}`}>
                          {diagnosa.metode === 'SCAN' ? 'Auto Scan' : 'Manual'}
                        </span>
                        <span className="text-sm text-gray-500">
                          {new Date(diagnosa.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      {diagnosa.results.length > 0 ? (
                        <p className="font-medium text-gray-900 dark:text-white">
                          {diagnosa.results[0].kerusakan}
                          {diagnosa.results.length > 1 && (
                            <span className="text-gray-500 text-sm ml-1">
                              +{diagnosa.results.length - 1} lainnya
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-gray-500">Tidak terdeteksi masalah</p>
                      )}
                    </div>
                    {diagnosa.results.length > 0 && (
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Kepastian</p>
                        <p className="font-semibold text-primary-600">
                          {(diagnosa.results[0].cfFinal * 100).toFixed(0)}%
                        </p>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Stethoscope className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500">Belum ada riwayat diagnosa</p>
              <Link to="/user/konsultasi" className="btn-primary mt-4">
                Mulai Diagnosa
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Stethoscope className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="stat-value">{data?.totals?.diagnosas || 0}</p>
              <p className="stat-label">Total Diagnosa</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
              <Send className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="stat-value">{data?.totals?.kasus || 0}</p>
              <p className="stat-label">Kasus Dikirim</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <Clock className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="stat-value">
                {data?.kasusStatus?.SELESAI || 0}/{data?.totals?.kasus || 0}
              </p>
              <p className="stat-label">Kasus Selesai</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
