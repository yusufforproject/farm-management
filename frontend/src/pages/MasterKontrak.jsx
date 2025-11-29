import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Package } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const MasterKontrak = () => {
  const [kontrakItems, setKontrakItems] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    category: 'biaya',
    item_name: '',
    harga_kontrak: '',
    unit: ''
  });

  const fetchKontrakItems = async () => {
    try {
      const response = await axios.get(`${API}/kontrak`);
      setKontrakItems(response.data);
    } catch (error) {
      toast.error('Gagal memuat data kontrak');
    }
  };

  useEffect(() => {
    fetchKontrakItems();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        harga_kontrak: parseFloat(formData.harga_kontrak)
      };

      if (editingItem) {
        await axios.put(`${API}/kontrak/${editingItem.id}`, data);
        toast.success('Item kontrak berhasil diupdate!');
      } else {
        await axios.post(`${API}/kontrak`, data);
        toast.success('Item kontrak berhasil ditambahkan!');
      }

      setShowDialog(false);
      setEditingItem(null);
      setFormData({ category: 'biaya', item_name: '', harga_kontrak: '', unit: '' });
      fetchKontrakItems();
    } catch (error) {
      toast.error('Gagal menyimpan item kontrak');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      category: item.category,
      item_name: item.item_name,
      harga_kontrak: item.harga_kontrak.toString(),
      unit: item.unit
    });
    setShowDialog(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus item ini?')) {
      try {
        await axios.delete(`${API}/kontrak/${id}`);
        toast.success('Item kontrak berhasil dihapus!');
        fetchKontrakItems();
      } catch (error) {
        toast.error('Gagal menghapus item kontrak');
      }
    }
  };

  const biayaItems = kontrakItems.filter(item => item.category === 'biaya');
  const pendapatanItems = kontrakItems.filter(item => item.category === 'pendapatan');

  return (
    <div className="space-y-8" data-testid="master-kontrak-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-slate-800">Master Kontrak</h1>
          <p className="text-slate-600 mt-2">Kelola harga kontrak untuk item biaya dan pendapatan</p>
        </div>
        <Dialog open={showDialog} onOpenChange={(open) => {
          setShowDialog(open);
          if (!open) {
            setEditingItem(null);
            setFormData({ category: 'biaya', item_name: '', harga_kontrak: '', unit: '' });
          }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-kontrak-btn">
              <Plus className="mr-2 h-5 w-5" />
              Tambah Item
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="kontrak-dialog">
            <DialogHeader>
              <DialogTitle>{editingItem ? 'Edit' : 'Tambah'} Item Kontrak</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="category">Kategori</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger data-testid="category-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="biaya">Biaya</SelectItem>
                    <SelectItem value="pendapatan">Pendapatan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="item_name">Nama Item</Label>
                <Input
                  id="item_name"
                  placeholder="Contoh: DOC, Pakan S00, 1.1 - 1.19"
                  value={formData.item_name}
                  onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                  required
                  data-testid="item-name-input"
                />
              </div>
              <div>
                <Label htmlFor="harga_kontrak">Harga Kontrak (Rp)</Label>
                <Input
                  id="harga_kontrak"
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={formData.harga_kontrak}
                  onChange={(e) => setFormData({ ...formData, harga_kontrak: e.target.value })}
                  required
                  data-testid="harga-kontrak-input"
                />
              </div>
              <div>
                <Label htmlFor="unit">Satuan</Label>
                <Input
                  id="unit"
                  placeholder="Contoh: Ekor, Kg, Liter"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  required
                  data-testid="unit-input"
                />
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="submit-kontrak-btn">
                {editingItem ? 'Update' : 'Simpan'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="bg-white shadow-lg" data-testid="biaya-section">
          <CardHeader className="border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Package className="h-5 w-5 text-red-600" />
              </div>
              <CardTitle className="text-xl text-slate-800">Item Biaya</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Nama Item</TableHead>
                    <TableHead>Harga Kontrak</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {biayaItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                        Belum ada item biaya
                      </TableCell>
                    </TableRow>
                  ) : (
                    biayaItems.map((item) => (
                      <TableRow key={item.id} data-testid={`biaya-item-${item.id}`}>
                        <TableCell className="font-medium">{item.item_name}</TableCell>
                        <TableCell>Rp {item.harga_kontrak.toLocaleString('id-ID')}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(item)}
                              className="hover:bg-blue-50 hover:text-blue-600"
                              data-testid={`edit-biaya-${item.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(item.id)}
                              className="hover:bg-red-50 hover:text-red-600"
                              data-testid={`delete-biaya-${item.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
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

        <Card className="bg-white shadow-lg" data-testid="pendapatan-section">
          <CardHeader className="border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <Package className="h-5 w-5 text-emerald-600" />
              </div>
              <CardTitle className="text-xl text-slate-800">Item Pendapatan (Range Average)</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Range</TableHead>
                    <TableHead>Harga Kontrak</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendapatanItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                        Belum ada item pendapatan
                      </TableCell>
                    </TableRow>
                  ) : (
                    pendapatanItems.map((item) => (
                      <TableRow key={item.id} data-testid={`pendapatan-item-${item.id}`}>
                        <TableCell className="font-medium">{item.item_name}</TableCell>
                        <TableCell>Rp {item.harga_kontrak.toLocaleString('id-ID')}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(item)}
                              className="hover:bg-blue-50 hover:text-blue-600"
                              data-testid={`edit-pendapatan-${item.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(item.id)}
                              className="hover:bg-red-50 hover:text-red-600"
                              data-testid={`delete-pendapatan-${item.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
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
      </div>
    </div>
  );
};

export default MasterKontrak;