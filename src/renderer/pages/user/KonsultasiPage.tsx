import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../utils/api';
import {
  Search,
  ChevronRight,
  ChevronDown,
  CheckCircle,
  Loader2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Gejala {
  id: string;
  kode: string;
  nama: string;
  deskripsi?: string;
  kategoriId: string;
  kategori: { id: string; nama: string };
}

interface SelectedGejala {
  gejalaId: string;
  cfUser: number;
}

const cfOptions = [
  { value: 0.2, label: 'Tidak Yakin', description: 'Gejala mungkin tidak ada' },
  { value: 0.4, label: 'Kurang Yakin', description: 'Gejala kadang muncul' },
  { value: 0.6, label: 'Cukup Yakin', description: 'Gejala sering muncul' },
  { value: 0.8, label: 'Yakin', description: 'Gejala hampir selalu ada' },
  { value: 1.0, label: 'Sangat Yakin', description: 'Gejala selalu muncul' },
];

const KonsultasiPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [selectedGejalas, setSelectedGejalas] = useState<SelectedGejala[]>([]);
  const [showCfModal, setShowCfModal] = useState<string | null>(null);

  // Fetch gejalas
  const { data: gejalasData, isLoading } = useQuery({
    queryKey: ['gejalas', search],
    queryFn: async () => {
      const response = await api.get('/gejala', {
        params: { search, limit: 100 },
      });
      return response.data;
    },
  });

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.get('/gejala/kategori/list');
      return response.data;
    },
  });

  // Start diagnosis mutation
  const diagnosaMutation = useMutation({
    mutationFn: async (gejalas: SelectedGejala[]) => {
      const response = await api.post('/diagnosa/start', { gejalas });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Diagnosa berhasil!');
      navigate(`/user/hasil-diagnosa/${data.data.id}`);
    },
    onError: () => {
      toast.error('Gagal melakukan diagnosa');
    },
  });

  const gejalas: Gejala[] = gejalasData?.data || [];
  const categories = categoriesData?.data || [];

  // Group gejalas by category
  const gejalasByCategory = gejalas.reduce(
    (acc, gejala) => {
      const catId = gejala.kategoriId;
      if (!acc[catId]) acc[catId] = [];
      acc[catId].push(gejala);
      return acc;
    },
    {} as Record<string, Gejala[]>
  );

  const toggleCategory = (catId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSelectGejala = (gejalaId: string) => {
    const isSelected = selectedGejalas.some((sg) => sg.gejalaId === gejalaId);

    if (isSelected) {
      setSelectedGejalas((prev) => prev.filter((sg) => sg.gejalaId !== gejalaId));
    } else {
      setShowCfModal(gejalaId);
    }
  };

  const handleSetCf = (cfUser: number) => {
    if (showCfModal) {
      setSelectedGejalas((prev) => [
        ...prev,
        { gejalaId: showCfModal, cfUser },
      ]);
      setShowCfModal(null);
    }
  };

  const getSelectedGejala = (gejalaId: string) => {
    return selectedGejalas.find((sg) => sg.gejalaId === gejalaId);
  };

  const handleSubmit = () => {
    if (selectedGejalas.length === 0) {
      toast.error('Pilih minimal 1 gejala');
      return;
    }
    diagnosaMutation.mutate(selectedGejalas);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Konsultasi Gejala
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Pilih gejala yang dialami komputer Anda dan tentukan tingkat keyakinan
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gejala List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Cari gejala..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>

          {/* Info */}
          <div className="alert-info">
            <HelpCircle className="w-5 h-5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium">Petunjuk:</p>
              <p>
                Klik pada gejala untuk memilihnya, lalu tentukan seberapa yakin Anda
                bahwa gejala tersebut dialami komputer Anda.
              </p>
            </div>
          </div>

          {/* Categories & Gejalas */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-16 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {categories.map((category: { id: string; nama: string }) => (
                <div key={category.id} className="card overflow-hidden">
                  {/* Category Header */}
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{category.nama}</span>
                      <span className="badge badge-gray">
                        {gejalasByCategory[category.id]?.length || 0} gejala
                      </span>
                    </div>
                    {expandedCategories.includes(category.id) ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                  </button>

                  {/* Gejalas */}
                  {expandedCategories.includes(category.id) && (
                    <div className="border-t border-gray-200 dark:border-gray-700">
                      {gejalasByCategory[category.id]?.map((gejala) => {
                        const selected = getSelectedGejala(gejala.id);
                        return (
                          <button
                            key={gejala.id}
                            onClick={() => handleSelectGejala(gejala.id)}
                            className={`w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0 ${
                              selected
                                ? 'bg-primary-50 dark:bg-primary-900/20'
                                : ''
                            }`}
                          >
                            <div className="flex items-start gap-3 text-left">
                              <div
                                className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                  selected
                                    ? 'bg-primary-600 border-primary-600'
                                    : 'border-gray-300 dark:border-gray-600'
                                }`}
                              >
                                {selected && (
                                  <CheckCircle className="w-4 h-4 text-white" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                  <span className="text-primary-600">{gejala.kode}</span>{' '}
                                  - {gejala.nama}
                                </p>
                                {gejala.deskripsi && (
                                  <p className="text-sm text-gray-500 mt-1">
                                    {gejala.deskripsi}
                                  </p>
                                )}
                              </div>
                            </div>
                            {selected && (
                              <span className="badge badge-primary">
                                CF: {selected.cfUser}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      {(!gejalasByCategory[category.id] ||
                        gejalasByCategory[category.id].length === 0) && (
                        <p className="p-4 text-gray-500 text-center">
                          Tidak ada gejala dalam kategori ini
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Gejalas Summary */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            <h2 className="text-lg font-semibold mb-4">Gejala Dipilih</h2>

            {selectedGejalas.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500">Belum ada gejala dipilih</p>
              </div>
            ) : (
              <div className="space-y-3 mb-6">
                {selectedGejalas.map((sg) => {
                  const gejala = gejalas.find((g) => g.id === sg.gejalaId);
                  const cfOption = cfOptions.find((opt) => opt.value === sg.cfUser);
                  return (
                    <div
                      key={sg.gejalaId}
                      className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm">
                            {gejala?.kode} - {gejala?.nama}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {cfOption?.label} (CF: {sg.cfUser})
                          </p>
                        </div>
                        <button
                          onClick={() => handleSelectGejala(sg.gejalaId)}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={selectedGejalas.length === 0 || diagnosaMutation.isPending}
              className="btn-primary w-full"
            >
              {diagnosaMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Memproses...
                </>
              ) : (
                <>
                  Mulai Diagnosa
                  <ChevronRight className="w-5 h-5 ml-2" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* CF Selection Modal */}
      {showCfModal && (
        <div className="modal-overlay" onClick={() => setShowCfModal(null)}>
          <div className="modal-content p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">Tingkat Keyakinan</h3>
            <p className="text-gray-500 mb-4">
              Seberapa yakin Anda bahwa gejala ini dialami komputer Anda?
            </p>

            <div className="space-y-2">
              {cfOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleSetCf(option.value)}
                  className="w-full p-4 text-left rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{option.label}</p>
                      <p className="text-sm text-gray-500">{option.description}</p>
                    </div>
                    <span className="badge badge-primary">{option.value}</span>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowCfModal(null)}
              className="btn-secondary w-full mt-4"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default KonsultasiPage;
