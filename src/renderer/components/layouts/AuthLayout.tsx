import React from 'react';
import { Monitor, Cpu, Shield } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Cpu className="w-8 h-8 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">SistemPakar</span>
          </div>
        </div>

        <div className="space-y-8">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Troubleshooting Komputer
            <br />
            <span className="text-primary-200">Berbasis Sistem Pakar</span>
          </h1>
          <p className="text-lg text-primary-100 max-w-md">
            Diagnosa masalah komputer Anda dengan cerdas menggunakan teknologi Forward
            Chaining dan pemantauan sistem real-time.
          </p>

          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-white/10 rounded-lg">
                <Monitor className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Monitoring Real-time</h3>
                <p className="text-sm text-primary-200">
                  Pantau kesehatan sistem secara otomatis
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-white/10 rounded-lg">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Diagnosa Akurat</h3>
                <p className="text-sm text-primary-200">
                  Menggunakan metode Certainty Factor
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-primary-200 text-sm">
          © {new Date().getFullYear()} Sistem Pakar Troubleshooting Komputer
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50 dark:bg-gray-900">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
};

export default AuthLayout;
