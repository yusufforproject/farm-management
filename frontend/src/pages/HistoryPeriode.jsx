import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { History, Eye, Download, Calendar } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const HistoryPeriode = () => {
  const [periodeList, setPeriodeList] = useState([]);
  const [selectedPeriode, setSelectedPeriode] = useState(null);
  const [rhupData, setRhupData] = useState(null);
  const [showDialog, setShowDialog] = useState(false);

  const fetchPeriodeList = async () => {
    try {
      const response = await axios.get(`${API}/periode`);
      setPeriodeList(response.data);
    } catch (error) {
      toast.error('Gagal memuat daftar periode');
    }
  };

  useEffect(() => {
    fetchPeriodeList();
  }, []);

  const handleViewDetails = async (periode) => {
    try {
      const response = await axios.get(`${API}/rhup/${periode.id}`);
      setRhupData(response.data);
      setSelectedPeriode(periode);
      setShowDialog(true);
    } catch (error) {
      toast.error('Gagal memuat detail periode');
    }
  };

  const handleExportPDF = async (periode) => {
    try {
      const response = await axios.get(`${API}/export-pdf/${periode.id}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `RHUP_${periode.nama_periode}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('PDF berhasil diunduh!');
    } catch (error) {
      toast.error('Gagal mengunduh PDF');
    }
  };

  return (
    <div className="space-y-8" data-testid="history-periode-page">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-emerald-600 rounded-xl">
          <History className="h-8 w-8 text-white" />
        </div>
        <div>
          <h1 className="text-4xl font-bold text-slate-800">History Periode</h1>
          <p className="text-slate-600 mt-1">Lihat semua periode dan laporannya</p>
        </div>
      </div>

      <Card className="bg-white shadow-lg" data-testid="periode-list-card">
        <CardHeader className="border-b border-slate-200 bg-slate-50">
          <CardTitle className="text-xl text-slate-800">Daftar Periode</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Nama Periode</TableHead>
                  <TableHead>Tanggal Mulai</TableHead>
                  <TableHead>Tanggal Selesai</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {periodeList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-slate-500 py-8">
                      <Calendar className="h-12 w-12 mx-auto mb-2 text-slate-400" />
                      <p>Belum ada periode</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  periodeList.map((periode) => (
                    <TableRow key={periode.id} data-testid={`periode-row-${periode.id}`}>
                      <TableCell className="font-semibold">{periode.nama_periode}</TableCell>
                      <TableCell>{new Date(periode.tanggal_mulai).toLocaleDateString('id-ID')}</TableCell>
                      <TableCell>{new Date(periode.tanggal_selesai).toLocaleDateString('id-ID')}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={periode.status === 'aktif' ? 'default' : 'secondary'}
                          className={periode.status === 'aktif' ? 'bg-emerald-600' : 'bg-slate-400'}
                          data-testid={`status-${periode.id}`}
                        >
                          {periode.status === 'aktif' ? 'Aktif' : 'Selesai'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleViewDetails(periode)}
                            className="hover:bg-blue-50 hover:text-blue-600"
                            data-testid={`view-detail-${periode.id}`}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Detail
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleExportPDF(periode)}
                            className="hover:bg-emerald-50 hover:text-emerald-600"
                            data-testid={`export-pdf-${periode.id}`}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            PDF
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="detail-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl">Detail RHUP - {selectedPeriode?.nama_periode}</DialogTitle>
          </DialogHeader>
          {rhupData && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-emerald-50 border border-emerald-200">
                  <CardContent className="pt-4">
                    <p className="text-sm text-slate-600">Total Pendapatan</p>
                    <p className="text-xl font-bold text-emerald-600">Rp {rhupData.pendapatan.total.toLocaleString('id-ID')}</p>
                  </CardContent>
                </Card>
                <Card className="bg-red-50 border border-red-200">
                  <CardContent className="pt-4">
                    <p className="text-sm text-slate-600">Total Biaya</p>
                    <p className="text-xl font-bold text-red-600">Rp {rhupData.biaya.total.toLocaleString('id-ID')}</p>
                  </CardContent>
                </Card>
                <Card className="bg-blue-50 border border-blue-200">
                  <CardContent className="pt-4">
                    <p className="text-sm text-slate-600">Total Bonus</p>
                    <p className="text-xl font-bold text-blue-600">Rp {rhupData.bonus.total.toLocaleString('id-ID')}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Net Profit */}
              <Card className="bg-gradient-to-r from-slate-100 to-slate-50 border-2">
                <CardContent className="py-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-slate-800">NET PROFIT</span>
                    <span className={`text-2xl font-bold ${
                      rhupData.pendapatan.total - rhupData.biaya.total + rhupData.bonus.total >= 0 
                        ? 'text-green-600' 
                        : 'text-orange-600'
                    }`}>
                      Rp {(rhupData.pendapatan.total - rhupData.biaya.total + rhupData.bonus.total).toLocaleString('id-ID')}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Data Tables */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg mb-2">Biaya ({rhupData.biaya.items.length} item)</h3>
                  <div className="text-sm text-slate-600">
                    Total: Rp {rhupData.biaya.total.toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Pendapatan</h3>
                  <div className="text-sm text-slate-600">
                    Total Tonase: {rhupData.pendapatan.total_tonase.toFixed(2)} Kg
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Data Truk ({rhupData.data_truk.length} data)</h3>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HistoryPeriode;