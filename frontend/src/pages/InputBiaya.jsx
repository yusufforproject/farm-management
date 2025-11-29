import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Trash2, DollarSign, Gift, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const InputBiaya = () => {
  const [activePeriode, setActivePeriode] = useState(null);
  const [biayaKontrak, setBiayaKontrak] = useState([]);
  const [biayaList, setBiayaList] = useState([]);
  const [bonusList, setBonusList] = useState([]);
  const [biayaForm, setBiayaForm] = useState({
    kontrak_item_id: '',
    jumlah: ''
  });
  const [bonusForm, setBonusForm] = useState({
    item_name: '',
    nilai: ''
  });

  const fetchActivePeriode = async () => {
    try {
      const response = await axios.get(`${API}/periode/aktif`);
      setActivePeriode(response.data);
      fetchBiayaData(response.data.id);
      fetchBonusData(response.data.id);
    } catch (error) {
      if (error.response?.status === 404) {
        setActivePeriode(null);
      }
    }
  };

  const fetchBiayaKontrak = async () => {
    try {
      const response = await axios.get(`${API}/kontrak/biaya`);
      setBiayaKontrak(response.data);
    } catch (error) {
      console.error('Error fetching biaya kontrak:', error);
    }
  };

  const fetchBiayaData = async (periodeId) => {
    try {
      const response = await axios.get(`${API}/biaya/${periodeId}`);
      setBiayaList(response.data);
    } catch (error) {
      console.error('Error fetching biaya:', error);
    }
  };

  const fetchBonusData = async (periodeId) => {
    try {
      const response = await axios.get(`${API}/bonus/${periodeId}`);
      setBonusList(response.data);
    } catch (error) {
      console.error('Error fetching bonus:', error);
    }
  };

  useEffect(() => {
    fetchActivePeriode();
    fetchBiayaKontrak();
  }, []);

  const handleBiayaSubmit = async (e) => {
    e.preventDefault();
    if (!activePeriode) {
      toast.error('Tidak ada periode aktif!');
      return;
    }

    try {
      const data = {
        periode_id: activePeriode.id,
        kontrak_item_id: biayaForm.kontrak_item_id,
        jumlah: parseFloat(biayaForm.jumlah)
      };

      await axios.post(`${API}/biaya`, data);
      toast.success('Biaya berhasil ditambahkan!');
      setBiayaForm({ kontrak_item_id: '', jumlah: '' });
      fetchBiayaData(activePeriode.id);
    } catch (error) {
      toast.error('Gagal menambahkan biaya');
    }
  };

  const handleBonusSubmit = async (e) => {
    e.preventDefault();
    if (!activePeriode) {
      toast.error('Tidak ada periode aktif!');
      return;
    }

    try {
      const data = {
        periode_id: activePeriode.id,
        item_name: bonusForm.item_name,
        nilai: parseFloat(bonusForm.nilai)
      };

      await axios.post(`${API}/bonus`, data);
      toast.success('Bonus berhasil ditambahkan!');
      setBonusForm({ item_name: '', nilai: '' });
      fetchBonusData(activePeriode.id);
    } catch (error) {
      toast.error('Gagal menambahkan bonus');
    }
  };

  const handleDeleteBiaya = async (id) => {
    if (window.confirm('Yakin ingin menghapus data ini?')) {
      try {
        await axios.delete(`${API}/biaya/${id}`);
        toast.success('Biaya berhasil dihapus!');
        fetchBiayaData(activePeriode.id);
      } catch (error) {
        toast.error('Gagal menghapus biaya');
      }
    }
  };

  const handleDeleteBonus = async (id) => {
    if (window.confirm('Yakin ingin menghapus data ini?')) {
      try {
        await axios.delete(`${API}/bonus/${id}`);
        toast.success('Bonus berhasil dihapus!');
        fetchBonusData(activePeriode.id);
      } catch (error) {
        toast.error('Gagal menghapus bonus');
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
    <div className="space-y-8" data-testid="input-biaya-page">
      <div>
        <h1 className="text-4xl font-bold text-slate-800">Input Biaya & Bonus</h1>
        <p className="text-slate-600 mt-2">Periode: <span className="font-semibold text-emerald-600">{activePeriode.nama_periode}</span></p>
      </div>

      <Tabs defaultValue="biaya" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="biaya" data-testid="biaya-tab">Biaya</TabsTrigger>
          <TabsTrigger value="bonus" data-testid="bonus-tab">Bonus</TabsTrigger>
        </TabsList>

        <TabsContent value="biaya" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="bg-white shadow-lg lg:col-span-1" data-testid="biaya-form-card">
              <CardHeader className="border-b border-slate-200 bg-red-50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-600 rounded-lg">
                    <DollarSign className="h-5 w-5 text-white" />
                  </div>
                  <CardTitle className="text-xl text-slate-800">Input Biaya</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleBiayaSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="kontrak_item">Item Biaya</Label>
                    <Select value={biayaForm.kontrak_item_id} onValueChange={(value) => setBiayaForm({ ...biayaForm, kontrak_item_id: value })}>
                      <SelectTrigger data-testid="kontrak-item-select">
                        <SelectValue placeholder="Pilih item biaya" />
                      </SelectTrigger>
                      <SelectContent>
                        {biayaKontrak.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.item_name} - Rp {item.harga_kontrak.toLocaleString('id-ID')}/{item.unit}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="jumlah">Jumlah</Label>
                    <Input
                      id="jumlah"
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={biayaForm.jumlah}
                      onChange={(e) => setBiayaForm({ ...biayaForm, jumlah: e.target.value })}
                      required
                      data-testid="jumlah-biaya-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" data-testid="submit-biaya-btn">
                    Tambah Biaya
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-lg lg:col-span-2" data-testid="biaya-list-card">
              <CardHeader className="border-b border-slate-200 bg-slate-50">
                <CardTitle className="text-xl text-slate-800">Daftar Biaya</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead>Item</TableHead>
                        <TableHead>Jumlah</TableHead>
                        <TableHead>Harga Kontrak</TableHead>
                        <TableHead>Sub Total</TableHead>
                        <TableHead className="text-center">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {biayaList.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-slate-500 py-8">
                            Belum ada data biaya
                          </TableCell>
                        </TableRow>
                      ) : (
                        biayaList.map((item) => (
                          <TableRow key={item.id} data-testid={`biaya-row-${item.id}`}>
                            <TableCell className="font-medium">{item.item_name}</TableCell>
                            <TableCell>{item.jumlah.toLocaleString('id-ID')} {item.unit}</TableCell>
                            <TableCell>Rp {item.harga_kontrak.toLocaleString('id-ID')}</TableCell>
                            <TableCell className="font-semibold text-red-600">Rp {item.sub_total.toLocaleString('id-ID')}</TableCell>
                            <TableCell className="text-center">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteBiaya(item.id)}
                                className="hover:bg-red-50 hover:text-red-600"
                                data-testid={`delete-biaya-${item.id}`}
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

          {biayaList.length > 0 && (
            <Card className="bg-red-50 border border-red-200 shadow-lg" data-testid="biaya-total-card">
              <CardContent className="py-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-slate-700">Total Biaya:</span>
                  <span className="text-2xl font-bold text-red-600">
                    Rp {biayaList.reduce((sum, item) => sum + item.sub_total, 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="bonus" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="bg-white shadow-lg lg:col-span-1" data-testid="bonus-form-card">
              <CardHeader className="border-b border-slate-200 bg-blue-50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-600 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <CardTitle className="text-xl text-slate-800">Input Bonus</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleBonusSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="item_name">Nama Bonus</Label>
                    <Input
                      id="item_name"
                      placeholder="Contoh: Bonus FCR, Bonus IP"
                      value={bonusForm.item_name}
                      onChange={(e) => setBonusForm({ ...bonusForm, item_name: e.target.value })}
                      required
                      data-testid="bonus-name-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nilai">Nilai (Rp)</Label>
                    <Input
                      id="nilai"
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={bonusForm.nilai}
                      onChange={(e) => setBonusForm({ ...bonusForm, nilai: e.target.value })}
                      required
                      data-testid="bonus-nilai-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="submit-bonus-btn">
                    Tambah Bonus
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-lg lg:col-span-2" data-testid="bonus-list-card">
              <CardHeader className="border-b border-slate-200 bg-slate-50">
                <CardTitle className="text-xl text-slate-800">Daftar Bonus</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead>Item Bonus</TableHead>
                        <TableHead>Nilai</TableHead>
                        <TableHead className="text-center">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bonusList.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center text-slate-500 py-8">
                            Belum ada data bonus
                          </TableCell>
                        </TableRow>
                      ) : (
                        bonusList.map((item) => (
                          <TableRow key={item.id} data-testid={`bonus-row-${item.id}`}>
                            <TableCell className="font-medium">{item.item_name}</TableCell>
                            <TableCell className="font-semibold text-blue-600">Rp {item.nilai.toLocaleString('id-ID')}</TableCell>
                            <TableCell className="text-center">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteBonus(item.id)}
                                className="hover:bg-red-50 hover:text-red-600"
                                data-testid={`delete-bonus-${item.id}`}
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

          {bonusList.length > 0 && (
            <Card className="bg-blue-50 border border-blue-200 shadow-lg" data-testid="bonus-total-card">
              <CardContent className="py-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-slate-700">Total Bonus:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    Rp {bonusList.reduce((sum, item) => sum + item.nilai, 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default InputBiaya;