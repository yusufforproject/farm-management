import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { TrendingUp, TrendingDown, Activity, Calendar, Plus } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const Dashboard = () => {
  const [activePeriode, setActivePeriode] = useState(null);
  const [rhupData, setRhupData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreatePeriode, setShowCreatePeriode] = useState(false);
  const [newPeriode, setNewPeriode] = useState({
    nama_periode: '',
    tanggal_mulai: '',
    tanggal_selesai: ''
  });

  const fetchActivePeriode = async () => {
    try {
      const response = await axios.get(`${API}/periode/aktif`);
      setActivePeriode(response.data);
      fetchRHUPData(response.data.id);
    } catch (error) {
      if (error.response?.status === 404) {
        setActivePeriode(null);
        setRhupData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchRHUPData = async (periodeId) => {
    try {
      const response = await axios.get(`${API}/rhup/${periodeId}`);
      setRhupData(response.data);
    } catch (error) {
      console.error('Error fetching RHUP data:', error);
    }
  };

  useEffect(() => {
    fetchActivePeriode();
  }, []);

  const handleCreatePeriode = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/periode`, newPeriode);
      toast.success('Periode baru berhasil dibuat!');
      setShowCreatePeriode(false);
      setNewPeriode({ nama_periode: '', tanggal_mulai: '', tanggal_selesai: '' });
      fetchActivePeriode();
    } catch (error) {
      toast.error('Gagal membuat periode');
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
            <Calendar className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-2xl font-semibold text-slate-700 mb-2">Belum Ada Periode Aktif</h3>
            <p className="text-slate-500 mb-6 text-center">Buat periode baru untuk mulai mengelola data peternakan Anda</p>
            <Dialog open={showCreatePeriode} onOpenChange={setShowCreatePeriode}>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="create-periode-btn">
                  <Plus className="mr-2 h-5 w-5" />
                  Buat Periode Baru
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="create-periode-dialog">
                <DialogHeader>
                  <DialogTitle>Buat Periode Baru</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreatePeriode} className="space-y-4">
                  <div>
                    <Label htmlFor="nama_periode">Nama Periode</Label>
                    <Input
                      id="nama_periode"
                      placeholder="Contoh: Periode Jan-Mar 2025"
                      value={newPeriode.nama_periode}
                      onChange={(e) => setNewPeriode({ ...newPeriode, nama_periode: e.target.value })}
                      required
                      data-testid="nama-periode-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tanggal_mulai">Tanggal Mulai</Label>
                    <Input
                      id="tanggal_mulai"
                      type="date"
                      value={newPeriode.tanggal_mulai}
                      onChange={(e) => setNewPeriode({ ...newPeriode, tanggal_mulai: e.target.value })}
                      required
                      data-testid="tanggal-mulai-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tanggal_selesai">Tanggal Selesai</Label>
                    <Input
                      id="tanggal_selesai"
                      type="date"
                      value={newPeriode.tanggal_selesai}
                      onChange={(e) => setNewPeriode({ ...newPeriode, tanggal_selesai: e.target.value })}
                      required
                      data-testid="tanggal-selesai-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="submit-periode-btn">
                    Buat Periode
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPendapatan = rhupData?.pendapatan?.total || 0;
  const totalBiaya = rhupData?.biaya?.total || 0;
  const totalBonus = rhupData?.bonus?.total || 0;
  const netProfit = totalPendapatan - totalBiaya + totalBonus;

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-600 mt-2">Ringkasan periode aktif: <span className="font-semibold text-emerald-600">{activePeriode.nama_periode}</span></p>
        </div>
        <Dialog open={showCreatePeriode} onOpenChange={setShowCreatePeriode}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="create-new-periode-btn">
              <Plus className="mr-2 h-5 w-5" />
              Periode Baru
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="new-periode-dialog">
            <DialogHeader>
              <DialogTitle>Buat Periode Baru</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreatePeriode} className="space-y-4">
              <div>
                <Label htmlFor="nama_periode2">Nama Periode</Label>
                <Input
                  id="nama_periode2"
                  placeholder="Contoh: Periode Jan-Mar 2025"
                  value={newPeriode.nama_periode}
                  onChange={(e) => setNewPeriode({ ...newPeriode, nama_periode: e.target.value })}
                  required
                  data-testid="nama-periode-input-2"
                />
              </div>
              <div>
                <Label htmlFor="tanggal_mulai2">Tanggal Mulai</Label>
                <Input
                  id="tanggal_mulai2"
                  type="date"
                  value={newPeriode.tanggal_mulai}
                  onChange={(e) => setNewPeriode({ ...newPeriode, tanggal_mulai: e.target.value })}
                  required
                  data-testid="tanggal-mulai-input-2"
                />
              </div>
              <div>
                <Label htmlFor="tanggal_selesai2">Tanggal Selesai</Label>
                <Input
                  id="tanggal_selesai2"
                  type="date"
                  value={newPeriode.tanggal_selesai}
                  onChange={(e) => setNewPeriode({ ...newPeriode, tanggal_selesai: e.target.value })}
                  required
                  data-testid="tanggal-selesai-input-2"
                />
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="submit-new-periode-btn">
                Buat Periode
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white shadow-lg border-l-4 border-emerald-600 hover:shadow-xl transition-shadow" data-testid="pendapatan-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Pendapatan</CardTitle>
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">Rp {totalPendapatan.toLocaleString('id-ID')}</div>
            <p className="text-xs text-slate-500 mt-1">{rhupData?.pendapatan?.total_tonase.toFixed(2)} Kg</p>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-lg border-l-4 border-red-500 hover:shadow-xl transition-shadow" data-testid="biaya-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Biaya</CardTitle>
            <TrendingDown className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">Rp {totalBiaya.toLocaleString('id-ID')}</div>
            <p className="text-xs text-slate-500 mt-1">{rhupData?.biaya?.total_tonase.toFixed(2)} Kg</p>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-lg border-l-4 border-blue-500 hover:shadow-xl transition-shadow" data-testid="bonus-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Bonus</CardTitle>
            <Activity className="h-5 w-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">Rp {totalBonus.toLocaleString('id-ID')}</div>
            <p className="text-xs text-slate-500 mt-1">{rhupData?.bonus?.items?.length || 0} item</p>
          </CardContent>
        </Card>

        <Card className={`bg-white shadow-lg border-l-4 ${netProfit >= 0 ? 'border-green-600' : 'border-orange-500'} hover:shadow-xl transition-shadow`} data-testid="net-profit-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Net Profit</CardTitle>
            <Activity className={`h-5 w-5 ${netProfit >= 0 ? 'text-green-600' : 'text-orange-500'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
              Rp {netProfit.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-slate-500 mt-1">Pendapatan - Biaya + Bonus</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white shadow-lg" data-testid="periode-info-card">
        <CardHeader>
          <CardTitle className="text-xl text-slate-800">Informasi Periode</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-slate-600">Nama Periode</p>
            <p className="text-lg font-semibold text-slate-800">{activePeriode.nama_periode}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Tanggal Mulai</p>
            <p className="text-lg font-semibold text-slate-800">{new Date(activePeriode.tanggal_mulai).toLocaleDateString('id-ID')}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Tanggal Selesai</p>
            <p className="text-lg font-semibold text-slate-800">{new Date(activePeriode.tanggal_selesai).toLocaleDateString('id-ID')}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;