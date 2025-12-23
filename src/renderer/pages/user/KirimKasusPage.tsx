import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Send,
  Loader2,
  AlertCircle,
  CheckCircle,
  FileText,
  Cpu,
  Thermometer,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { Card, Badge, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface DiagnosaResult {
  id: string;
  createdAt: string;
  metode: string;
  status: string;
  gejalas: {
    id: string;
    cfUser: number;
    gejala: {
      kode: string;
      nama: string;
      kategori: { nama: string };
    };
  }[];
  results: {
    id: string;
    ranking: number;
    cfFinal: number;
    kerusakan: {
      kode: string;
      nama: string;
      deskripsi: string;
      severity: string;
      kategori: { nama: string };
    };
  }[];
}

interface KasusForm {
  judul: string;
  deskripsi: string;
  prioritas: string;
  diagnosaId?: string;
}

const KirimKasusPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const diagnosaIdParam = searchParams.get('diagnosaId') || searchParams.get('diagnosa');
  
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState<KasusForm>({
    judul: '',
    deskripsi: '',
    prioritas: 'SEDANG',
    // Only set diagnosaId if it exists and is not empty
    ...(diagnosaIdParam && diagnosaIdParam.trim() !== '' ? { diagnosaId: diagnosaIdParam } : {}),
  });
  const [errors, setErrors] = useState<Partial<KasusForm>>({});

  // Fetch diagnosa if ID provided
  const { data: diagnosaData, isLoading: isLoadingDiagnosa } = useQuery({
    queryKey: ['diagnosa', diagnosaIdParam],
    queryFn: async () => {
      const response = await api.get(`/diagnosa/${diagnosaIdParam}`);
      return response.data;
    },
    enabled: !!diagnosaIdParam && diagnosaIdParam.trim() !== '',
  });

  const diagnosa: DiagnosaResult | null = diagnosaData?.data || null;

  // Auto-generate description when diagnosa loaded
  useEffect(() => {
    if (diagnosa) {
      const generatedContent = generateAutoContent(diagnosa);
      setFormData(prev => ({
        ...prev,
        judul: generatedContent.judul,
        deskripsi: generatedContent.deskripsi,
        prioritas: generatedContent.prioritas,
        diagnosaId: diagnosa.id,
      }));
    }
  }, [diagnosa]);

  // Generate auto content from diagnosa
  const generateAutoContent = (diag: DiagnosaResult) => {
    const topResult = diag.results[0];
    const gejalas = diag.gejalas;
    
    // Generate judul
    let judul = '';
    if (topResult) {
      judul = `Masalah: ${topResult.kerusakan.nama}`;
    } else if (gejalas.length > 0) {
      judul = `Keluhan: ${gejalas[0].gejala.nama}`;
    } else {
      judul = 'Permintaan Bantuan Teknis';
    }

    // Generate deskripsi
    let deskripsi = `=== LAPORAN HASIL DIAGNOSA SISTEM ===\n`;
    deskripsi += `Tanggal: ${new Date(diag.createdAt).toLocaleString('id-ID')}\n`;
    deskripsi += `Metode: ${diag.metode === 'SCAN' ? 'Scan Otomatis' : 'Konsultasi Manual'}\n\n`;

    // Gejala yang terdeteksi
    deskripsi += `📋 GEJALA YANG TERDETEKSI:\n`;
    deskripsi += `${'─'.repeat(40)}\n`;
    gejalas.forEach((g, i) => {
      deskripsi += `${i + 1}. [${g.gejala.kode}] ${g.gejala.nama}\n`;
      deskripsi += `   Kategori: ${g.gejala.kategori.nama}\n`;
      deskripsi += `   Tingkat Keyakinan: ${(g.cfUser * 100).toFixed(0)}%\n\n`;
    });

    // Hasil diagnosa
    if (diag.results.length > 0) {
      deskripsi += `\n🔍 HASIL DIAGNOSA:\n`;
      deskripsi += `${'─'.repeat(40)}\n`;
      diag.results.forEach((r, i) => {
        deskripsi += `${i + 1}. ${r.kerusakan.nama}\n`;
        deskripsi += `   Kode: ${r.kerusakan.kode}\n`;
        deskripsi += `   Kategori: ${r.kerusakan.kategori.nama}\n`;
        deskripsi += `   Severity: ${r.kerusakan.severity}\n`;
        deskripsi += `   Tingkat Kepastian: ${(r.cfFinal * 100).toFixed(1)}%\n`;
        if (r.kerusakan.deskripsi) {
          deskripsi += `   Deskripsi: ${r.kerusakan.deskripsi}\n`;
        }
        deskripsi += `\n`;
      });
    }

    // Catatan tambahan
    deskripsi += `\n📝 CATATAN TAMBAHAN:\n`;
    deskripsi += `${'─'.repeat(40)}\n`;
    deskripsi += `[Silakan tambahkan informasi tambahan di sini]\n`;
    deskripsi += `- Kapan masalah mulai terjadi?\n`;
    deskripsi += `- Langkah apa yang sudah dicoba?\n`;
    deskripsi += `- Spesifikasi komputer (opsional)\n`;

    // Determine prioritas based on severity
    let prioritas = 'SEDANG';
    if (topResult) {
      if (topResult.kerusakan.severity === 'KRITIS' || topResult.cfFinal >= 0.9) {
        prioritas = 'URGENT';
      } else if (topResult.kerusakan.severity === 'TINGGI' || topResult.cfFinal >= 0.7) {
        prioritas = 'TINGGI';
      } else if (topResult.cfFinal >= 0.5) {
        prioritas = 'SEDANG';
      } else {
        prioritas = 'RENDAH';
      }
    }

    return { judul, deskripsi, prioritas };
  };

  // Regenerate content
  const handleRegenerate = () => {
    if (diagnosa) {
      const generatedContent = generateAutoContent(diagnosa);
      setFormData(prev => ({
        ...prev,
        judul: generatedContent.judul,
        deskripsi: generatedContent.deskripsi,
        prioritas: generatedContent.prioritas,
      }));
      toast.success('Konten berhasil di-generate ulang');
    }
  };

  // Create kasus mutation
  const createKasusMutation = useMutation({
    mutationFn: async (data: KasusForm) => {
      // Remove undefined/empty diagnosaId
      const payload: Partial<KasusForm> = {
        judul: data.judul,
        deskripsi: data.deskripsi,
        prioritas: data.prioritas,
      };
      
      // Only include diagnosaId if it's a valid non-empty string
      if (data.diagnosaId && data.diagnosaId.trim() !== '') {
        payload.diagnosaId = data.diagnosaId;
      }
      
      console.log('Sending kasus payload:', { ...payload, deskripsi: payload.deskripsi?.substring(0, 50) });
      const response = await api.post('/kasus', payload);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Kasus berhasil dikirim ke teknisi');
      setIsSuccess(true);
    },
    onError: (error: any) => {
      console.error('Create kasus error:', error.response?.data);
      toast.error(error.response?.data?.message || 'Gagal mengirim kasus');
    },
  });

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Partial<KasusForm> = {};

    if (!formData.judul || formData.judul.length < 10) {
      newErrors.judul = 'Judul minimal 10 karakter';
    }

    if (!formData.deskripsi || formData.deskripsi.length < 30) {
      newErrors.deskripsi = 'Deskripsi minimal 30 karakter';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Mohon lengkapi form dengan benar');
      return;
    }

    createKasusMutation.mutate(formData);
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when typing
    if (errors[name as keyof KasusForm]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  // Success state
  if (isSuccess) {
    return (
      <div className="max-w-xl mx-auto">
        <Card className="p-8 text-center">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-secondary-900 dark:text-white mb-2">
            Kasus Berhasil Dikirim!
          </h2>
          <p className="text-secondary-500 mb-6">
            Tim teknisi akan meninjau kasus Anda dan memberikan respons secepatnya.
            Anda dapat memantau status kasus di halaman riwayat.
          </p>
          <div className="flex gap-4 justify-center">
            <Button onClick={() => navigate('/user/dashboard')}>
              Kembali ke Dashboard
            </Button>
            <Button variant="outline" onClick={() => setIsSuccess(false)}>
              Kirim Kasus Lain
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
          Kirim Kasus ke Teknisi
        </h1>
        <p className="text-secondary-500 dark:text-secondary-400 mt-1">
          Minta bantuan teknisi profesional untuk menangani masalah Anda
        </p>
      </div>

      {/* Diagnosa Summary */}
      {isLoadingDiagnosa && diagnosaIdParam && (
        <Card className="p-6">
          <div className="flex items-center justify-center gap-2 text-secondary-500">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Memuat data diagnosa...</span>
          </div>
        </Card>
      )}

      {diagnosa && (
        <Card className="p-5 bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary-600" />
              <h3 className="font-semibold text-primary-900 dark:text-primary-100">
                Data Diagnosa Terdeteksi
              </h3>
            </div>
            <Badge variant="primary">{diagnosa.metode}</Badge>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="bg-white dark:bg-secondary-800 rounded-lg p-3 text-center">
              <Cpu className="w-5 h-5 text-blue-500 mx-auto mb-1" />
              <p className="text-xs text-secondary-500">Gejala</p>
              <p className="font-bold text-secondary-900 dark:text-white">{diagnosa.gejalas.length}</p>
            </div>
            <div className="bg-white dark:bg-secondary-800 rounded-lg p-3 text-center">
              <AlertCircle className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
              <p className="text-xs text-secondary-500">Kerusakan</p>
              <p className="font-bold text-secondary-900 dark:text-white">{diagnosa.results.length}</p>
            </div>
            {diagnosa.results[0] && (
              <>
                <div className="bg-white dark:bg-secondary-800 rounded-lg p-3 text-center">
                  <Thermometer className="w-5 h-5 text-red-500 mx-auto mb-1" />
                  <p className="text-xs text-secondary-500">Severity</p>
                  <p className="font-bold text-secondary-900 dark:text-white">
                    {diagnosa.results[0].kerusakan.severity}
                  </p>
                </div>
                <div className="bg-white dark:bg-secondary-800 rounded-lg p-3 text-center">
                  <HardDrive className="w-5 h-5 text-green-500 mx-auto mb-1" />
                  <p className="text-xs text-secondary-500">Kepastian</p>
                  <p className="font-bold text-secondary-900 dark:text-white">
                    {(diagnosa.results[0].cfFinal * 100).toFixed(0)}%
                  </p>
                </div>
              </>
            )}
          </div>

          <p className="text-sm text-primary-700 dark:text-primary-300">
            ✅ Form sudah otomatis diisi berdasarkan hasil diagnosa. Anda bisa langsung kirim atau edit sesuai kebutuhan.
          </p>
        </Card>
      )}

      {/* Info Alert */}
      <Alert variant="info" title="Informasi">
        <p>
          {diagnosa 
            ? 'Form sudah diisi otomatis berdasarkan hasil diagnosa. Silakan review dan edit jika perlu sebelum mengirim.'
            : 'Jelaskan masalah Anda secara detail agar teknisi dapat memberikan solusi yang tepat.'}
        </p>
      </Alert>

      {/* Form */}
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Judul */}
          <div>
            <label htmlFor="judul" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
              Judul Kasus <span className="text-red-500">*</span>
            </label>
            <input
              id="judul"
              name="judul"
              type="text"
              value={formData.judul}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 rounded-lg border ${
                errors.judul 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-secondary-300 dark:border-secondary-600 focus:ring-primary-500'
              } bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white focus:outline-none focus:ring-2`}
              placeholder="Contoh: Laptop sering mati mendadak"
            />
            {errors.judul && (
              <p className="mt-1 text-sm text-red-500">{errors.judul}</p>
            )}
          </div>

          {/* Deskripsi */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="deskripsi" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Deskripsi Masalah <span className="text-red-500">*</span>
              </label>
              {diagnosa && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRegenerate}
                  leftIcon={<RefreshCw className="w-4 h-4" />}
                >
                  Generate Ulang
                </Button>
              )}
            </div>
            <textarea
              id="deskripsi"
              name="deskripsi"
              rows={15}
              value={formData.deskripsi}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 rounded-lg border font-mono text-sm ${
                errors.deskripsi 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-secondary-300 dark:border-secondary-600 focus:ring-primary-500'
              } bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white focus:outline-none focus:ring-2`}
              placeholder="Jelaskan masalah secara detail..."
            />
            {errors.deskripsi && (
              <p className="mt-1 text-sm text-red-500">{errors.deskripsi}</p>
            )}
            <p className="mt-1 text-sm text-secondary-500">
              {formData.deskripsi.length} karakter
            </p>
          </div>

          {/* Prioritas */}
          <div>
            <label htmlFor="prioritas" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
              Tingkat Prioritas
            </label>
            <select
              id="prioritas"
              name="prioritas"
              value={formData.prioritas}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="RENDAH">🟢 Rendah - Tidak mendesak</option>
              <option value="SEDANG">🟡 Sedang - Perlu penanganan</option>
              <option value="TINGGI">🟠 Tinggi - Mengganggu pekerjaan</option>
              <option value="URGENT">🔴 Urgent - Sangat mendesak</option>
            </select>
            {diagnosa && diagnosa.results[0] && (
              <p className="mt-1 text-sm text-secondary-500">
                💡 Prioritas otomatis dipilih berdasarkan severity kerusakan: {diagnosa.results[0].kerusakan.severity}
              </p>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-4 pt-4 border-t border-secondary-200 dark:border-secondary-700">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createKasusMutation.isPending}
              className="flex-1"
              leftIcon={createKasusMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            >
              {createKasusMutation.isPending ? 'Mengirim...' : 'Kirim Kasus'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Tips */}
      <Card className="p-4 bg-secondary-50 dark:bg-secondary-800/50">
        <h4 className="font-medium text-secondary-900 dark:text-white mb-2">💡 Tips untuk Respon Cepat:</h4>
        <ul className="text-sm text-secondary-600 dark:text-secondary-400 space-y-1">
          <li>• Sertakan screenshot jika ada pesan error</li>
          <li>• Jelaskan langkah-langkah yang sudah dicoba</li>
          <li>• Sebutkan kapan masalah mulai terjadi</li>
          <li>• Pilih prioritas yang sesuai dengan urgensi masalah</li>
        </ul>
      </Card>
    </div>
  );
};

export default KirimKasusPage;