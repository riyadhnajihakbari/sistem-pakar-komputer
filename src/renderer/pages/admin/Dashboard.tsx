import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Database,
  Activity,
  TrendingUp,
  Settings,
  FileText,
  ChevronRight,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Card, Badge, LoadingSpinner } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface DashboardStats {
  totalUsers: number;
  totalGejalas: number;
  totalKerusakans: number;
  totalRules: number;
  totalDiagnosas: number;
  totalKasus: number;
  recentDiagnosas: {
    id: string;
    createdAt: string;
    user: { nama: string };
    results: { kerusakan: { nama: string }; cfFinal: number }[];
  }[];
  kerusakanStats: { nama: string; count: number }[];
  diagnosaByDay: { date: string; count: number }[];
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/dashboard/admin');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const kerusakanChartData = {
    labels: stats?.kerusakanStats.map((k) => k.nama.substring(0, 15) + '...') || [],
    datasets: [
      {
        data: stats?.kerusakanStats.map((k) => k.count) || [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(139, 92, 246, 0.8)',
        ],
        borderWidth: 0,
      },
    ],
  };

  const diagnosaChartData = {
    labels: stats?.diagnosaByDay.map((d) =>
      new Date(d.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    ) || [],
    datasets: [
      {
        label: 'Jumlah Diagnosa',
        data: stats?.diagnosaByDay.map((d) => d.count) || [],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderRadius: 4,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Dashboard Admin
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola sistem pakar troubleshooting komputer
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/backup">
            <Button variant="outline" leftIcon={<Database className="h-4 w-4" />}>
              Backup
            </Button>
          </Link>
          <Link to="/admin/konfigurasi-scan">
            <Button variant="outline" leftIcon={<Settings className="h-4 w-4" />}>
              Konfigurasi
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="text-center">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl w-fit mx-auto mb-3">
            <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalUsers || 0}
          </p>
          <p className="text-sm text-secondary-500">Total User</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl w-fit mx-auto mb-3">
            <Activity className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalGejalas || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Gejala</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl w-fit mx-auto mb-3">
            <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalKerusakans || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Kerusakan</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl w-fit mx-auto mb-3">
            <FileText className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalRules || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Rule</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl w-fit mx-auto mb-3">
            <TrendingUp className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalDiagnosas || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Diagnosa</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl w-fit mx-auto mb-3">
            <Database className="h-6 w-6 text-orange-600 dark:text-orange-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalKasus || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Kasus</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Diagnosa 7 Hari Terakhir
          </h2>
          <div className="h-64">
            <Bar
              data={diagnosaChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 },
                  },
                },
              }}
            />
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Distribusi Kerusakan
          </h2>
          <div className="h-64 flex items-center justify-center">
            {stats?.kerusakanStats && stats.kerusakanStats.length > 0 ? (
              <Doughnut
                data={kerusakanChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'right',
                      labels: {
                        boxWidth: 12,
                        font: { size: 11 },
                      },
                    },
                  },
                }}
              />
            ) : (
              <p className="text-secondary-500">Belum ada data</p>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Aksi Cepat
          </h2>
          <div className="space-y-2">
            <Link
              to="/admin/gejala"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary-50 dark:bg-secondary-700/50 hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
            >
              <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Kelola Gejala
              </span>
              <ChevronRight className="h-4 w-4 text-secondary-400" />
            </Link>
            <Link
              to="/admin/kerusakan"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary-50 dark:bg-secondary-700/50 hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
            >
              <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Kelola Kerusakan
              </span>
              <ChevronRight className="h-4 w-4 text-secondary-400" />
            </Link>
            <Link
              to="/admin/aturan-forward"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary-50 dark:bg-secondary-700/50 hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
            >
              <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Kelola Rule Forward
              </span>
              <ChevronRight className="h-4 w-4 text-secondary-400" />
            </Link>
            <Link
              to="/admin/user"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary-50 dark:bg-secondary-700/50 hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
            >
              <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Manajemen User
              </span>
              <ChevronRight className="h-4 w-4 text-secondary-400" />
            </Link>
          </div>
        </Card>

        {/* Recent Diagnosa */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Diagnosa Terbaru
            </h2>
            <Link
              to="/admin/diagnosa"
              className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              Lihat Semua
            </Link>
          </div>

          {stats?.recentDiagnosas && stats.recentDiagnosas.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-secondary-200 dark:border-secondary-700">
                    <th className="text-left py-2 text-sm font-medium text-secondary-500">User</th>
                    <th className="text-left py-2 text-sm font-medium text-secondary-500">
                      Hasil
                    </th>
                    <th className="text-left py-2 text-sm font-medium text-secondary-500">CF</th>
                    <th className="text-left py-2 text-sm font-medium text-secondary-500">
                      Tanggal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentDiagnosas.map((diagnosa) => (
                    <tr
                      key={diagnosa.id}
                      className="border-b border-secondary-100 dark:border-secondary-800 last:border-0"
                    >
                      <td className="py-3 text-sm text-secondary-900 dark:text-white">
                        {diagnosa.user.nama}
                      </td>
                      <td className="py-3 text-sm">
                        {diagnosa.results.length > 0 ? (
                          diagnosa.results[0].kerusakan.nama
                        ) : (
                          <span className="text-secondary-400">-</span>
                        )}
                      </td>
                      <td className="py-3">
                        {diagnosa.results.length > 0 ? (
                          <Badge variant="primary" size="sm">
                            {(diagnosa.results[0].cfFinal * 100).toFixed(0)}%
                          </Badge>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 text-sm text-secondary-500">
                        {new Date(diagnosa.createdAt).toLocaleDateString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-secondary-500 py-8">Belum ada diagnosa</p>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
