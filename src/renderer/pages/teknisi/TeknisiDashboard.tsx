import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle, Clock, AlertTriangle, ChevronRight, TrendingUp } from 'lucide-react';
import { Card, Badge, LoadingSpinner } from '../../components/common';
import Button from '../../components/common/Button';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';

interface TeknisiStats {
  totalKasus: number;
  kasusMenunggu: number;
  kasusDiproses: number;
  kasusSelesai: number;
  recentKasus: {
    id: string;
    judul: string;
    status: string;
    prioritas: string;
    createdAt: string;
    user?: { nama: string };
  }[];
}

const TeknisiDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<TeknisiStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/dashboard/teknisi');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
      // Set default stats jika gagal load
      setStats({
        totalKasus: 0,
        kasusMenunggu: 0,
        kasusDiproses: 0,
        kasusSelesai: 0,
        recentKasus: [],
      });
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Selamat Datang, {user?.nama || 'Teknisi'}! 👋
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola kasus troubleshooting dari user
          </p>
        </div>
        <Link to="/teknisi/kasus">
          <Button leftIcon={<Briefcase className="h-4 w-4" />}>
            Lihat Semua Kasus
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="text-center">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl w-fit mx-auto mb-3">
            <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.totalKasus || 0}
          </p>
          <p className="text-sm text-secondary-500">Total Kasus</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl w-fit mx-auto mb-3">
            <Clock className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.kasusMenunggu || 0}
          </p>
          <p className="text-sm text-secondary-500">Menunggu</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl w-fit mx-auto mb-3">
            <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.kasusDiproses || 0}
          </p>
          <p className="text-sm text-secondary-500">Diproses</p>
        </Card>

        <Card className="text-center">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl w-fit mx-auto mb-3">
            <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats?.kasusSelesai || 0}
          </p>
          <p className="text-sm text-secondary-500">Selesai</p>
        </Card>
      </div>

      {/* Recent Cases */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
            Kasus Terbaru
          </h2>
          <Link
            to="/teknisi/kasus"
            className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
          >
            Lihat Semua
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {stats?.recentKasus && stats.recentKasus.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-secondary-200 dark:border-secondary-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500">Judul</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500">User</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500">Prioritas</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-500">Tanggal</th>
                  <th className="text-right py-3 px-4"></th>
                </tr>
              </thead>
              <tbody>
                {stats.recentKasus.map((kasus) => (
                  <tr
                    key={kasus.id}
                    className="border-b border-secondary-100 dark:border-secondary-800 last:border-0"
                  >
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium text-secondary-900 dark:text-white">
                        {kasus.judul}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-sm text-secondary-600 dark:text-secondary-400">
                      {kasus.user?.nama || 'Unknown User'}
                    </td>
                    <td className="py-3 px-4">{getPrioritasBadge(kasus.prioritas)}</td>
                    <td className="py-3 px-4">{getStatusBadge(kasus.status)}</td>
                    <td className="py-3 px-4 text-sm text-secondary-500">
                      {new Date(kasus.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link to={`/teknisi/analisis/${kasus.id}`}>
                        <Button variant="ghost" size="sm">Detail</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <Briefcase className="h-12 w-12 text-secondary-300 mx-auto mb-3" />
            <p className="text-secondary-500">Belum ada kasus masuk</p>
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link to="/teknisi/kasus?status=MENUNGGU">
          <Card hover>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-medium text-secondary-900 dark:text-white">Kasus Menunggu</h3>
                <p className="text-sm text-secondary-500">
                  {stats?.kasusMenunggu || 0} kasus perlu ditangani
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-secondary-400 ml-auto" />
            </div>
          </Card>
        </Link>

        <Link to="/teknisi/saran-rule">
          <Card hover>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-medium text-secondary-900 dark:text-white">Saran Rule Baru</h3>
                <p className="text-sm text-secondary-500">
                  Ajukan gejala atau rule baru
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-secondary-400 ml-auto" />
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
};

export default TeknisiDashboard;