import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Trash2, TruckIcon, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const InputDataTruk = () => {
  const [activePeriode, setActivePeriode] = useState(null);
  const [dataTruk, setDataTruk] = useState([]);
  const [formData, setFormData] = useState({
    tonase: '',
    ekor: ''
  });

  const fetchActivePeriode = async () => {
    try {
      const response = await axios.get(`${API}/periode/aktif`);
      setActivePeriode(response.data);
      fetchDataTruk(response.data.id);
    } catch (error) {
      if (error.response?.status === 404) {
        setActivePeriode(null);
      }
    }
  };

  const fetchDataTruk = async (periodeId) => {
    try {
      const response = await axios.get(`${API}/data-truk/${periodeId}`);
      setDataTruk(response.data);
    } catch (error) {
      console.error('Error fetching data truk:', error);
    }
  };

  useEffect(() => {
    fetchActivePeriode();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activePeriode) {
      toast.error('Tidak ada periode aktif!');
      return;
    }

    try {
      const data = {
        periode_id: activePeriode.id,
        tonase: parseFloat(formData.tonase),
        ekor: parseInt(formData.ekor)
      };

      await axios.post(`${API}/data-truk`, data);
      toast.success('Data truk berhasil ditambahkan!');
      setFormData({ tonase: '', ekor: '' });
      fetchDataTruk(activePeriode.id);
    } catch (error) {
      toast.error('Gagal menambahkan data truk');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus data ini?')) {
      try {
        await axios.delete(`${API}/data-truk/${id}`);
        toast.success('Data truk berhasil dihapus!');
        fetchDataTruk(activePeriode.id);
      } catch (error) {
        toast.error('Gagal menghapus data truk');
      }
    }
  };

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

  return (
    <div className="space-y-8" data-testid="input-data-truk-page">
      <div>
        <h1 className="text-4xl font-bold text-slate-800">Input Data Per Truk</h1>
        <p className="text-slate-600 mt-2">Periode: <span className="font-semibold text-emerald-600">{activePeriode.nama_periode}</span></p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="bg-white shadow-lg lg:col-span-1" data-testid="input-form-card">
          <CardHeader className="border-b border-slate-200 bg-emerald-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-600 rounded-lg">
                <TruckIcon className="h-5 w-5 text-white" />
              </div>
              <CardTitle className="text-xl text-slate-800">Input Data</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="tonase">Tonase (Kg)</Label>
                <Input
                  id="tonase"
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={formData.tonase}
                  onChange={(e) => setFormData({ ...formData, tonase: e.target.value })}
                  required
                  data-testid="tonase-input"
                />
              </div>
              <div>
                <Label htmlFor="ekor">Ekor</Label>
                <Input
                  id="ekor"
                  type="number"
                  placeholder="0"
                  value={formData.ekor}
                  onChange={(e) => setFormData({ ...formData, ekor: e.target.value })}
                  required
                  data-testid="ekor-input"
                />
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="submit-data-truk-btn">
                Simpan Data
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-lg lg:col-span-2" data-testid="data-truk-table-card">
          <CardHeader className="border-b border-slate-200 bg-slate-50">
            <CardTitle className="text-xl text-slate-800">Daftar Data Truk</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>No</TableHead>
                    <TableHead>Tonase (Kg)</TableHead>
                    <TableHead>Ekor</TableHead>
                    <TableHead>Average</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataTruk.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-slate-500 py-8">
                        Belum ada data truk
                      </TableCell>
                    </TableRow>
                  ) : (
                    dataTruk.map((item, index) => (
                      <TableRow key={item.id} data-testid={`data-truk-row-${item.id}`}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>{item.tonase.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</TableCell>
                        <TableCell>{item.ekor.toLocaleString('id-ID')}</TableCell>
                        <TableCell className="font-semibold text-emerald-600">{item.average.toFixed(4)}</TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(item.id)}
                            className="hover:bg-red-50 hover:text-red-600"
                            data-testid={`delete-data-truk-${item.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {dataTruk.length > 0 && (
        <Card className="bg-emerald-50 border border-emerald-200 shadow-lg" data-testid="summary-card">
          <CardContent className="py-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold text-slate-700">Total Tonase:</span>
              <span className="text-2xl font-bold text-emerald-600">
                {dataTruk.reduce((sum, item) => sum + item.tonase, 0).toLocaleString('id-ID', { maximumFractionDigits: 2 })} Kg
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InputDataTruk;