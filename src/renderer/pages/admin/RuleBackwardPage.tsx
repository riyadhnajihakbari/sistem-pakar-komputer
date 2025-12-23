import React from 'react';
import { Card, Alert } from '../../components/common';
import { GitBranch } from 'lucide-react';

const RuleBackwardPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
          Aturan Backward Chaining
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Kelola aturan pencarian solusi berdasarkan kerusakan
        </p>
      </div>

      <Alert variant="info" title="Tentang Backward Chaining">
        Backward Chaining digunakan untuk mencari solusi berdasarkan kerusakan yang terdeteksi.
        Sistem akan menelusuri dari kerusakan menuju solusi yang sesuai.
      </Alert>

      <Card className="text-center py-12">
        <GitBranch className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
          Dalam Pengembangan
        </h2>
        <p className="text-secondary-500 dark:text-secondary-400 max-w-md mx-auto">
          Fitur manajemen aturan Backward Chaining sedang dalam pengembangan. 
          Saat ini sistem menggunakan relasi Kerusakan-Solusi yang dikelola melalui menu Solusi.
        </p>
      </Card>
    </div>
  );
};

export default RuleBackwardPage;
