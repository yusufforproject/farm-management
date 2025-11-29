import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { FileText, Download, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const LaporanRHUP = () => {
  const [activePeriode, setActivePeriode] = useState(null);
  const [rhupData, setRhupData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchActivePeriode = async () => {
    try {
      const response = await axios.get(`${API}/periode/aktif`);
      setActivePeriode(response.data);
      fetchRHUPData(response.data.id);
    } catch (error) {
      if (error.response?.status === 404) {
        setActivePeriode(null);
      }
      setLoading(false);
    }
  };

  const fetchRHUPData = async (periodeId) => {
    try {
      const response = await axios.get(`${API}/rhup/${periodeId}`);
      setRhupData(response.data);
    } catch (error) {
      toast.error('Gagal memuat data RHUP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivePeriode();
  }, []);

  const handleExportPDF = async () => {
    try {
      const response = await axios.get(`${API}/export-pdf/${activePeriode.id}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `RHUP_${activePeriode.nama_periode}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('PDF berhasil diunduh!');
    } catch (error) {
      toast.error('Gagal mengunduh PDF');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!activePeriode) {
    return (
      <div className="max-w-2xl mx-auto mt-20">
        <Card className="border-2 border-dashed border-slate-300 shadow-lg">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <AlertCircle className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-2xl font-semibold text-slate-700 mb-2">Tidak Ada Periode Aktif</h3>
            <p className="text-slate-500 text-center">Silakan buat periode baru di Dashboard terlebih dahulu</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPendapatan = rhupData?.pendapatan?.total || 0;
  const totalBiaya = rhupData?.biaya?.total || 0;
  const totalBonus = rhupData?.bonus?.total || 0;

  return (
    <div className="space-y-8" data-testid="laporan-rhup-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-slate-800">Laporan RHUP</h1>
          <p className="text-slate-600 mt-2">Periode: <span className="font-semibold text-emerald-600">{activePeriode.nama_periode}</span></p>
        </div>
        <Button onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-700" data-testid="export-pdf-btn">
          <Download className="mr-2 h-5 w-5" />
          Export PDF
        </Button>
      </div>

      {/* Section 1: Biaya */}
      <Card className="bg-white shadow-lg" data-testid="biaya-section-card">
        <CardHeader className="border-b border-slate-200 bg-red-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-600 rounded-lg">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <CardTitle className="text-2xl text-slate-800">1. BIAYA</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="w-16">No</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Jumlah</TableHead>
                  <TableHead>Harga Kontrak</TableHead>
                  <TableHead>Sub</TableHead>
                  <TableHead className="text-right font-bold">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rhupData?.biaya?.items?.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>{item.item_name}</TableCell>
                    <TableCell>{item.jumlah.toLocaleString('id-ID')} {item.unit}</TableCell>
                    <TableCell>Rp {item.harga_kontrak.toLocaleString('id-ID')}</TableCell>
                    <TableCell className="font-semibold">Rp {item.sub_total.toLocaleString('id-ID')}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-red-50 font-bold">
                  <TableCell colSpan={2} className="text-red-600">Total</TableCell>
                  <TableCell className="text-red-600">{rhupData?.biaya?.total_tonase.toFixed(2)} Kg</TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                  <TableCell className="text-right text-red-600 text-lg">Rp {totalBiaya.toLocaleString('id-ID')}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Pendapatan */}
      <Card className="bg-white shadow-lg" data-testid="pendapatan-section-card">
        <CardHeader className="border-b border-slate-200 bg-emerald-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-lg">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <CardTitle className="text-2xl text-slate-800">2. PENDAPATAN</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="w-16">No</TableHead>
                  <TableHead>Range Average</TableHead>
                  <TableHead>Tonase</TableHead>
                  <TableHead>Harga Kontrak</TableHead>
                  <TableHead className="text-right font-bold">Sub Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rhupData?.pendapatan?.ranges?.filter(r => r.tonase > 0).map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-semibold">{item.range}</TableCell>
                    <TableCell>{item.tonase.toFixed(2)} Kg</TableCell>
                    <TableCell>Rp {item.harga_kontrak.toLocaleString('id-ID')}</TableCell>
                    <TableCell className="text-right font-semibold text-emerald-600">Rp {item.sub_total.toLocaleString('id-ID')}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-emerald-50 font-bold">
                  <TableCell colSpan={2} className="text-emerald-600">Total</TableCell>
                  <TableCell className="text-emerald-600">{rhupData?.pendapatan?.total_tonase.toFixed(2)} Kg</TableCell>
                  <TableCell></TableCell>
                  <TableCell className="text-right text-emerald-600 text-lg">Rp {totalPendapatan.toLocaleString('id-ID')}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Bonus */}
      {rhupData?.bonus?.items?.length > 0 && (
        <Card className="bg-white shadow-lg" data-testid="bonus-section-card">
          <CardHeader className="border-b border-slate-200 bg-blue-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <CardTitle className="text-2xl text-slate-800">3. BONUS</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-16">No</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right font-bold">Nilai</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rhupData?.bonus?.items?.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>{item.item_name}</TableCell>
                      <TableCell className="text-right font-semibold text-blue-600">Rp {item.nilai.toLocaleString('id-ID')}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-blue-50 font-bold">
                    <TableCell colSpan={2} className="text-blue-600">Total</TableCell>
                    <TableCell className="text-right text-blue-600 text-lg">Rp {totalBonus.toLocaleString('id-ID')}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      <Card className="bg-gradient-to-r from-slate-50 to-slate-100 shadow-xl border-2" data-testid="summary-card">
        <CardContent className="py-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <span className="text-lg font-semibold text-slate-700">Total Pendapatan</span>
              <span className="text-2xl font-bold text-emerald-600">Rp {totalPendapatan.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b">
              <span className="text-lg font-semibold text-slate-700">Total Biaya</span>
              <span className="text-2xl font-bold text-red-600">Rp {totalBiaya.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b">
              <span className="text-lg font-semibold text-slate-700">Total Bonus</span>
              <span className="text-2xl font-bold text-blue-600">Rp {totalBonus.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between items-center pt-4 border-t-2 border-slate-300">
              <span className="text-xl font-bold text-slate-800">NET PROFIT</span>
              <span className={`text-3xl font-bold ${
                totalPendapatan - totalBiaya + totalBonus >= 0 ? 'text-green-600' : 'text-orange-600'
              }`}>
                Rp {(totalPendapatan - totalBiaya + totalBonus).toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LaporanRHUP;