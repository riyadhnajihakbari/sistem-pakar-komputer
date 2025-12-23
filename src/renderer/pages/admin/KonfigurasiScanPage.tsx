import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, Cpu, HardDrive, MemoryStick, Thermometer, Wifi } from 'lucide-react';
import { Card, Badge, LoadingSpinner, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface AgentConfig {
  id: string;
  scanInterval: number;
  cpuThreshold: number;
  cpuTempThreshold: number;
  ramThreshold: number;
  diskThreshold: number;
  gpuThreshold: number;
  gpuTempThreshold: number;
  networkCheckInterval: number;
  autoDetectEnabled: boolean;
}

interface GejalaMapping {
  id: string;
  agentKey: string;
  gejalaId: string;
  operator: string;
  threshold: number;
  gejala: {
    kode: string;
    nama: string;
  };
}

const defaultConfig: AgentConfig = {
  id: '',
  scanInterval: 60,
  cpuThreshold: 80,
  cpuTempThreshold: 80,
  ramThreshold: 85,
  diskThreshold: 90,
  gpuThreshold: 90,
  gpuTempThreshold: 85,
  networkCheckInterval: 30,
  autoDetectEnabled: true,
};

const KonfigurasiScanPage: React.FC = () => {
  const [config, setConfig] = useState<AgentConfig>(defaultConfig);
  const [mappings, setMappings] = useState<GejalaMapping[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const [configRes, mappingRes] = await Promise.all([
        api.get('/agent/config'),
        api.get('/agent/mappings'),
      ]);
      setConfig(configRes.data.data || defaultConfig);
      setMappings(mappingRes.data.data || []);
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveConfig = async () => {
    setIsSaving(true);
    try {
      await api.put('/agent/config', config);
      toast.success('Konfigurasi berhasil disimpan');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan konfigurasi');
    } finally {
      setIsSaving(false);
    }
  };

  const updateMapping = async (id: string, threshold: number) => {
    try {
      await api.put(`/agent/mappings/${id}`, { threshold });
      setMappings(prev => prev.map(m => m.id === id ? { ...m, threshold } : m));
      toast.success('Mapping berhasil diupdate');
    } catch (error) {
      toast.error('Gagal update mapping');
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Konfigurasi Scan Agent
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Atur parameter monitoring hardware
          </p>
        </div>
        <Button leftIcon={<Save className="h-4 w-4" />} onClick={saveConfig} isLoading={isSaving}>
          Simpan Konfigurasi
        </Button>
      </div>

      <Alert variant="info" title="Tentang Agent">
        Agent adalah program Python yang berjalan di komputer user untuk memonitor kondisi hardware.
        Data yang dikumpulkan akan digunakan untuk mendeteksi gejala secara otomatis.
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Pengaturan Umum
          </h2>

          <div className="space-y-4">
            <Input
              label="Interval Scan (detik)"
              type="number"
              min={10}
              max={300}
              value={config.scanInterval}
              onChange={(e) => setConfig({ ...config, scanInterval: parseInt(e.target.value) || 60 })}
              helperText="Jarak waktu antar scan (10-300 detik)"
            />

            <Input
              label="Interval Cek Network (detik)"
              type="number"
              min={10}
              max={120}
              value={config.networkCheckInterval}
              onChange={(e) => setConfig({ ...config, networkCheckInterval: parseInt(e.target.value) || 30 })}
            />

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="autoDetect"
                checked={config.autoDetectEnabled}
                onChange={(e) => setConfig({ ...config, autoDetectEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="autoDetect" className="text-sm text-secondary-700 dark:text-secondary-300">
                Aktifkan deteksi gejala otomatis
              </label>
            </div>
          </div>
        </Card>

        {/* CPU Settings */}
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-500" />
            Threshold CPU
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
                CPU Usage Threshold (%)
              </label>
              <input
                type="range"
                min={50}
                max={100}
                value={config.cpuThreshold}
                onChange={(e) => setConfig({ ...config, cpuThreshold: parseInt(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-secondary-500 mt-1">
                <span>50%</span>
                <span className="font-medium text-primary-600">{config.cpuThreshold}%</span>
                <span>100%</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
                CPU Temperature Threshold (°C)
              </label>
              <input
                type="range"
                min={60}
                max={100}
                value={config.cpuTempThreshold}
                onChange={(e) => setConfig({ ...config, cpuTempThreshold: parseInt(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-secondary-500 mt-1">
                <span>60°C</span>
                <span className="font-medium text-primary-600">{config.cpuTempThreshold}°C</span>
                <span>100°C</span>
              </div>
            </div>
          </div>
        </Card>

        {/* RAM Settings */}
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <MemoryStick className="h-5 w-5 text-purple-500" />
            Threshold RAM
          </h2>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              RAM Usage Threshold (%)
            </label>
            <input
              type="range"
              min={50}
              max={100}
              value={config.ramThreshold}
              onChange={(e) => setConfig({ ...config, ramThreshold: parseInt(e.target.value) })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-secondary-500 mt-1">
              <span>50%</span>
              <span className="font-medium text-primary-600">{config.ramThreshold}%</span>
              <span>100%</span>
            </div>
          </div>
        </Card>

        {/* Disk Settings */}
        <Card>
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-green-500" />
            Threshold Storage
          </h2>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Disk Usage Threshold (%)
            </label>
            <input
              type="range"
              min={50}
              max={100}
              value={config.diskThreshold}
              onChange={(e) => setConfig({ ...config, diskThreshold: parseInt(e.target.value) })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-secondary-500 mt-1">
              <span>50%</span>
              <span className="font-medium text-primary-600">{config.diskThreshold}%</span>
              <span>100%</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Gejala Mappings */}
      <Card>
        <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
          Mapping Agent Key → Gejala
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 dark:bg-secondary-700/50">
              <tr>
                <th className="text-left py-2 px-4 text-sm font-medium text-secondary-600">Agent Key</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-secondary-600">Gejala</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-secondary-600">Operator</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-secondary-600">Threshold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
              {mappings.map((mapping) => (
                <tr key={mapping.id}>
                  <td className="py-2 px-4">
                    <code className="text-sm bg-secondary-100 dark:bg-secondary-700 px-2 py-1 rounded">
                      {mapping.agentKey}
                    </code>
                  </td>
                  <td className="py-2 px-4">
                    <div>
                      <span className="text-xs text-secondary-500">[{mapping.gejala.kode}]</span>
                      <p className="text-sm text-secondary-900 dark:text-white">{mapping.gejala.nama}</p>
                    </div>
                  </td>
                  <td className="py-2 px-4">
                    <Badge variant="info" size="sm">{mapping.operator}</Badge>
                  </td>
                  <td className="py-2 px-4">
                    <input
                      type="number"
                      value={mapping.threshold}
                      onChange={(e) => updateMapping(mapping.id, parseFloat(e.target.value) || 0)}
                      className="w-20 px-2 py-1 text-sm rounded border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default KonfigurasiScanPage;
