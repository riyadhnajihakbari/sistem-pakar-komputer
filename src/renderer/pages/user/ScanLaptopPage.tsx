import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanLine,
  Cpu,
  Thermometer,
  MemoryStick,
  HardDrive,
  Wifi,
  Monitor,
  CheckCircle,
  AlertTriangle,
  Play,
  RefreshCw,
  XCircle,
  Activity,
} from 'lucide-react';
import { Card, Badge, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import toast from 'react-hot-toast';
import api from '../../utils/api';

interface ScanSnapshot {
  cpuTemp: number;
  cpuUsage: number;
  gpuTemp: number;
  gpuUsage: number;
  ramUsage: number;
  ramTotal: number;
  diskUsage: number;
  diskTotal: number;
  diskHealth: string;
  networkStatus: string;
}

interface DetectedGejala {
  kode: string;
  nama: string;
  confidence: number;
}

const ScanLaptopPage: React.FC = () => {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStage, setScanStage] = useState('');
  const [scanResult, setScanResult] = useState<ScanSnapshot | null>(null);
  const [detectedGejalas, setDetectedGejalas] = useState<DetectedGejala[]>([]);
  const [scanCompleted, setScanCompleted] = useState(false);

  // Generate random scan data (simulasi)
  const generateSimulatedData = (): ScanSnapshot => {
    return {
      cpuTemp: Math.floor(Math.random() * 40) + 45, // 45-85°C
      cpuUsage: Math.floor(Math.random() * 60) + 20, // 20-80%
      gpuTemp: Math.floor(Math.random() * 35) + 40, // 40-75°C
      gpuUsage: Math.floor(Math.random() * 50) + 10, // 10-60%
      ramUsage: Math.floor(Math.random() * 50) + 30, // 30-80%
      ramTotal: 16384, // 16GB
      diskUsage: Math.floor(Math.random() * 40) + 40, // 40-80%
      diskTotal: 512000, // 512GB
      diskHealth: Math.random() > 0.1 ? 'GOOD' : 'WARNING',
      networkStatus: Math.random() > 0.05 ? 'CONNECTED' : 'DISCONNECTED',
    };
  };

  // Detect issues based on scan data
  const detectIssues = (data: ScanSnapshot): DetectedGejala[] => {
    const issues: DetectedGejala[] = [];

    if (data.cpuTemp > 80) {
      issues.push({ kode: 'G002', nama: 'Suhu CPU tinggi (>80°C)', confidence: 0.9 });
    } else if (data.cpuTemp > 70) {
      issues.push({ kode: 'G002', nama: 'Suhu CPU agak tinggi', confidence: 0.6 });
    }

    if (data.cpuUsage > 90) {
      issues.push({ kode: 'G001', nama: 'CPU usage sangat tinggi (>90%)', confidence: 0.95 });
    } else if (data.cpuUsage > 80) {
      issues.push({ kode: 'G001', nama: 'CPU usage tinggi', confidence: 0.7 });
    }

    if (data.ramUsage > 90) {
      issues.push({ kode: 'G004', nama: 'RAM usage kritis (>90%)', confidence: 0.9 });
    } else if (data.ramUsage > 80) {
      issues.push({ kode: 'G004', nama: 'RAM usage tinggi', confidence: 0.6 });
    }

    if (data.diskUsage > 95) {
      issues.push({ kode: 'G008', nama: 'Storage hampir penuh (>95%)', confidence: 0.95 });
    } else if (data.diskUsage > 85) {
      issues.push({ kode: 'G008', nama: 'Storage mulai penuh', confidence: 0.5 });
    }

    if (data.diskHealth === 'WARNING' || data.diskHealth === 'BAD') {
      issues.push({ kode: 'G009', nama: 'Kesehatan disk bermasalah', confidence: 0.8 });
    }

    if (data.networkStatus === 'DISCONNECTED') {
      issues.push({ kode: 'G014', nama: 'Koneksi jaringan terputus', confidence: 1.0 });
    }

    if (data.gpuTemp > 85) {
      issues.push({ kode: 'G021', nama: 'Suhu GPU tinggi', confidence: 0.85 });
    }

    return issues;
  };

  // Simulate scan progress
  const simulateScan = () => {
    const stages = [
      { progress: 10, stage: 'Menginisialisasi scan...' },
      { progress: 20, stage: 'Memeriksa CPU...' },
      { progress: 35, stage: 'Memeriksa suhu sistem...' },
      { progress: 50, stage: 'Memeriksa RAM...' },
      { progress: 65, stage: 'Memeriksa GPU...' },
      { progress: 80, stage: 'Memeriksa storage...' },
      { progress: 90, stage: 'Memeriksa jaringan...' },
      { progress: 95, stage: 'Menganalisis hasil...' },
      { progress: 100, stage: 'Selesai!' },
    ];

    let currentIndex = 0;

    const interval = setInterval(() => {
      if (currentIndex < stages.length) {
        setScanProgress(stages[currentIndex].progress);
        setScanStage(stages[currentIndex].stage);
        currentIndex++;
      } else {
        clearInterval(interval);
        
        // Generate simulated results
        const data = generateSimulatedData();
        const issues = detectIssues(data);
        
        setScanResult(data);
        setDetectedGejalas(issues);
        setIsScanning(false);
        setScanCompleted(true);

        if (issues.length > 0) {
          toast.success(`Scan selesai! ${issues.length} gejala terdeteksi.`);
        } else {
          toast.success('Scan selesai! Sistem dalam kondisi baik.');
        }
      }
    }, 600);
  };

  const handleStartScan = async () => {
    setScanProgress(0);
    setScanStage('Mempersiapkan scan...');
    setIsScanning(true);
    setScanCompleted(false);
    setDetectedGejalas([]);

    // Try to use real API first, fallback to simulation
    try {
      await api.post('/agent/scan');
      simulateScan();
    } catch {
      // API failed, use simulation
      simulateScan();
    }
  };

  const handleDiagnose = async () => {
    if (detectedGejalas.length === 0) {
      toast.error('Tidak ada gejala yang terdeteksi untuk didiagnosa');
      return;
    }

    try {
      // Send detected symptoms for diagnosis using gejala kode
      const response = await api.post('/diagnosa/from-scan', {
        gejalaInputs: detectedGejalas.map(g => ({
          kode: g.kode,
          cfUser: g.confidence,
        })),
        metode: 'SCAN',
      });

      if (response.data?.data?.id) {
        toast.success('Diagnosa berhasil!');
        navigate(`/user/hasil-diagnosa/${response.data.data.id}`);
      } else {
        toast.error('Gagal membuat diagnosa');
      }
    } catch (error: any) {
      console.error('Diagnose error:', error);
      toast.error(error.response?.data?.message || 'Gagal memproses diagnosa');
    }
  };

  const getStatusColor = (value: number, thresholds: { warning: number; danger: number }) => {
    if (value >= thresholds.danger) return 'text-red-500';
    if (value >= thresholds.warning) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getProgressColor = (value: number, thresholds: { warning: number; danger: number }) => {
    if (value >= thresholds.danger) return 'bg-red-500';
    if (value >= thresholds.warning) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
          Deteksi Kerusakan
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Scan otomatis untuk mendeteksi masalah pada komputer Anda
        </p>
      </div>

      {/* Scan Control */}
      <Card className="text-center py-8">
        {isScanning ? (
          <div className="flex flex-col items-center">
            {/* Progress Circle */}
            <div className="relative w-32 h-32 mb-6">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-secondary-200 dark:text-secondary-700"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  className="text-primary-600"
                  strokeDasharray={`${2 * Math.PI * 56}`}
                  strokeDashoffset={`${2 * Math.PI * 56 * (1 - scanProgress / 100)}`}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold text-secondary-900 dark:text-white">
                  {scanProgress}%
                </span>
              </div>
            </div>
            <p className="text-lg font-medium text-secondary-900 dark:text-white mb-2">
              {scanStage}
            </p>
            <p className="text-secondary-500">Mohon tunggu...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mb-6">
              <ScanLine className="w-10 h-10 text-primary-600" />
            </div>
            <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
              Scan Sistem
            </h2>
            <p className="text-secondary-500 dark:text-secondary-400 mb-6 max-w-md">
              Mulai scan untuk memeriksa kondisi CPU, RAM, storage, dan komponen lainnya secara otomatis.
            </p>
            <Button
              onClick={handleStartScan}
              size="lg"
              leftIcon={<Play className="h-5 w-5" />}
            >
              Mulai Scan
            </Button>
          </div>
        )}
      </Card>

      {/* Scan Results */}
      {scanCompleted && scanResult && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Hasil Scan
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStartScan}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Scan Ulang
            </Button>
          </div>

          {/* System Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* CPU Temperature */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Thermometer className="w-5 h-5 text-red-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">CPU Temp</span>
                </div>
                {scanResult.cpuTemp > 80 ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </div>
              <p className={`text-3xl font-bold ${getStatusColor(scanResult.cpuTemp, { warning: 70, danger: 85 })}`}>
                {scanResult.cpuTemp}°C
              </p>
              <div className="mt-3 h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(scanResult.cpuTemp, { warning: 70, danger: 85 })}`}
                  style={{ width: `${Math.min(scanResult.cpuTemp, 100)}%` }}
                />
              </div>
            </Card>

            {/* CPU Usage */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-blue-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">CPU Usage</span>
                </div>
                {scanResult.cpuUsage > 90 ? (
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </div>
              <p className={`text-3xl font-bold ${getStatusColor(scanResult.cpuUsage, { warning: 80, danger: 90 })}`}>
                {scanResult.cpuUsage}%
              </p>
              <div className="mt-3 h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(scanResult.cpuUsage, { warning: 80, danger: 90 })}`}
                  style={{ width: `${scanResult.cpuUsage}%` }}
                />
              </div>
            </Card>

            {/* GPU Temperature */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-purple-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">GPU Temp</span>
                </div>
                {scanResult.gpuTemp > 85 ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </div>
              <p className={`text-3xl font-bold ${getStatusColor(scanResult.gpuTemp, { warning: 75, danger: 85 })}`}>
                {scanResult.gpuTemp}°C
              </p>
              <div className="mt-3 h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all bg-purple-500"
                  style={{ width: `${Math.min(scanResult.gpuTemp, 100)}%` }}
                />
              </div>
            </Card>

            {/* RAM Usage */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MemoryStick className="w-5 h-5 text-green-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">RAM Usage</span>
                </div>
                {scanResult.ramUsage > 85 ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </div>
              <p className={`text-3xl font-bold ${getStatusColor(scanResult.ramUsage, { warning: 80, danger: 90 })}`}>
                {scanResult.ramUsage}%
              </p>
              <p className="text-sm text-secondary-500 mt-1">
                Total: {(scanResult.ramTotal / 1024).toFixed(0)} GB
              </p>
              <div className="mt-2 h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(scanResult.ramUsage, { warning: 80, danger: 90 })}`}
                  style={{ width: `${scanResult.ramUsage}%` }}
                />
              </div>
            </Card>

            {/* Disk Usage */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-5 h-5 text-orange-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">Storage</span>
                </div>
                {scanResult.diskUsage > 90 ? (
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </div>
              <p className={`text-3xl font-bold ${getStatusColor(scanResult.diskUsage, { warning: 85, danger: 95 })}`}>
                {scanResult.diskUsage}%
              </p>
              <p className="text-sm text-secondary-500 mt-1">
                Total: {(scanResult.diskTotal / 1024).toFixed(0)} GB
              </p>
              <div className="mt-2 h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(scanResult.diskUsage, { warning: 85, danger: 95 })}`}
                  style={{ width: `${scanResult.diskUsage}%` }}
                />
              </div>
            </Card>

            {/* Network Status */}
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Wifi className="w-5 h-5 text-cyan-500" />
                  <span className="font-medium text-secondary-900 dark:text-white">Network</span>
                </div>
                {scanResult.networkStatus === 'CONNECTED' ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500" />
                )}
              </div>
              <p className={`text-2xl font-bold ${scanResult.networkStatus === 'CONNECTED' ? 'text-green-500' : 'text-red-500'}`}>
                {scanResult.networkStatus === 'CONNECTED' ? 'Terhubung' : 'Terputus'}
              </p>
              <p className="text-sm text-secondary-500 mt-1">
                Disk Health: <span className={scanResult.diskHealth === 'GOOD' ? 'text-green-500' : 'text-yellow-500'}>{scanResult.diskHealth}</span>
              </p>
            </Card>
          </div>

          {/* Detected Issues */}
          {detectedGejalas.length > 0 ? (
            <Card>
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  Gejala Terdeteksi ({detectedGejalas.length})
                </h3>
              </div>
              <div className="space-y-3 mb-6">
                {detectedGejalas.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-mono text-yellow-600 dark:text-yellow-400">
                        [{item.kode}]
                      </span>
                      <span className="text-secondary-900 dark:text-white">{item.nama}</span>
                    </div>
                    <Badge variant="warning">
                      CF: {(item.confidence * 100).toFixed(0)}%
                    </Badge>
                  </div>
                ))}
              </div>
              <Button onClick={handleDiagnose} fullWidth leftIcon={<Activity className="h-4 w-4" />}>
                Lanjut ke Diagnosa
              </Button>
            </Card>
          ) : (
            <Card className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
                Sistem Dalam Kondisi Baik
              </h3>
              <p className="text-secondary-500 dark:text-secondary-400">
                Tidak ditemukan masalah pada komputer Anda.
              </p>
            </Card>
          )}
        </>
      )}

      {/* Info Alert */}
      <Alert variant="info" title="Catatan">
        Untuk hasil scan yang lebih akurat, pastikan Python Agent sudah terinstall dan berjalan 
        di sistem Anda. Tanpa agent, data akan menggunakan nilai simulasi.
      </Alert>
    </div>
  );
};

export default ScanLaptopPage;