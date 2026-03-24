'use client';

import { useState, useEffect, useCallback, memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Trash2, CreditCard, User, QrCode, Banknote } from 'lucide-react';
import { toast } from 'sonner';

interface SecondaryPaymentPage {
  id: string;
  name: string;
  description?: string;
  upiId?: string;
  qrCodeUrl?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  ifscCode?: string;
  roleId?: string;
  roleType?: string;
  isActive: boolean;
  createdAt: string;
  role?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive?: boolean;
}

interface SecondaryPaymentPageSectionProps {
  userId: string;
  companyId?: string;
  companies?: { id: string; name: string }[];
  isSuperAdmin?: boolean;
}

const SecondaryPaymentPageSection = memo(function SecondaryPaymentPageSection({
  userId,
  companyId,
  companies = [],
  isSuperAdmin = false
}: SecondaryPaymentPageSectionProps) {
  const [pages, setPages] = useState<SecondaryPaymentPage[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingPage, setEditingPage] = useState<SecondaryPaymentPage | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    upiId: '',
    qrCodeUrl: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    ifscCode: '',
    roleId: '',
    roleType: '',
    companyId: companyId || ''
  });

  const fetchPages = useCallback(async () => {
    setLoading(true);
    try {
      const selectedCompanyId = isSuperAdmin ? formData.companyId : companyId;
      if (!selectedCompanyId) {
        setPages([]);
        setLoading(false);
        return;
      }

      const response = await fetch(`/api/emi-payment-settings?action=secondary-pages&companyId=${selectedCompanyId}`);
      const data = await response.json();
      if (data.success) {
        setPages(data.pages);
      }
    } catch (error) {
      console.error('Error fetching pages:', error);
      toast.error('Failed to fetch payment pages');
    } finally {
      setLoading(false);
    }
  }, [companyId, formData.companyId, isSuperAdmin]);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch('/api/user');
      const data = await response.json();
      if (data.users) {
        const collectableRoles = ['CASHIER', 'STAFF', 'AGENT', 'ACCOUNTANT'];
        setUsers(data.users.filter((u: UserItem) => collectableRoles.includes(u.role) && u.isActive));
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (companyId || (isSuperAdmin && formData.companyId)) {
      fetchPages();
    }
  }, [companyId, formData.companyId, isSuperAdmin, fetchPages]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      upiId: '',
      qrCodeUrl: '',
      bankName: '',
      accountNumber: '',
      accountName: '',
      ifscCode: '',
      roleId: '',
      roleType: '',
      companyId: companyId || ''
    });
    setEditingPage(null);
  };

  const handleOpenDialog = (page?: SecondaryPaymentPage) => {
    if (page) {
      setEditingPage(page);
      setFormData({
        name: page.name,
        description: page.description || '',
        upiId: page.upiId || '',
        qrCodeUrl: page.qrCodeUrl || '',
        bankName: page.bankName || '',
        accountNumber: page.accountNumber || '',
        accountName: page.accountName || '',
        ifscCode: page.ifscCode || '',
        roleId: page.roleId || '',
        roleType: page.roleType || '',
        companyId: companyId || ''
      });
    } else {
      resetForm();
    }
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    resetForm();
  };

  const handleRoleChange = (roleId: string) => {
    const selectedUser = users.find(u => u.id === roleId);
    setFormData(prev => ({
      ...prev,
      roleId,
      roleType: selectedUser?.role || ''
    }));
  };

  const handleSave = async () => {
    if (!formData.name || !formData.companyId) {
      toast.error('Please fill in required fields');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/emi-payment-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          createdById: userId
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(editingPage ? 'Payment page updated' : 'Payment page created');
        handleCloseDialog();
        fetchPages();
      } else {
        toast.error(data.error || 'Failed to save');
      }
    } catch (error) {
      console.error('Error saving page:', error);
      toast.error('Failed to save payment page');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pageId: string) => {
    if (!confirm('Are you sure you want to delete this payment page?')) return;

    try {
      const response = await fetch(`/api/emi-payment-settings?pageId=${pageId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Payment page deleted');
        fetchPages();
      } else {
        toast.error(data.error || 'Failed to delete');
      }
    } catch (error) {
      console.error('Error deleting page:', error);
      toast.error('Failed to delete payment page');
    }
  };

  const getRoleBadgeColor = (roleType: string) => {
    switch (roleType) {
      case 'CASHIER': return 'bg-emerald-100 text-emerald-700';
      case 'STAFF': return 'bg-blue-100 text-blue-700';
      case 'AGENT': return 'bg-purple-100 text-purple-700';
      case 'ACCOUNTANT': return 'bg-teal-100 text-teal-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Card className="bg-white shadow-sm border-0">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              Secondary Payment Pages
            </CardTitle>
            <CardDescription>
              Create payment pages for collection points. EMI payments via these pages will credit the selected role&apos;s personal credit.
            </CardDescription>
          </div>
          <Button onClick={() => handleOpenDialog()} className="bg-emerald-500 hover:bg-emerald-600">
            <Plus className="h-4 w-4 mr-2" /> Add Page
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isSuperAdmin && (
          <div className="mb-4">
            <Label>Select Company</Label>
            <Select
              value={formData.companyId}
              onValueChange={(value) => setFormData(prev => ({ ...prev, companyId: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a company" />
              </SelectTrigger>
              <SelectContent>
                {companies.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : pages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CreditCard className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p>No payment pages created yet</p>
            <p className="text-sm">Create a payment page to enable collection points</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Bank Details</TableHead>
                  <TableHead>UPI ID</TableHead>
                  <TableHead>Role (Personal Credit)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((page) => (
                  <TableRow key={page.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{page.name}</p>
                        {page.description && (
                          <p className="text-xs text-gray-500">{page.description}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {page.bankName ? (
                        <div className="text-sm">
                          <p className="font-medium">{page.bankName}</p>
                          <p className="text-gray-500">{page.accountNumber}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {page.upiId ? (
                        <span className="text-sm">{page.upiId}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {page.role ? (
                        <div className="flex items-center gap-2">
                          <Badge className={getRoleBadgeColor(page.roleType || '')}>
                            {page.role.name}
                          </Badge>
                          <span className="text-xs text-gray-500">({page.role.role})</span>
                        </div>
                      ) : (
                        <span className="text-gray-400">No role assigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={page.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                        {page.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleOpenDialog(page)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(page.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPage ? 'Edit Payment Page' : 'Create Payment Page'}</DialogTitle>
              <DialogDescription>
                Payment details shown to customers. Select a role to credit their personal credit when payments are made.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              {isSuperAdmin && (
                <div className="grid gap-2">
                  <Label>Company *</Label>
                  <Select
                    value={formData.companyId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, companyId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a company" />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Page Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Collection Point A"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Description</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium flex items-center gap-2 mb-3">
                  <User className="h-4 w-4" /> Role Assignment (Personal Credit)
                </h4>
                <div className="grid gap-2">
                  <Label>Select Role/User</Label>
                  <Select value={formData.roleId} onValueChange={handleRoleChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select user for personal credit" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map(u => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    When EMI payment is made via this page, the selected user&apos;s personal credit will increase.
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium flex items-center gap-2 mb-3">
                  <QrCode className="h-4 w-4" /> UPI Payment Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>UPI ID</Label>
                    <Input
                      value={formData.upiId}
                      onChange={(e) => setFormData(prev => ({ ...prev, upiId: e.target.value }))}
                      placeholder="name@upi"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>QR Code URL</Label>
                    <Input
                      value={formData.qrCodeUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, qrCodeUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium flex items-center gap-2 mb-3">
                  <Banknote className="h-4 w-4" /> Bank Account Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Bank Name</Label>
                    <Input
                      value={formData.bankName}
                      onChange={(e) => setFormData(prev => ({ ...prev, bankName: e.target.value }))}
                      placeholder="State Bank of India"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Account Number</Label>
                    <Input
                      value={formData.accountNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                      placeholder="1234567890"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Account Holder Name</Label>
                    <Input
                      value={formData.accountName}
                      onChange={(e) => setFormData(prev => ({ ...prev, accountName: e.target.value }))}
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>IFSC Code</Label>
                    <Input
                      value={formData.ifscCode}
                      onChange={(e) => setFormData(prev => ({ ...prev, ifscCode: e.target.value }))}
                      placeholder="SBIN0001234"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleCloseDialog}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving} className="bg-emerald-500 hover:bg-emerald-600">
                {saving ? 'Saving...' : (editingPage ? 'Update' : 'Create')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
});

export default SecondaryPaymentPageSection;
