import React, { useState, useEffect } from 'react';
import { Plus, Send, Clock, CheckCircle, XCircle, Lightbulb } from 'lucide-react';
import { Card, Badge, Modal, LoadingSpinner, EmptyState, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface SaranRule {
  id: string;
  tipe: string;
  judul: string;
  deskripsi: string;
  status: string;
  createdAt: string;
  user: { nama: string };
}

interface SaranForm {
  tipe: string;
  judul: string;
  deskripsi: string;
}

const SaranRulePage: React.FC = () => {
  const [sarans, setSarans] = useState<SaranRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFormModal, setShowFormModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<SaranForm>({ tipe: 'GEJALA', judul: '', deskripsi: '' });

  useEffect(() => {
    loadSarans();
  }, []);

  const loadSarans = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/saran-rule');
      setSarans(response.data.data || []);
    } catch (error) {
      console.error('Failed to load saran:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.judul.trim() || !form.deskripsi.trim()) {
      toast.error('Judul dan deskripsi harus diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/saran-rule', form);
      toast.success('Saran berhasil dikirim');
      setShowFormModal(false);
      setForm({ tipe: 'GEJALA', judul: '', deskripsi: '' });
      loadSarans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal mengirim saran');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'MENUNGGU': return <Badge variant="warning" size="sm">Menunggu Review</Badge>;
      case 'DISETUJUI': return <Badge variant="success" size="sm">Disetujui</Badge>;
      case 'DITOLAK': return <Badge variant="danger" size="sm">Ditolak</Badge>;
      default: return <Badge size="sm">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'MENUNGGU': return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'DISETUJUI': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'DITOLAK': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Clock className="h-5 w-5 text-secondary-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Saran Rule Baru</h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Ajukan saran gejala atau rule baru untuk sistem pakar
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowFormModal(true)}>
          Ajukan Saran
        </Button>
      </div>

      <Alert variant="info" title="Tentang Saran Rule">
        Sebagai teknisi, Anda dapat mengajukan saran untuk menambah gejala atau rule baru berdasarkan
        pengalaman menangani kasus. Saran akan direview oleh admin sebelum ditambahkan ke sistem.
      </Alert>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : sarans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Lightbulb className="h-12 w-12" />}
            title="Belum ada saran"
            description="Anda belum mengajukan saran rule. Klik tombol di atas untuk mengajukan saran baru."
            action={
              <Button onClick={() => setShowFormModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Ajukan Saran Pertama
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sarans.map((saran) => (
            <Card key={saran.id}>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">{getStatusIcon(saran.status)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={saran.tipe === 'GEJALA' ? 'info' : 'primary'} size="sm">
                      {saran.tipe}
                    </Badge>
                    {getStatusBadge(saran.status)}
                  </div>
                  <h3 className="font-medium text-secondary-900 dark:text-white">{saran.judul}</h3>
                  <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1 line-clamp-2">
                    {saran.deskripsi}
                  </p>
                  <p className="text-xs text-secondary-400 mt-2">
                    {new Date(saran.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title="Ajukan Saran Baru"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Tipe Saran
            </label>
            <select
              value={form.tipe}
              onChange={(e) => setForm({ ...form, tipe: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm"
            >
              <option value="GEJALA">Gejala Baru</option>
              <option value="RULE">Rule Baru</option>
              <option value="KERUSAKAN">Kerusakan Baru</option>
              <option value="SOLUSI">Solusi Baru</option>
            </select>
          </div>

          <Input
            label="Judul"
            placeholder="Judul singkat untuk saran Anda"
            value={form.judul}
            onChange={(e) => setForm({ ...form, judul: e.target.value })}
          />

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Deskripsi Detail
            </label>
            <textarea
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Jelaskan secara detail saran Anda, termasuk alasan dan contoh kasus jika ada..."
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm resize-none h-32"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowFormModal(false)} fullWidth>
              Batal
            </Button>
            <Button
              onClick={handleSubmit}
              isLoading={isSubmitting}
              fullWidth
              leftIcon={<Send className="h-4 w-4" />}
            >
              Kirim Saran
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SaranRulePage;
