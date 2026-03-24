'use client';

import { memo, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, Building2, User, UserPlus, Eye, Shield, Trash2, Briefcase, Banknote, Calculator, ClipboardCheck } from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/helpers';
import { toast } from '@/hooks/use-toast';
import type { UserItem, UserForm } from './types';

// Props interface
interface UsersSectionProps {
  users: UserItem[];
  companyUsers: UserItem[];
  agents: UserItem[];
  staff: UserItem[];
  cashiers: UserItem[];
  accountants: UserItem[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onViewUserDetails: (userId: string) => void;
  onUnlockUser: (userId: string) => void;
  onDeleteUser: (user: UserItem) => void;
  onCreateUser: (form: UserForm) => Promise<void>;
  savingUser: boolean;
}

// User role filter options
const ROLE_OPTIONS = [
  { value: 'all', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'COMPANY', label: 'Company' },
  { value: 'AGENT', label: 'Agent' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'CASHIER', label: 'Cashier' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
];

// Role badge color mapping
const getRoleBadgeClass = (role: string): string => {
  const colors: Record<string, string> = {
    'SUPER_ADMIN': 'bg-purple-100 text-purple-700',
    'COMPANY': 'bg-blue-100 text-blue-700',
    'AGENT': 'bg-cyan-100 text-cyan-700',
    'STAFF': 'bg-orange-100 text-orange-700',
    'CASHIER': 'bg-green-100 text-green-700',
    'ACCOUNTANT': 'bg-teal-100 text-teal-700',
  };
  return colors[role] || 'bg-gray-100 text-gray-700';
};

// Stats Card Component
const StatsCard = memo(({ label, value, icon: Icon, colorClass }: { 
  label: string; 
  value: number | string; 
  icon: React.ElementType;
  colorClass: string;
}) => (
  <Card className="border-0 shadow-sm">
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-2 rounded-lg ${colorClass.split(' ')[1]}`}>
          <Icon className={`h-5 w-5 ${colorClass.split(' ')[0]}`} />
        </div>
      </div>
    </CardContent>
  </Card>
));
StatsCard.displayName = 'StatsCard';

// User Row Component
const UserRow = memo(({ 
  user, 
  onViewDetails, 
  onUnlock, 
  onDelete 
}: { 
  user: UserItem;
  onViewDetails: () => void;
  onUnlock: () => void;
  onDelete: () => void;
}) => (
  <TableRow>
    <TableCell>
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          <AvatarFallback className="bg-emerald-100 text-emerald-700 font-semibold">
            {user.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">{user.name}</p>
          <div className="flex gap-2">
            {user.agentCode && <Badge variant="outline" className="text-xs">{user.agentCode}</Badge>}
            {user.staffCode && <Badge variant="outline" className="text-xs">{user.staffCode}</Badge>}
            {user.cashierCode && <Badge variant="outline" className="text-xs">{user.cashierCode}</Badge>}
            {user.accountantCode && <Badge variant="outline" className="text-xs">{user.accountantCode}</Badge>}
          </div>
        </div>
      </div>
    </TableCell>
    <TableCell>
      <div>
        <p className="text-sm">{user.email}</p>
        {user.phone && <p className="text-xs text-gray-500">{user.phone}</p>}
      </div>
    </TableCell>
    <TableCell>
      <Badge className={getRoleBadgeClass(user.role)}>{user.role}</Badge>
    </TableCell>
    <TableCell>
      {user.companyObj && <p className="text-sm">{user.companyObj.name}</p>}
      {user.company && typeof user.company === 'string' && !user.companyObj && <p className="text-sm">{user.company}</p>}
      {user.agent && <p className="text-sm text-gray-500">{user.agent.name}</p>}
      {!user.company && !user.agent && !user.companyObj && <span className="text-gray-400">-</span>}
    </TableCell>
    <TableCell>
      <div className="text-sm">
        <p className="text-emerald-600">Co: ₹{((user as any).companyCredit || 0).toLocaleString()}</p>
        <p className="text-amber-600">Pr: ₹{((user as any).personalCredit || 0).toLocaleString()}</p>
      </div>
    </TableCell>
    <TableCell>
      <div className="flex flex-col gap-1">
        <Badge className={user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
          {user.isActive ? 'Active' : 'Inactive'}
        </Badge>
        {user.isLocked && (
          <Badge className="bg-orange-100 text-orange-700 text-xs">Locked</Badge>
        )}
      </div>
    </TableCell>
    <TableCell>
      <div className="flex gap-1">
        <Button size="sm" variant="outline" onClick={onViewDetails} title="View Details">
          <Eye className="h-4 w-4" />
        </Button>
        {user.isLocked && (
          <Button size="sm" variant="outline" className="text-orange-600 hover:bg-orange-50" onClick={onUnlock} title="Unlock">
            <Shield className="h-4 w-4" />
          </Button>
        )}
        <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={onDelete} title="Delete">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </TableCell>
  </TableRow>
));
UserRow.displayName = 'UserRow';

// Main UsersSection Component
const UsersSection = memo(({
  users,
  companyUsers,
  agents,
  staff,
  cashiers,
  accountants,
  searchQuery,
  onSearchChange,
  onViewUserDetails,
  onUnlockUser,
  onDeleteUser,
  onCreateUser,
  savingUser,
}: UsersSectionProps) => {
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [showRoleSelectDialog, setShowRoleSelectDialog] = useState(false);
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [userForm, setUserForm] = useState<UserForm>({
    name: '', email: '', phone: '', password: '', role: 'COMPANY', companyId: '', agentId: '', commissionRate: 5
  });

  // Filter users
  const nonCustomerUsers = users.filter(u => u.role !== 'CUSTOMER');
  const filteredByRole = userRoleFilter === 'all' ? nonCustomerUsers : nonCustomerUsers.filter(u => u.role === userRoleFilter);
  const filteredBySearch = filteredByRole.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle create user
  const handleCreateUser = useCallback(async () => {
    if (!userForm.name || !userForm.email || !userForm.password || !userForm.role) {
      toast({ title: 'Validation Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    await onCreateUser(userForm);
    setShowUserDialog(false);
    setUserForm({ name: '', email: '', phone: '', password: '', role: 'COMPANY', companyId: '', agentId: '', commissionRate: 5 });
  }, [userForm, onCreateUser]);

  // Handle role selection
  const handleRoleSelect = useCallback((role: string) => {
    setUserForm(prev => ({ ...prev, role }));
    setShowRoleSelectDialog(false);
    setShowUserDialog(true);
  }, []);

  // Role selection options
  const roleOptions = [
    { role: 'COMPANY', icon: Building2, label: 'Company', desc: 'Create a lending company', color: 'blue' },
    { role: 'AGENT', icon: User, label: 'Agent', desc: 'Common for all companies', color: 'cyan' },
    { role: 'STAFF', icon: ClipboardCheck, label: 'Staff', desc: 'Works under an agent', color: 'orange' },
    { role: 'CASHIER', icon: Banknote, label: 'Cashier', desc: 'Common for all companies', color: 'green' },
    { role: 'ACCOUNTANT', icon: Calculator, label: 'Accountant', desc: 'Manages all accounting', color: 'teal' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard label="Total Users" value={users.length} icon={Users} colorClass="text-gray-600 bg-gray-100" />
        <StatsCard label="Companies" value={companyUsers.length} icon={Building2} colorClass="text-blue-600 bg-blue-50" />
        <StatsCard label="Agents" value={agents.length} icon={User} colorClass="text-cyan-600 bg-cyan-50" />
        <StatsCard label="Staff & Others" value={staff.length + cashiers.length + accountants.length} icon={ClipboardCheck} colorClass="text-violet-600 bg-violet-50" />
      </div>

      {/* Users Table */}
      <Card className="bg-white shadow-sm border-0">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              User Management
            </CardTitle>
            <div className="flex gap-2 flex-wrap">
              <Select value={userRoleFilter} onValueChange={setUserRoleFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input placeholder="Search users..." value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} className="w-48" />
              <Button className="bg-emerald-500 hover:bg-emerald-600" onClick={() => setShowRoleSelectDialog(true)}>
                <UserPlus className="h-4 w-4 mr-2" />Add User
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredBySearch.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500 mb-2">No users found</p>
              <p className="text-sm text-gray-400">Create a user to get started</p>
              <Button className="mt-4 bg-emerald-500 hover:bg-emerald-600" onClick={() => setShowRoleSelectDialog(true)}>
                <UserPlus className="h-4 w-4 mr-2" />Add First User
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Company/Agent</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBySearch.map((u) => (
                    <UserRow
                      key={u.id}
                      user={u}
                      onViewDetails={() => onViewUserDetails(u.id)}
                      onUnlock={() => onUnlockUser(u.id)}
                      onDelete={() => onDeleteUser(u)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role Selection Dialog */}
      <Dialog open={showRoleSelectDialog} onOpenChange={setShowRoleSelectDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Select User Role
            </DialogTitle>
            <DialogDescription>Choose the type of user you want to create</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-4">
            {roleOptions.map((item) => (
              <button
                key={item.role}
                onClick={() => handleRoleSelect(item.role)}
                className={`p-4 border rounded-lg hover:border-${item.color}-300 hover:bg-${item.color}-50 transition-all text-left group`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 bg-${item.color}-100 rounded-lg group-hover:bg-${item.color}-200 transition-colors`}>
                    <item.icon className={`h-5 w-5 text-${item.color}-600`} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{item.label}</p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRoleSelectDialog(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Create Dialogs - Based on Role */}
      {userForm.role === 'COMPANY' && (
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Building2 className="h-6 w-6 text-blue-600" />
                Create Company Account
              </DialogTitle>
              <DialogDescription>Create a new company. A company profile will be auto-generated.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Company Name *</Label>
                <Input placeholder="Enter company name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Email Address *</Label>
                <Input type="email" placeholder="company@example.com" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Phone Number</Label>
                <Input placeholder="+91 9876543210" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password *</Label>
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
              <Button className="bg-blue-500 hover:bg-blue-600" onClick={handleCreateUser} disabled={savingUser}>
                {savingUser ? 'Creating...' : 'Create Company'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {userForm.role === 'AGENT' && (
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <User className="h-6 w-6 text-cyan-600" />
                Create Agent Account
              </DialogTitle>
              <DialogDescription>Agents are common for all companies and can work with any company's loans.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input placeholder="Agent name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Email Address *</Label>
                <Input type="email" placeholder="agent@example.com" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Phone Number</Label>
                <Input placeholder="+91 9876543210" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              </div>
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg">
                <p className="text-sm text-cyan-700">
                  <strong>Note:</strong> Agents in this system are common for all companies.
                </p>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password *</Label>
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
              <Button className="bg-cyan-500 hover:bg-cyan-600" onClick={handleCreateUser} disabled={savingUser}>
                {savingUser ? 'Creating...' : 'Create Agent'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {userForm.role === 'STAFF' && (
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Briefcase className="h-6 w-6 text-purple-600" />
                Create Staff Account
              </DialogTitle>
              <DialogDescription>Create a staff member who will collect loan forms from customers.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input placeholder="Staff name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Email Address *</Label>
                <Input type="email" placeholder="staff@example.com" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Phone Number *</Label>
                <Input placeholder="+91 9876543210" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Assign to Agent *</Label>
                <Select value={userForm.agentId} onValueChange={(v) => setUserForm({ ...userForm, agentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select Agent" /></SelectTrigger>
                  <SelectContent>
                    {agents.map((a) => (<SelectItem key={a.id} value={a.id}>{a.name} ({a.agentCode})</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password *</Label>
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
              <Button className="bg-purple-500 hover:bg-purple-600" onClick={handleCreateUser} disabled={savingUser}>
                {savingUser ? 'Creating...' : 'Create Staff'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {userForm.role === 'CASHIER' && (
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Banknote className="h-6 w-6 text-orange-600" />
                Create Cashier Account
              </DialogTitle>
              <DialogDescription>Create an ecosystem-wide cashier who can handle payment collections across all companies.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-center gap-2 text-orange-700">
                  <Shield className="h-4 w-4" />
                  <span className="text-sm font-medium">Ecosystem-Wide Access</span>
                </div>
                <p className="text-xs text-orange-600 mt-1">This cashier will have access to handle payments from ALL companies.</p>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input placeholder="Cashier name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Email Address *</Label>
                <Input type="email" placeholder="cashier@example.com" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Phone Number *</Label>
                <Input placeholder="+91 9876543210" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password *</Label>
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
              <Button className="bg-orange-500 hover:bg-orange-600" onClick={handleCreateUser} disabled={savingUser}>
                {savingUser ? 'Creating...' : 'Create Cashier'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {userForm.role === 'ACCOUNTANT' && (
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Calculator className="h-6 w-6 text-teal-600" />
                Create Accountant Account
              </DialogTitle>
              <DialogDescription>Create an ecosystem-wide accountant who can manage financial records across all companies.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg">
                <div className="flex items-center gap-2 text-teal-700">
                  <Shield className="h-4 w-4" />
                  <span className="text-sm font-medium">Ecosystem-Wide Access</span>
                </div>
                <p className="text-xs text-teal-600 mt-1">This accountant will have access to financial data from ALL companies.</p>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input placeholder="Accountant name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Email Address *</Label>
                <Input type="email" placeholder="accountant@example.com" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Phone Number *</Label>
                <Input placeholder="+91 9876543210" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password *</Label>
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
              <Button className="bg-teal-500 hover:bg-teal-600" onClick={handleCreateUser} disabled={savingUser}>
                {savingUser ? 'Creating...' : 'Create Accountant'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
});

UsersSection.displayName = 'UsersSection';

export default UsersSection;
