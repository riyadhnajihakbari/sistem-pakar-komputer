import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  HelpCircle,
  MessageSquare,
  ThumbsUp,
  Wrench,
  History,
  Search,
} from 'lucide-react';
import { Card, Badge, LoadingSpinner, Modal, Alert, EmptyState } from '../../components/common';
import Button from '../../components/common/Button';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';

interface DiagnosaResult {
  id: string;
  createdAt: string;
  metode: string;
  status: string;
  user: { nama: string; email: string };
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
    cfCombine: number;
    cfFinal: number;
    kerusakan: {
      kode: string;
      nama: string;
      deskripsi: string;
      severity: string;
      penyebab: string;
      dampak: string;
      kategori: { nama: string };
      solusiKerusakans: {
        prioritas: number;
        solusi: {
          id: string;
          nama: string;
          deskripsi: string;
          jenis: string;
          tingkatKesulitan: string;
          estimasiWaktu: number;
          langkahSolusis: {
            urutan: number;
            judul: string;
            deskripsi: string;
            isOtomatis: boolean;
          }[];
        };
      }[];
    };
    ruleForward: {
      kode: string;
      nama: string;
      gejalaItems: {
        gejala: { kode: string; nama: string };
        cfPakar: number;
      }[];
    };
  }[];
}

interface DiagnosaListItem {
  id: string;
  createdAt: string;
  metode: string;
  status: string;
  gejalas: { gejala: { nama: string } }[];
  results: { kerusakan: { nama: string; severity: string }; cfFinal: number }[];
}

const HasilDiagnosaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [diagnosa, setDiagnosa] = useState<DiagnosaResult | null>(null);
  const [recentDiagnosas, setRecentDiagnosas] = useState<DiagnosaListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedResult, setExpandedResult] = useState<string | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackKomentar, setFeedbackKomentar] = useState('');

  useEffect(() => {
    if (id) {
      // Jika ada ID, load diagnosa spesifik
      loadDiagnosa();
    } else {
      // Jika tidak ada ID, load diagnosa terbaru
      loadRecentDiagnosas();
    }
  }, [id]);

  const loadDiagnosa = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/diagnosa/${id}`);
      setDiagnosa(response.data.data);
      if (response.data.data.results.length > 0) {
        setExpandedResult(response.data.data.results[0].id);
      }
    } catch (error: any) {
      console.error('Failed to load diagnosa:', error);
      // Jika 404, redirect ke halaman tanpa ID
      if (error.response?.status === 404) {
        toast.error('Diagnosa tidak ditemukan');
        navigate('/user/hasil-diagnosa', { replace: true });
      } else {
        toast.error('Gagal memuat hasil diagnosa');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadRecentDiagnosas = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/diagnosa/history?limit=5&status=SELESAI');
      setRecentDiagnosas(response.data.data || []);
      
      // Jika ada diagnosa terbaru, otomatis load yang pertama
      if (response.data.data && response.data.data.length > 0) {
        const latestId = response.data.data[0].id;
        navigate(`/user/hasil-diagnosa/${latestId}`, { replace: true });
      }
    } catch (error) {
      console.error('Failed to load recent diagnosas:', error);
      toast.error('Gagal memuat riwayat diagnosa');
    } finally {
      setIsLoading(false);
    }
  };

  const getInterpretation = (cf: number): string => {
    if (cf >= 0.9) return 'Sangat Yakin';
    if (cf >= 0.8) return 'Yakin';
    if (cf >= 0.7) return 'Cukup Yakin';
    if (cf >= 0.6) return 'Kemungkinan Besar';
    if (cf >= 0.5) return 'Kemungkinan';
    return 'Kemungkinan Kecil';
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'KRITIS':
        return <Badge variant="danger">Kritis</Badge>;
      case 'TINGGI':
        return <Badge variant="warning">Tinggi</Badge>;
      case 'SEDANG':
        return <Badge variant="info">Sedang</Badge>;
      default:
        return <Badge variant="success">Rendah</Badge>;
    }
  };

  const downloadPDF = () => {
    if (!diagnosa) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(18);
    doc.text('Laporan Hasil Diagnosa', pageWidth / 2, 20, { align: 'center' });

    doc.setFontSize(10);
    doc.text(`Tanggal: ${new Date(diagnosa.createdAt).toLocaleString('id-ID')}`, 14, 35);
    doc.text(`ID Diagnosa: ${diagnosa.id}`, 14, 42);

    // Gejala
    doc.setFontSize(14);
    doc.text('Gejala yang Dipilih:', 14, 55);
    doc.setFontSize(10);

    let yPos = 62;
    diagnosa.gejalas.forEach((g, i) => {
      doc.text(`${i + 1}. ${g.gejala.nama} (CF: ${(g.cfUser * 100).toFixed(0)}%)`, 18, yPos);
      yPos += 7;
    });

    // Hasil
    yPos += 10;
    doc.setFontSize(14);
    doc.text('Hasil Diagnosa:', 14, yPos);
    yPos += 10;

    doc.setFontSize(10);
    diagnosa.results.forEach((result, i) => {
      doc.setFontSize(12);
      doc.text(`${i + 1}. ${result.kerusakan.nama}`, 18, yPos);
      yPos += 7;

      doc.setFontSize(10);
      doc.text(`   Tingkat Kepastian: ${(result.cfFinal * 100).toFixed(1)}%`, 18, yPos);
      yPos += 6;
      doc.text(`   Severity: ${result.kerusakan.severity}`, 18, yPos);
      yPos += 10;

      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
    });

    doc.save(`diagnosa-${diagnosa.id}.pdf`);
    toast.success('PDF berhasil diunduh');
  };

  const submitFeedback = async () => {
    try {
      await api.post(`/diagnosa/${id}/feedback`, {
        rating: feedbackRating,
        komentar: feedbackKomentar,
        isHelpful: feedbackRating >= 3,
      });
      toast.success('Terima kasih atas feedback Anda!');
      setShowFeedbackModal(false);
    } catch (error) {
      toast.error('Gagal menyimpan feedback');
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Jika tidak ada ID dan tidak ada diagnosa terbaru
  if (!id && recentDiagnosas.length === 0) {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="text-center py-12">
          <Search className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
            Belum Ada Hasil Diagnosa
          </h2>
          <p className="text-secondary-500 mb-6">
            Anda belum pernah melakukan diagnosa. Silakan lakukan konsultasi gejala atau deteksi kerusakan terlebih dahulu.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/user/konsultasi">
              <Button leftIcon={<FileText className="h-4 w-4" />}>
                Konsultasi Gejala
              </Button>
            </Link>
            <Link to="/user/scan-laptop">
              <Button variant="outline" leftIcon={<Search className="h-4 w-4" />}>
                Deteksi Kerusakan
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Jika tidak ada diagnosa (setelah load)
  if (!diagnosa) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
          Diagnosa Tidak Ditemukan
        </h2>
        <p className="text-secondary-500 mb-4">
          Diagnosa yang Anda cari tidak ditemukan atau sudah dihapus.
        </p>
        <div className="flex gap-3 justify-center">
          <Link to="/user/riwayat">
            <Button leftIcon={<History className="h-4 w-4" />}>
              Lihat Riwayat
            </Button>
          </Link>
          <Link to="/user/konsultasi">
            <Button variant="outline">
              Diagnosa Baru
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Hasil Diagnosa
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            {new Date(diagnosa.createdAt).toLocaleString('id-ID', {
              dateStyle: 'full',
              timeStyle: 'short',
            })}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={downloadPDF}
          >
            Download PDF
          </Button>
          <Button
            variant="ghost"
            leftIcon={<ThumbsUp className="h-4 w-4" />}
            onClick={() => setShowFeedbackModal(true)}
          >
            Beri Feedback
          </Button>
        </div>
      </div>

      {/* Summary */}
      {diagnosa.results.length > 0 ? (
        <Alert
          variant={
            diagnosa.results[0].kerusakan.severity === 'KRITIS'
              ? 'danger'
              : diagnosa.results[0].kerusakan.severity === 'TINGGI'
              ? 'warning'
              : 'info'
          }
          title="Kemungkinan Kerusakan Utama"
        >
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold">{diagnosa.results[0].kerusakan.nama}</p>
              <p className="text-sm opacity-80">
                Tingkat Kepastian: {(diagnosa.results[0].cfFinal * 100).toFixed(1)}% (
                {getInterpretation(diagnosa.results[0].cfFinal)})
              </p>
            </div>
            {getSeverityBadge(diagnosa.results[0].kerusakan.severity)}
          </div>
        </Alert>
      ) : (
        <Alert variant="success" title="Tidak Ditemukan Kerusakan">
          Berdasarkan gejala yang Anda pilih, sistem tidak mendeteksi kerusakan yang signifikan.
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Results */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
              Detail Hasil Diagnosa
            </h2>

            {diagnosa.results.length > 0 ? (
              <div className="space-y-4">
                {diagnosa.results.map((result) => (
                  <div
                    key={result.id}
                    className="border border-secondary-200 dark:border-secondary-700 rounded-lg overflow-hidden"
                  >
                    {/* Result Header */}
                    <button
                      onClick={() =>
                        setExpandedResult(expandedResult === result.id ? null : result.id)
                      }
                      className="w-full flex items-center justify-between p-4 bg-secondary-50 dark:bg-secondary-700/50 hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 font-bold">
                          {result.ranking}
                        </div>
                        <div className="text-left">
                          <h3 className="font-medium text-secondary-900 dark:text-white">
                            {result.kerusakan.nama}
                          </h3>
                          <p className="text-sm text-secondary-500">
                            CF: {(result.cfFinal * 100).toFixed(1)}% •{' '}
                            {result.kerusakan.kategori.nama}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {getSeverityBadge(result.kerusakan.severity)}
                        {expandedResult === result.id ? (
                          <ChevronDown className="h-5 w-5 text-secondary-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-secondary-400" />
                        )}
                      </div>
                    </button>

                    {/* Result Content */}
                    {expandedResult === result.id && (
                      <div className="p-4 space-y-4">
                        {/* Description */}
                        <div>
                          <h4 className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                            Deskripsi
                          </h4>
                          <p className="text-secondary-600 dark:text-secondary-400">
                            {result.kerusakan.deskripsi || '-'}
                          </p>
                        </div>

                        {/* Penyebab & Dampak */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <h4 className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                              Penyebab
                            </h4>
                            <p className="text-sm text-secondary-600 dark:text-secondary-400">
                              {result.kerusakan.penyebab || '-'}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                              Dampak
                            </h4>
                            <p className="text-sm text-secondary-600 dark:text-secondary-400">
                              {result.kerusakan.dampak || '-'}
                            </p>
                          </div>
                        </div>

                        {/* Matched Rule */}
                        {result.ruleForward && (
                          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2 flex items-center gap-2">
                              <HelpCircle className="h-4 w-4" />
                              Rule yang Cocok: {result.ruleForward.nama}
                            </h4>
                            <div className="text-sm text-blue-600 dark:text-blue-400">
                              Gejala pada rule:{' '}
                              {result.ruleForward.gejalaItems
                                ?.map((item) => item.gejala.nama)
                                .join(', ') || '-'}
                            </div>
                          </div>
                        )}

                        {/* Solutions */}
                        {result.kerusakan.solusiKerusakans && result.kerusakan.solusiKerusakans.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2 flex items-center gap-2">
                              <Wrench className="h-4 w-4" />
                              Solusi Perbaikan
                            </h4>
                            <div className="space-y-3">
                              {result.kerusakan.solusiKerusakans.map((sk) => (
                                <div
                                  key={sk.solusi.id}
                                  className="p-3 border border-secondary-200 dark:border-secondary-600 rounded-lg"
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h5 className="font-medium text-secondary-900 dark:text-white">
                                      {sk.solusi.nama}
                                    </h5>
                                    <div className="flex gap-2">
                                      <Badge
                                        variant={
                                          sk.solusi.jenis === 'OTOMATIS' ? 'primary' : 'default'
                                        }
                                        size="sm"
                                      >
                                        {sk.solusi.jenis}
                                      </Badge>
                                      <Badge
                                        variant={
                                          sk.solusi.tingkatKesulitan === 'MUDAH'
                                            ? 'success'
                                            : sk.solusi.tingkatKesulitan === 'SEDANG'
                                            ? 'warning'
                                            : 'danger'
                                        }
                                        size="sm"
                                      >
                                        {sk.solusi.tingkatKesulitan}
                                      </Badge>
                                    </div>
                                  </div>
                                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">
                                    {sk.solusi.deskripsi}
                                  </p>
                                  {sk.solusi.estimasiWaktu && (
                                    <p className="text-xs text-secondary-500">
                                      Estimasi waktu: {sk.solusi.estimasiWaktu} menit
                                    </p>
                                  )}
                                  <Link to={`/user/solusi/${result.kerusakan.kode}`}>
                                    <Button size="sm" variant="outline" className="mt-2">
                                      Lihat Detail Langkah
                                    </Button>
                                  </Link>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-secondary-600 dark:text-secondary-400">
                  Tidak ada kerusakan yang terdeteksi berdasarkan gejala yang dipilih
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar - Selected Symptoms */}
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
              Gejala yang Dipilih
            </h2>
            <div className="space-y-2">
              {diagnosa.gejalas.map((g) => (
                <div
                  key={g.id}
                  className="flex items-start gap-2 p-2 rounded-lg bg-secondary-50 dark:bg-secondary-700/50"
                >
                  <CheckCircle2 className="h-4 w-4 text-primary-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-secondary-900 dark:text-white">
                      {g.gejala.nama}
                    </p>
                    <p className="text-xs text-secondary-500">
                      {g.gejala.kategori.nama} • CF: {(g.cfUser * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-secondary-200 dark:border-secondary-700 space-y-2">
              <Link to={`/user/kirim-kasus?diagnosaId=${diagnosa.id}`}>
                <Button fullWidth variant="primary" leftIcon={<MessageSquare className="h-4 w-4" />}>
                  Kirim ke Teknisi
                </Button>
              </Link>
              <Link to="/user/riwayat">
                <Button fullWidth variant="outline" leftIcon={<History className="h-4 w-4" />}>
                  Lihat Riwayat
                </Button>
              </Link>
            </div>
          </Card>

          {/* Info Card */}
          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <div className="flex gap-3">
              <HelpCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
              <div>
                <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                  Butuh Bantuan?
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Jika solusi otomatis tidak berhasil, Anda dapat mengirim kasus ke teknisi untuk penanganan lebih lanjut.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Feedback Modal */}
      <Modal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        title="Beri Feedback"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2 block">
              Rating
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setFeedbackRating(rating)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold transition-colors ${
                    feedbackRating >= rating
                      ? 'bg-yellow-400 text-yellow-900'
                      : 'bg-secondary-100 dark:bg-secondary-700 text-secondary-400'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2 block">
              Komentar (opsional)
            </label>
            <textarea
              value={feedbackKomentar}
              onChange={(e) => setFeedbackKomentar(e.target.value)}
              placeholder="Berikan komentar tentang hasil diagnosa..."
              className="w-full px-3 py-2 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm resize-none h-24"
            />
          </div>

          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setShowFeedbackModal(false)} fullWidth>
              Batal
            </Button>
            <Button onClick={submitFeedback} fullWidth>
              Kirim Feedback
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default HasilDiagnosaPage;