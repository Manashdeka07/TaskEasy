import React, { useState } from 'react';
import SearchableSelect from './SearchableSelect';
import { User, Category, Designation, Role, OrgSettingRecord } from '../types';
import { exportToCSV, exportToPDF } from '../exportUtils';
import { 
  Users, 
  Tag, 
  Check, 
  X, 
  ShieldAlert, 
  Plus, 
  ToggleLeft, 
  ToggleRight, 
  Edit2,
  Building,
  Briefcase,
  Settings,
  Send,
  Globe,
  CheckCircle2,
  BellRing,
  ArrowUpDown,
  Upload,
  Trash2,
  Lock,
  Search,
  Sun,
  Moon,
  AlertCircle,
  FileDown,
  FileText
} from 'lucide-react';

interface MasterTabProps {
  key?: string;
  currentRole: Role;
  currentUser: User;
  users: User[];
  categories: Category[];
  onAddUser: (u: User) => void;
  onUpdateUser: (u: User) => void;
  onDeleteUser?: (id: string) => void;
  onAddCategory: (c: Category) => void;
  onToggleCategory: (id: string) => void;
  onDeleteCategory?: (id: string) => void;
  activeSubTab?: 'users' | 'customers' | 'categories' | 'designations' | 'settings';
  onActiveSubTabChange?: (tab: 'users' | 'customers' | 'categories' | 'designations' | 'settings') => void;
  designations?: Designation[];
  setDesignations?: React.Dispatch<React.SetStateAction<Designation[]>>;
  clients?: any[];
  setClients?: React.Dispatch<React.SetStateAction<any[]>>;
  orgSettings?: OrgSettingRecord[];
  setOrgSettings?: React.Dispatch<React.SetStateAction<OrgSettingRecord[]>>;
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  telegramTokenId?: string;
  setTelegramTokenId?: (val: string) => void;
  activeTelegramMessage?: boolean;
  setActiveTelegramMessage?: (val: boolean) => void;
  activeRecurringTask?: boolean;
  setActiveRecurringTask?: (val: boolean) => void;
  autoOpenModalKey?: string | null;
  onResetAutoOpenModalKey?: () => void;
}

export default function MasterTab({
  currentRole,
  currentUser,
  users,
  categories,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onAddCategory,
  onToggleCategory,
  onDeleteCategory,
  activeSubTab: parentActiveSubTab,
  onActiveSubTabChange,
  designations,
  setDesignations,
  clients: propClients,
  setClients: propSetClients,
  orgSettings,
  setOrgSettings,
  theme,
  setTheme,
  telegramTokenId,
  setTelegramTokenId,
  activeTelegramMessage,
  setActiveTelegramMessage,
  activeRecurringTask,
  setActiveRecurringTask,
  autoOpenModalKey,
  onResetAutoOpenModalKey,
}: MasterTabProps) {
  const [localActiveSubTab, setLocalActiveSubTab] = useState<'users' | 'customers' | 'categories' | 'designations' | 'settings'>('users');
  const [masterSearchTerm, setMasterSearchTerm] = useState('');

  const activeSubTab = parentActiveSubTab || localActiveSubTab;
  const setActiveSubTab = (tab: 'users' | 'customers' | 'categories' | 'designations' | 'settings') => {
    if (onActiveSubTabChange) {
      onActiveSubTabChange(tab);
    } else {
      setLocalActiveSubTab(tab);
    }
  };

  // New User Form State
  const [showUserModal, setShowUserModal] = useState(false);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userMobile, setUserMobile] = useState('');
  const [userDesignation, setUserDesignation] = useState('');
  const [userRole, setUserRole] = useState<Role>('Employee');
  const [userActive, setUserActive] = useState(true);
  const [userEmpId, setUserEmpId] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userError, setUserError] = useState('');

  // Department Form State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatTelegramChatId, setNewCatTelegramChatId] = useState('');
  const [categoryError, setCategoryError] = useState('');

  // Telegram Bot Test State
  const [testBotLoading, setTestBotLoading] = useState(false);
  const [testBotStatus, setTestBotStatus] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });

  const handleTestTelegramToken = async () => {
    if (!telegramTokenId || !telegramTokenId.trim()) {
      setTestBotStatus({ type: 'error', message: 'Please enter a Telegram Bot Token.' });
      return;
    }
    const clean = telegramTokenId.trim();
    if (clean.includes('demo_bot_token') || clean.includes('example_bot_token') || clean === '7891234567:AAFx_demo_bot_token_key') {
      setTestBotStatus({ type: 'error', message: 'This is a demo placeholder token. Please replace it with your real Telegram Bot Token from @BotFather.' });
      return;
    }
    setTestBotLoading(true);
    setTestBotStatus({ type: 'idle', message: '' });
    try {
      const res = await fetch(`https://api.telegram.org/bot${clean}/getMe`);
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestBotStatus({
          type: 'success',
          message: `Connected! Bot Name: "${data.result.first_name}" (@${data.result.username})`
        });
      } else {
        setTestBotStatus({
          type: 'error',
          message: `Telegram Error: ${data.description || 'Unauthorized (401). Invalid Bot Token.'}`
        });
      }
    } catch (err) {
      setTestBotStatus({
        type: 'error',
        message: 'Network error connecting to Telegram API. Check token format and connectivity.'
      });
    } finally {
      setTestBotLoading(false);
    }
  };

  React.useEffect(() => {
    if (autoOpenModalKey) {
      if (autoOpenModalKey === 'user') {
        setShowUserModal(true);
      } else if (autoOpenModalKey === 'category') {
        setShowCategoryModal(true);
      } else if (autoOpenModalKey === 'customer') {
        setShowClientModal(true);
      } else if (autoOpenModalKey === 'designation') {
        setShowDesignationModal(true);
      }
      if (onResetAutoOpenModalKey) {
        onResetAutoOpenModalKey();
      }
    }
  }, [autoOpenModalKey, onResetAutoOpenModalKey]);

  // New Designation Form State
  const [showDesignationModal, setShowDesignationModal] = useState(false);
  const [isEditingDesignation, setIsEditingDesignation] = useState(false);
  const [designationId, setDesignationId] = useState('');
  const [designationName, setDesignationName] = useState('');
  const [designationActive, setDesignationActive] = useState(true);
  const [designationError, setDesignationError] = useState('');

  const isAdmin = currentRole === 'Admin';

  // Table pagination states
  const [usersPage, setUsersPage] = useState(1);
  const [categoriesPage, setCategoriesPage] = useState(1);
  const [clientsPage, setClientsPage] = useState(1);
  const [designationsPage, setDesignationsPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(20);
  const [categoriesPageSize, setCategoriesPageSize] = useState(20);
  const [clientsPageSize, setClientsPageSize] = useState(20);
  const [designationsPageSize, setDesignationsPageSize] = useState(20);

  // Auto-reset paginations when views or subtabs change
  React.useEffect(() => {
    setUsersPage(1);
    setCategoriesPage(1);
    setClientsPage(1);
    setDesignationsPage(1);
    setMasterSearchTerm('');
  }, [activeSubTab]);

  React.useEffect(() => {
    setUsersPage(1);
    setCategoriesPage(1);
    setClientsPage(1);
    setDesignationsPage(1);
  }, [masterSearchTerm]);

  // Dynamic Sorting Configurations & Sorted Data Computed Arrays
  const [userSort, setUserSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'asc' });
  const [categorySort, setCategorySort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'asc' });
  const [designationSort, setDesignationSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
  const [clientSort, setClientSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'asc' });

  const [localClients, setLocalClients] = useState<any[]>(() => {
    const saved = localStorage.getItem('tms_customers_list_v3') || localStorage.getItem('tms_clients_list_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return [
      {
        id: 'C-001',
        name: 'Hindustan Global Services Limited',
        address: '123 Demo Corporate Plaza, Floor 8, Innovation Park',
        mobile: '98000-00001',
        email: 'hgs-ops@hindustan-globals.co.in',
        contactPerson: 'Abhishek Roy',
        contactPersonMobile: '98000-00002',
        status: 'Active'
      },
      {
        id: 'C-002',
        name: 'Capgemini Capital Partners LLC',
        address: '456 Sample Enterprise Hub, Tower B, Commercial District',
        mobile: '98000-00003',
        email: 'delivery-lead@capgemini-audit.com',
        contactPerson: 'Meera Nair',
        contactPersonMobile: '98000-00004',
        status: 'Active'
      },
      {
        id: 'C-003',
        name: 'SGS Associates',
        address: '789 Prototype Business Complex, Block A, Central Park',
        mobile: '98000-00005',
        email: 'contact@sgs-associates-demo.com',
        contactPerson: 'Rajesh Verma',
        contactPersonMobile: '98000-00006',
        status: 'Active'
      },
      {
        id: 'C-004',
        name: 'Reliance Industries Ltd',
        address: '101 Placeholder Heights, Suite 300, Tech Zone',
        mobile: '98000-00007',
        email: 'info@reliance-demo-corp.com',
        contactPerson: 'Sunita Rao',
        contactPersonMobile: '98000-00008',
        status: 'Active'
      },
      {
        id: 'C-005',
        name: 'Tata Consultancy Services',
        address: '202 Demo Technology Park, Sector 5',
        mobile: '98000-00009',
        email: 'support@tcs-demo-services.com',
        contactPerson: 'Vikram Malhotra',
        contactPersonMobile: '98000-00010',
        status: 'Active'
      },
      {
        id: 'C-006',
        name: 'Infosys Technologies',
        address: '303 Mock Corporate Center, Floor 2, Financial District',
        mobile: '98000-00011',
        email: 'ops@infosys-demo-solutions.com',
        contactPerson: 'Ananya Sen',
        contactPersonMobile: '98000-00012',
        status: 'Active'
      }
    ];
  });

  const clients = propClients !== undefined ? propClients : localClients;
  const setClients = propSetClients !== undefined ? propSetClients : setLocalClients;

  React.useEffect(() => {
    if (propClients === undefined) {
      localStorage.setItem('tms_customers_list_v3', JSON.stringify(localClients));
    }
  }, [localClients, propClients]);

  const handleDeleteClient = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete customer "${name}"?`)) {
      setClients(prev => prev.filter(c => c.id !== id));
    }
  };

  const [showClientModal, setShowClientModal] = useState(false);
  const [isEditingClient, setIsEditingClient] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientMobile, setClientMobile] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientContactPerson, setClientContactPerson] = useState('');
  const [clientContactPersonMobile, setClientContactPersonMobile] = useState('');
  const [clientStatus, setClientStatus] = useState<'Active' | 'Inactive'>('Active');
  const [clientError, setClientError] = useState('');

  const handleOpenAddClient = () => {
    setIsEditingClient(false);
    const nextNum = clients.length + 1;
    setClientId('C-' + String(100 + nextNum));
    setClientName('');
    setClientAddress('');
    setClientMobile('');
    setClientEmail('');
    setClientContactPerson('');
    setClientContactPersonMobile('');
    setClientStatus('Active');
    setClientError('');
    setShowClientModal(true);
  };

  const handleOpenEditClient = (c: any) => {
    setIsEditingClient(true);
    setClientId(c.id);
    setClientName(c.name);
    setClientAddress(c.address || '');
    setClientMobile(c.mobile || '');
    setClientEmail(c.email || '');
    setClientContactPerson(c.contactPerson || '');
    setClientContactPersonMobile(c.contactPersonMobile || '');
    setClientStatus(c.status || 'Active');
    setClientError('');
    setShowClientModal(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientAddress || !clientMobile || !clientEmail || !clientContactPerson || !clientContactPersonMobile) {
      setClientError('All fields marked * are required.');
      return;
    }

    if (isEditingClient) {
      setClients(prev => prev.map(c => c.id === clientId ? {
        id: clientId,
        name: clientName,
        address: clientAddress,
        mobile: clientMobile,
        email: clientEmail,
        contactPerson: clientContactPerson,
        contactPersonMobile: clientContactPersonMobile,
        status: clientStatus
      } : c));
    } else {
      if (clients.some(c => c.name.toLowerCase() === clientName.toLowerCase())) {
        setClientError('A client with this name already exists.');
        return;
      }
      const newClient = {
        id: clientId,
        name: clientName,
        address: clientAddress,
        mobile: clientMobile,
        email: clientEmail,
        contactPerson: clientContactPerson,
        contactPersonMobile: clientContactPersonMobile,
        status: clientStatus
      };
      setClients(prev => [...prev, newClient]);
    }
    setShowClientModal(false);
  };

  const handleToggleClientStatus = (id: string) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active' } : c));
  };

  // Filter master lists based on the master search box
  const filteredUsers = users.filter(u => {
    if (!masterSearchTerm.trim()) return true;
    const term = masterSearchTerm.trim().toLowerCase();
    return u.name.toLowerCase().includes(term) ||
           u.email.toLowerCase().includes(term) ||
           u.designation.toLowerCase().includes(term) ||
           u.role.toLowerCase().includes(term) ||
           (u.mobile && u.mobile.toLowerCase().includes(term)) ||
           (u.empId && u.empId.toLowerCase().includes(term));
  });

  const filteredCategories = categories.filter(c => {
    if (!masterSearchTerm.trim()) return true;
    const term = masterSearchTerm.trim().toLowerCase();
    return c.name.toLowerCase().includes(term);
  });

  const filteredClients = clients.filter(c => {
    if (!masterSearchTerm.trim()) return true;
    const term = masterSearchTerm.trim().toLowerCase();
    return c.name.toLowerCase().includes(term) ||
           (c.contactPerson && c.contactPerson.toLowerCase().includes(term)) ||
           (c.email && c.email.toLowerCase().includes(term)) ||
           (c.mobile && c.mobile.toLowerCase().includes(term)) ||
           (c.address && c.address.toLowerCase().includes(term));
  });

  const filteredDesignations = (designations || []).filter(d => {
    if (!masterSearchTerm.trim()) return true;
    const term = masterSearchTerm.trim().toLowerCase();
    return d.name.toLowerCase().includes(term);
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const factor = userSort.dir === 'asc' ? 1 : -1;
    const valA = a[userSort.key as keyof User];
    const valB = b[userSort.key as keyof User];
    return factor * String(valA || '').localeCompare(String(valB || ''));
  });

  const sortedCategories = [...filteredCategories].sort((a, b) => {
    const factor = categorySort.dir === 'asc' ? 1 : -1;
    const valA = a[categorySort.key as keyof Category];
    const valB = b[categorySort.key as keyof Category];
    return factor * String(valA || '').localeCompare(String(valB || ''));
  });

  const sortedClients = [...filteredClients].sort((a, b) => {
    const factor = clientSort.dir === 'asc' ? 1 : -1;
    const valA = (a as any)[clientSort.key];
    const valB = (b as any)[clientSort.key];
    return factor * String(valA || '').localeCompare(String(valB || ''));
  });

  const sortedDesignations = [...filteredDesignations].sort((a, b) => {
    const factor = designationSort.dir === 'asc' ? 1 : -1;
    const valA = a[designationSort.key as keyof Designation];
    const valB = b[designationSort.key as keyof Designation];
    return factor * String(valA || '').localeCompare(String(valB || ''));
  });

  // Pagination Computed Arrays
  const paginatedUsers = sortedUsers.slice((usersPage - 1) * usersPageSize, usersPage * usersPageSize);
  const paginatedCategories = sortedCategories.slice((categoriesPage - 1) * categoriesPageSize, categoriesPage * categoriesPageSize);
  const paginatedClients = sortedClients.slice((clientsPage - 1) * clientsPageSize, clientsPage * clientsPageSize);
  const paginatedDesignations = sortedDesignations.slice((designationsPage - 1) * designationsPageSize, designationsPage * designationsPageSize);

  const handleOpenAddUser = () => {
    setIsEditingUser(false);
    const nextNum = users.length + 1;
    setUserId('U' + nextNum);
    setUserEmpId('EMP-2026-0' + (100 + nextNum));
    setUserName('');
    setUserEmail('');
    setUserMobile('');
    setUserDesignation('');
    setUserRole('Employee');
    setUserActive(true);
    setUserPassword('');
    setUserError('');
    setShowUserModal(true);
  };

  const handleOpenEditUser = (user: User) => {
    setIsEditingUser(true);
    setUserId(user.id);
    setUserEmpId(user.empId || 'EMP-2026-' + user.id);
    setUserName(user.name);
    setUserEmail(user.email);
    setUserMobile(user.mobile);
    setUserDesignation(user.designation);
    setUserRole(user.role);
    setUserActive(user.isActive);
    setUserPassword(user.password || '');
    setUserError('');
    setShowUserModal(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail) {
      setUserError('Name and Email are required.');
      return;
    }

    const userObj: User = {
      id: userId,
      empId: userEmpId || 'EMP-2026-' + userId,
      name: userName,
      email: userEmail,
      mobile: userMobile,
      designation: userDesignation,
      role: userRole,
      isActive: userActive,
      password: userPassword,
    };

    if (isEditingUser) {
      onUpdateUser(userObj);
    } else {
      onAddUser(userObj);
    }
    setUserError('');
    setShowUserModal(false);
  };

  const handleOpenAddCategory = () => {
    setIsEditingCategory(false);
    setEditingCategoryId('');
    setNewCatName('');
    setNewCatTelegramChatId('');
    setCategoryError('');
    setShowCategoryModal(true);
  };

  const handleOpenEditCategory = (c: Category) => {
    setIsEditingCategory(true);
    setEditingCategoryId(c.id);
    setNewCatName(c.name);
    setNewCatTelegramChatId(c.telegramChatId || '');
    setCategoryError('');
    setShowCategoryModal(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const normNewName = newCatName.trim().toLowerCase();
    const isDuplicate = (categories || []).some(
      c => c.name.trim().toLowerCase() === normNewName && (!isEditingCategory || c.id !== editingCategoryId)
    );
    if (isDuplicate) {
      setCategoryError(`Department "${newCatName.trim()}" already exists.`);
      return;
    }

    let catId = isEditingCategory && editingCategoryId ? editingCategoryId : '';
    if (!catId) {
      const maxNum = (categories || []).reduce((max, c) => {
        const num = parseInt((c.id || '').replace(/\D/g, ''), 10);
        return !isNaN(num) ? Math.max(max, num) : max;
      }, 0);
      catId = 'C' + (maxNum + 1);
    }

    onAddCategory({
      id: catId,
      name: newCatName.trim(),
      telegramChatId: newCatTelegramChatId.trim(),
      isActive: true,
    });
    setNewCatName('');
    setNewCatTelegramChatId('');
    setCategoryError('');
    setShowCategoryModal(false);
  };

  const handleOpenAddDesignation = () => {
    setIsEditingDesignation(false);
    const maxNum = (designations || []).reduce((max, d) => {
      const num = parseInt((d.id || '').replace(/\D/g, ''), 10);
      return !isNaN(num) ? Math.max(max, num) : max;
    }, 0);
    setDesignationId('D' + (maxNum + 1));
    setDesignationName('');
    setDesignationActive(true);
    setDesignationError('');
    setShowDesignationModal(true);
  };

  const handleOpenEditDesignation = (ds: Designation) => {
    setIsEditingDesignation(true);
    setDesignationId(ds.id);
    setDesignationName(ds.name);
    setDesignationActive(ds.isActive);
    setDesignationError('');
    setShowDesignationModal(true);
  };

  const handleSaveDesignation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!designationName.trim()) {
      setDesignationError('Designation name is required.');
      return;
    }
    const cleanName = designationName.trim();
    const updatedDesignations = [...(designations || [])];

    if (isEditingDesignation) {
      if (updatedDesignations.some(d => d.id !== designationId && d.name.toLowerCase() === cleanName.toLowerCase())) {
        setDesignationError(`Designation "${cleanName}" already exists.`);
        return;
      }
      const index = updatedDesignations.findIndex(d => d.id === designationId);
      if (index > -1) {
        updatedDesignations[index] = { id: designationId, name: cleanName, isActive: designationActive };
      }
    } else {
      if (updatedDesignations.some(d => d.name.toLowerCase() === cleanName.toLowerCase())) {
        setDesignationError(`Designation "${cleanName}" already exists.`);
        return;
      }
      updatedDesignations.push({ id: designationId, name: cleanName, isActive: designationActive });
    }

    if (setDesignations) {
      setDesignations(updatedDesignations);
    }
    setShowDesignationModal(false);
  };

  const handleToggleDesignation = (id: string) => {
    if (setDesignations && designations) {
      setDesignations(designations.map(d => d.id === id ? { ...d, isActive: !d.isActive } : d));
    }
  };

  const handleDeleteDesignation = (id: string) => {
    if (setDesignations) {
      setDesignations(prev => prev.filter(d => d.id !== id));
    }
  };

  const handleExportCSV = () => {
    if (activeSubTab === 'users') {
      const headers = ['Sl. No.', 'User ID', 'Full Name', 'Email Target', 'Contact Mobile', 'Role', 'Designation', 'Status'];
      const rows = sortedUsers.map((u, i) => [
        i + 1, u.id, u.name, u.email || '', u.mobile || '', u.role, u.designation || '', u.isActive ? 'Active' : 'Inactive'
      ]);
      exportToCSV(`Users_Master_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
    } else if (activeSubTab === 'customers') {
      const headers = ['Sl. No.', 'Customer ID', 'Company Name', 'Address', 'Mobile', 'Email', 'Contact Person', 'Contact Person Mobile', 'Status'];
      const rows = sortedClients.map((c, i) => [
        i + 1, c.id, c.name, c.address || '', c.mobile || '', c.email || '', c.contactPerson || '', c.contactPersonMobile || '', c.status || 'Active'
      ]);
      exportToCSV(`Customers_Master_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
    } else if (activeSubTab === 'categories') {
      const headers = ['Sl. No.', 'Category ID', 'Category Name', 'Telegram Chat ID', 'Status'];
      const rows = sortedCategories.map((cat, i) => [
        i + 1, cat.id, cat.name, cat.telegramChatId || '', cat.isActive ? 'Active' : 'Inactive'
      ]);
      exportToCSV(`Categories_Master_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
    } else if (activeSubTab === 'designations') {
      const headers = ['Sl. No.', 'Designation ID', 'Designation Name', 'Status'];
      const rows = sortedDesignations.map((d, i) => [
        i + 1, d.id, d.name, d.isActive ? 'Active' : 'Inactive'
      ]);
      exportToCSV(`Designations_Master_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
    }
  };

  const handleExportPDF = () => {
    if (activeSubTab === 'users') {
      const headers = ['Sl. No.', 'User ID', 'Full Name', 'Email Target', 'Contact Mobile', 'Role', 'Designation', 'Status'];
      const rows = sortedUsers.map((u, i) => [
        i + 1, u.id, u.name, u.email || '', u.mobile || '', u.role, u.designation || '', u.isActive ? 'Active' : 'Inactive'
      ]);
      exportToPDF('Users Master Directory', headers, rows, `Users_Master_Report_${new Date().toISOString().split('T')[0]}`);
    } else if (activeSubTab === 'customers') {
      const headers = ['Sl. No.', 'Customer ID', 'Company Name', 'Address', 'Mobile', 'Email', 'Contact Person', 'Contact Person Mobile', 'Status'];
      const rows = sortedClients.map((c, i) => [
        i + 1, c.id, c.name, c.address || '', c.mobile || '', c.email || '', c.contactPerson || '', c.contactPersonMobile || '', c.status || 'Active'
      ]);
      exportToPDF('Customers / Clients Directory', headers, rows, `Customers_Master_Report_${new Date().toISOString().split('T')[0]}`);
    } else if (activeSubTab === 'categories') {
      const headers = ['Sl. No.', 'Category ID', 'Category Name', 'Telegram Chat ID', 'Status'];
      const rows = sortedCategories.map((cat, i) => [
        i + 1, cat.id, cat.name, cat.telegramChatId || '', cat.isActive ? 'Active' : 'Inactive'
      ]);
      exportToPDF('Business Categories Directory', headers, rows, `Categories_Master_Report_${new Date().toISOString().split('T')[0]}`);
    } else if (activeSubTab === 'designations') {
      const headers = ['Sl. No.', 'Designation ID', 'Designation Name', 'Status'];
      const rows = sortedDesignations.map((d, i) => [
        i + 1, d.id, d.name, d.isActive ? 'Active' : 'Inactive'
      ]);
      exportToPDF('Designations Directory', headers, rows, `Designations_Master_Report_${new Date().toISOString().split('T')[0]}`);
    }
  };

  return (
    <div id="master-records-module" className="space-y-6 pb-20">
      {/* Read-Only Banner for Employees */}
      {activeSubTab !== 'settings' && !isAdmin && (
        <div id="employee-read-only-notice" className="flex items-center space-x-2.5 bg-amber-50 border border-amber-200 p-3.5 rounded-xl text-amber-800 text-xs text-amber-800 text-xs">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <p>
            <strong>Read-only access:</strong> You are currently logged in as an Employee. Only administrators can add or configure Users, Business Categories, and target configurations.
          </p>
        </div>
      )}

      {/* Top search & Add buttons action bar */}
      {activeSubTab !== 'settings' && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs">
          <div className="relative flex-1">
            <input
              id="master-search-input"
              type="text"
              placeholder=""
              value={masterSearchTerm}
              onChange={e => setMasterSearchTerm(e.target.value)}
              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-850"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              title="Download CSV"
              className="flex items-center justify-center p-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
            >
              <FileDown className="h-4 w-4" />
            </button>

            <button
              onClick={handleExportPDF}
              title="Download PDF"
              className="flex items-center justify-center p-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
            >
              <FileText className="h-4 w-4" />
            </button>

            {isAdmin && activeSubTab === 'users' && (
              <button
                onClick={handleOpenAddUser}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
              >
                <Plus className="h-4 w-4" />
                <span>Add User</span>
              </button>
            )}

            {isAdmin && activeSubTab === 'categories' && (
              <button
                onClick={handleOpenAddCategory}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
              >
                <Plus className="h-4 w-4" />
                <span>Add Department</span>
              </button>
            )}

            {isAdmin && activeSubTab === 'customers' && (
              <button
                onClick={handleOpenAddClient}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
              >
                <Plus className="h-4 w-4" />
                <span>Add Customer</span>
              </button>
            )}

            {isAdmin && activeSubTab === 'designations' && (
              <button
                onClick={handleOpenAddDesignation}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
              >
                <Plus className="h-4 w-4" />
                <span>Add Designation</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Table views */}
      {activeSubTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="table-auto min-w-[1000px] border-collapse border border-slate-200 text-xs">
              <thead className="bg-[#1e293b] text-slate-100 font-bold uppercase select-none text-[10.5px]">
                <tr>
                  <th className="border border-slate-700 px-5 py-3 text-center w-16 select-none font-extrabold">Sl. No.</th>
                  <th 
                    onClick={() => setUserSort({ key: 'name', dir: userSort.key === 'name' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-44"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Full Name</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setUserSort({ key: 'email', dir: userSort.key === 'email' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-52"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Email Target</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setUserSort({ key: 'mobile', dir: userSort.key === 'mobile' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-36"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Contact Mobile</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setUserSort({ key: 'role', dir: userSort.key === 'role' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-32"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Role</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setUserSort({ key: 'designation', dir: userSort.key === 'designation' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-44"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Designation</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-5 py-3 text-left text-slate-100 bg-indigo-950/20 w-28">Password</th>
                  <th 
                    onClick={() => setUserSort({ key: 'isActive', dir: userSort.key === 'isActive' && userSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-center cursor-pointer hover:bg-slate-800 transition-colors w-28"
                  >
                    <div className="flex items-center space-x-1 justify-center">
                      <span>Status</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-3 py-3 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600 bg-white">
                {paginatedUsers.map((u, index) => (
                  <tr key={u.id || `usr-${index}`} className="hover:bg-slate-50 transition-colors font-medium">
                    <td className="border border-slate-200 px-5 py-3 text-center text-slate-900 font-bold bg-slate-50/45 w-16 select-none">{(usersPage - 1) * usersPageSize + index + 1}</td>
                    <td className="border border-slate-200 px-5 py-3 font-bold text-slate-900">{u.name}</td>
                    <td className="border border-slate-200 px-5 py-3 font-mono text-[11px] text-slate-500">{u.email}</td>
                    <td className="border border-slate-200 px-5 py-3 text-slate-500 font-mono text-[11px]">{u.mobile || 'N/A'}</td>
                    <td className="border border-slate-200 px-5 py-3">
                      <span className={`px-2 py-0.5 rounded font-extrabold text-[10px] uppercase border ${
                        u.role === 'Admin' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-slate-50 text-slate-755 border-slate-200'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="border border-slate-200 px-5 py-3 font-bold text-slate-700">{u.designation}</td>
                    <td className="border border-slate-200 px-5 py-3 font-mono text-[11px] text-slate-500 font-bold" title={u.password}>
                      {u.password ? '••••••••' : 'N/A'}
                    </td>
                    <td className="border border-slate-200 px-5 py-3 text-center">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        u.isActive ? 'bg-emerald-50 text-emerald-800 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span>{u.isActive ? 'Active' : 'Inactive'}</span>
                      </span>
                    </td>
                    <td className="border border-slate-200 px-5 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenEditUser(u)}
                          className="text-indigo-600 hover:text-indigo-900 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                          title="Edit User Detail"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {onDeleteUser && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete user "${u.name}"?`)) {
                                onDeleteUser(u.id);
                              }
                            }}
                            className="text-rose-600 hover:text-rose-900 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                            title="Delete User"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={usersPage} 
            totalItems={filteredUsers.length} 
            pageSize={usersPageSize} 
            onPageChange={setUsersPage} 
            onPageSizeChange={(sz) => { setUsersPageSize(sz); setUsersPage(1); }}
          />
        </div>
      )}

      {activeSubTab === 'categories' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs max-w-4xl">
          <div className="overflow-x-auto">
            <table className="table-auto w-full border-collapse border border-slate-200 text-xs text-left">
              <thead className="bg-[#1e293b] text-slate-100 font-bold uppercase select-none text-[10.5px]">
                <tr>
                  <th className="border border-slate-700 px-5 py-3 text-center w-16 font-extrabold select-none">Sl. No.</th>
                  <th 
                    onClick={() => setCategorySort({ key: 'name', dir: categorySort.key === 'name' && categorySort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Department Name</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-5 py-3 text-left w-56">
                    <span>Telegram Chat ID</span>
                  </th>
                  <th 
                    onClick={() => setCategorySort({ key: 'isActive', dir: categorySort.key === 'isActive' && categorySort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-center cursor-pointer hover:bg-slate-800 transition-colors w-36"
                  >
                    <div className="flex items-center space-x-1 justify-center">
                      <span>Availability Status</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-5 py-3 text-right w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600 bg-white">
                {paginatedCategories.map((c, index) => (
                  <tr key={c.id || `cat-${index}`} className="hover:bg-slate-50 transition-all font-semibold">
                    <td className="border border-slate-200 px-5 py-3 text-center text-slate-900 font-bold bg-slate-50/45 w-16 select-none">{(categoriesPage - 1) * categoriesPageSize + index + 1}</td>
                    <td className="border border-slate-200 px-5 py-3 text-slate-900 font-extrabold">{c.name}</td>
                    <td className="border border-slate-200 px-5 py-3 text-slate-700 font-mono">
                      {c.telegramChatId ? (
                        <span className="inline-flex items-center space-x-1.5 bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">
                          <Send className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                          <span className="whitespace-nowrap">{c.telegramChatId}</span>
                        </span>
                      ) : (
                        <span className="text-slate-350 italic text-[11px]">—</span>
                      )}
                    </td>
                    <td className="border border-slate-200 px-5 py-3 text-center">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        c.isActive ? 'bg-emerald-50 text-emerald-800 border-emerald-100 font-bold' : 'bg-red-50 text-red-600 border-red-100 font-bold'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${c.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span>{c.isActive ? 'Active' : 'Suspended'}</span>
                      </span>
                    </td>
                    <td className="border border-slate-200 px-5 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenEditCategory(c)}
                          className="text-indigo-600 hover:text-indigo-900 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                          title="Edit Department"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onToggleCategory(c.id)}
                          className="text-slate-500 hover:text-indigo-600 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                          title="Toggle Status"
                        >
                          {c.isActive ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                        </button>
                        {onDeleteCategory && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete department "${c.name}"?`)) {
                                onDeleteCategory(c.id);
                              }
                            }}
                            className="bg-rose-100 hover:bg-rose-200 text-rose-750 p-1.5 rounded-md hover:scale-105 transition-transform cursor-pointer inline-flex items-center shadow-3xs"
                            title="Delete Category"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={categoriesPage} 
            totalItems={filteredCategories.length} 
            pageSize={categoriesPageSize} 
            onPageChange={setCategoriesPage} 
            onPageSizeChange={(sz) => { setCategoriesPageSize(sz); setCategoriesPage(1); }}
          />
        </div>
      )}

      {activeSubTab === 'designations' as any && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs max-w-2xl animate-fade-in">
          <div className="overflow-x-auto">
            <table className="table-auto min-w-[500px] border-collapse border border-slate-200 text-xs text-left">
              <thead className="bg-[#1e293b] text-slate-100 font-bold uppercase select-none text-[10.5px]">
                <tr>
                  <th className="border border-slate-700 px-5 py-3 text-center w-16 font-extrabold select-none">Sl. No.</th>
                  <th 
                    onClick={() => setDesignationSort({ key: 'name', dir: designationSort.key === 'name' && designationSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-left cursor-pointer hover:bg-slate-800 transition-colors w-64"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Designation Name</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setDesignationSort({ key: 'isActive', dir: designationSort.key === 'isActive' && designationSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-5 py-3 text-center cursor-pointer hover:bg-slate-800 transition-colors w-44"
                  >
                    <div className="flex items-center space-x-1 justify-center">
                      <span>Availability Status</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-5 py-3 text-right w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600 bg-white">
                {paginatedDesignations.map((ds, index) => (
                  <tr key={ds.id || `dsg-${index}`} className="hover:bg-slate-50 transition-all font-semibold">
                    <td className="border border-slate-200 px-5 py-3 text-center text-slate-950 font-bold bg-slate-50/45 w-16 select-none">{(designationsPage - 1) * designationsPageSize + index + 1}</td>
                    <td className="border border-slate-200 px-5 py-3 text-slate-900 font-extrabold">{ds.name}</td>
                    <td className="border border-slate-200 px-5 py-3 text-center">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        ds.isActive ? 'bg-emerald-50 text-emerald-800 border-emerald-100 font-bold' : 'bg-red-50 text-red-650 border-red-100 font-bold'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${ds.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span>{ds.isActive ? 'Active' : 'Suspended'}</span>
                      </span>
                    </td>
                    <td className="border border-slate-200 px-5 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2 whitespace-nowrap">
                        {isAdmin ? (
                          <>
                            <button
                              onClick={() => handleToggleDesignation(ds.id)}
                              className="text-slate-500 hover:text-indigo-600 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                              title="Toggle Status"
                            >
                              {ds.isActive ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                            </button>
                            <button
                              onClick={() => handleOpenEditDesignation(ds)}
                              className="text-indigo-600 hover:text-indigo-900 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                              title="Edit Designation"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete designation "${ds.name}"?`)) {
                                  handleDeleteDesignation(ds.id);
                                }
                              }}
                              className="bg-rose-100 hover:bg-rose-200 text-rose-750 p-1.5 rounded-md hover:scale-105 transition-transform cursor-pointer inline-flex items-center shadow-3xs"
                              title="Delete Designation"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 select-none italic font-medium px-2.5">Read Only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={designationsPage} 
            totalItems={filteredDesignations.length} 
            pageSize={designationsPageSize} 
            onPageChange={setDesignationsPage} 
            onPageSizeChange={(sz) => { setDesignationsPageSize(sz); setDesignationsPage(1); }}
          />
        </div>
      )}



      {activeSubTab === 'customers' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">

          <div className="overflow-x-auto">
            <table className="table-auto min-w-[1000px] border-collapse border border-slate-200 text-xs text-left">
              <thead className="bg-[#1e293b] text-slate-100 font-bold uppercase select-none text-[10px]">
                <tr>
                  <th className="border border-slate-700 px-4 py-3.5 text-center w-16 font-extrabold select-none">Sl. No.</th>
                  <th 
                    onClick={() => setClientSort({ key: 'name', dir: clientSort.key === 'name' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-56"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Customer</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'address', dir: clientSort.key === 'address' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-72"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Address</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'mobile', dir: clientSort.key === 'mobile' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-36"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Mobile</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'email', dir: clientSort.key === 'email' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-48"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Email Id</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'contactPerson', dir: clientSort.key === 'contactPerson' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-44"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Contact Person</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'contactPersonMobile', dir: clientSort.key === 'contactPersonMobile' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-800 transition-colors w-44"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Contact person Mobile</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setClientSort({ key: 'status', dir: clientSort.key === 'status' && clientSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3.5 text-center cursor-pointer hover:bg-slate-800 transition-colors w-28"
                  >
                    <div className="flex items-center space-x-1 justify-center">
                      <span>Status</span>
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-4 py-3.5 text-right w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600 bg-white font-semibold">
                {paginatedClients.map((c, index) => (
                  <tr key={c.id || `cli-${index}`} className="hover:bg-slate-50/60 transition-all">
                    <td className="border border-slate-200 px-4 py-3.5 text-center text-slate-900 font-extrabold bg-slate-50/45 w-16 select-none">{(clientsPage - 1) * clientsPageSize + index + 1}</td>
                    <td className="border border-slate-200 px-4 py-3.5 font-bold text-slate-900 whitespace-normal break-words">{c.name}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-slate-550 font-normal leading-relaxed whitespace-normal break-words">{c.address || <span className="text-slate-350 italic">—</span>}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-slate-700 font-mono text-[11px] font-bold">{c.mobile || <span className="text-slate-350 italic">—</span>}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-indigo-700 font-mono text-[11px] font-bold break-all">{c.email || <span className="text-slate-350 italic">—</span>}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-slate-800 font-bold whitespace-normal break-words">{c.contactPerson || <span className="text-slate-350 italic">—</span>}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-slate-700 font-mono text-[11px] font-bold">{c.contactPersonMobile || <span className="text-slate-350 italic">—</span>}</td>
                    <td className="border border-slate-200 px-4 py-3.5 text-center">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        c.status === 'Active' 
                          ? 'border-emerald-100 bg-emerald-50 text-emerald-850' 
                          : 'border-red-100 bg-red-50 text-red-800'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${c.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span>{c.status}</span>
                      </span>
                    </td>
                    <td className="border border-slate-200 px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenEditClient(c)}
                          className="text-indigo-600 hover:text-indigo-900 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                          title="Edit Customer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleClientStatus(c.id)}
                          className="text-slate-500 hover:text-indigo-600 p-1.5 hover:bg-slate-100 rounded-md transition-all cursor-pointer inline-flex items-center border border-slate-200 shadow-3xs"
                          title="Toggle Status"
                        >
                          {c.status === 'Active' ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(c.id, c.name)}
                          className="bg-rose-100 hover:bg-rose-200 text-rose-700 p-1.5 rounded hover:scale-105 transition-transform cursor-pointer inline-flex items-center shadow-3xs"
                          title="Delete Customer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {clients.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 9 : 8} className="border border-slate-200 py-8 text-center text-slate-400 font-semibold">
                      No customer entities configured yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={clientsPage} 
            totalItems={filteredClients.length} 
            pageSize={clientsPageSize} 
            onPageChange={setClientsPage} 
            onPageSizeChange={(sz) => { setClientsPageSize(sz); setClientsPage(1); }}
          />
        </div>
      )}

      {activeSubTab === 'settings' && (
        <div className="space-y-6 max-w-2xl mx-auto">
          {/* General Application & Task Settings */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <div className="border-b border-slate-200 pb-4 mb-6 flex items-center space-x-2">
              <Settings className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-extrabold text-slate-800">Task Settings</h2>
            </div>

            <div className="flex items-center space-x-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                id="activeRecurringTaskCheckbox"
                checked={!!activeRecurringTask}
                onChange={(e) => setActiveRecurringTask && setActiveRecurringTask(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="activeRecurringTaskCheckbox" className="text-xs font-bold text-slate-800 cursor-pointer select-none">
                Active recurring task
              </label>
            </div>
          </div>

          {/* Telegram Notification Settings */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <div className="border-b border-slate-200 pb-4 mb-6 flex items-center space-x-2">
              <Send className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-extrabold text-slate-800">Telegram Notification Settings</h2>
            </div>
            
            <form onSubmit={(e) => { e.preventDefault(); alert("Telegram settings saved and applied successfully!"); }} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Telegram Token ID</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={telegramTokenId || ''}
                    onChange={(e) => {
                      if (setTelegramTokenId) setTelegramTokenId(e.target.value);
                      setTestBotStatus({ type: 'idle', message: '' });
                    }}
                    className="flex-1 text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-mono text-slate-900 font-bold"
                    placeholder="e.g. 7891234567:AAFx_your_bot_token_here"
                  />
                  <button
                    type="button"
                    onClick={handleTestTelegramToken}
                    disabled={testBotLoading}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg transition-all cursor-pointer disabled:opacity-50 shrink-0 select-none flex items-center justify-center space-x-1.5"
                  >
                    {testBotLoading ? (
                      <span>Verifying...</span>
                    ) : (
                      <span>Test Token</span>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Create a bot via <strong>@BotFather</strong> in Telegram to obtain your unique HTTP API Token.
                </p>

                {testBotStatus.type === 'success' && (
                  <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center space-x-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span>{testBotStatus.message}</span>
                  </div>
                )}

                {testBotStatus.type === 'error' && (
                  <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-center space-x-2">
                    <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0"></span>
                    <span>{testBotStatus.message}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="activeTelegramMsgCheckbox"
                  checked={!!activeTelegramMessage}
                  onChange={(e) => setActiveTelegramMessage && setActiveTelegramMessage(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="activeTelegramMsgCheckbox" className="text-xs font-bold text-slate-800 cursor-pointer select-none">
                  Active Telegram Notifications
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  className="flex items-center space-x-1.5 px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-lg transition-all cursor-pointer shadow-sm"
                >
                  <span>Save Telegram Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Create/Edit Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0 z-10 bg-white">
              <h3 className="text-sm font-bold text-slate-900">
                {isEditingUser ? `Edit User Detail (${userId})` : 'Add User'}
              </h3>
              <button type="button" onClick={() => setShowUserModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="flex-1 flex flex-col overflow-hidden">
              {userError && (
                <div id="user-registration-error-banner" className="bg-red-50 border-l-4 border-red-500 p-3 mx-5 mt-4 rounded-lg text-red-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                  <span>{userError}</span>
                </div>
              )}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name*</label>
                  <input
                    type="text"
                    required
                    value={userName}
                    onChange={e => setUserName(e.target.value)}
                    placeholder=""
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address*</label>
                  <input
                    type="email"
                    required
                    value={userEmail}
                    onChange={e => setUserEmail(e.target.value)}
                    placeholder=""
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Contact</label>
                    <input
                      type="tel"
                      value={userMobile}
                      onChange={e => setUserMobile(e.target.value)}
                      placeholder=""
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Designation</label>
                    <select
                      value={userDesignation}
                      onChange={e => setUserDesignation(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-medium bg-white text-slate-800"
                    >
                      <option value="">Select Designation</option>
                      {(designations || []).filter(d => d.isActive).map(d => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password*</label>
                    <input
                      type="password"
                      required
                      value={userPassword}
                      onChange={e => setUserPassword(e.target.value)}
                      placeholder="Secret Password"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-mono text-slate-800 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                    <select
                      value={userRole}
                      onChange={e => setUserRole(e.target.value as Role)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-medium bg-white text-slate-800"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Employee">Employee</option>
                    </select>
                  </div>
                </div>

                <div className="pt-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Is Active</label>
                  <div className="flex items-center h-9">
                    <button
                      type="button"
                      onClick={() => setUserActive(!userActive)}
                      className="text-slate-500 hover:text-indigo-600 flex items-center space-x-1.5 text-xs font-medium cursor-pointer"
                    >
                      {userActive ? (
                        <ToggleRight className="h-6 w-6 text-indigo-600 transition-all" />
                      ) : (
                        <ToggleLeft className="h-6 w-6 text-slate-400 transition-all" />
                      )}
                      <span>{userActive ? 'Active' : 'Inactive'}</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer min-h-[38px] font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-user-btn"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all shadow-sm cursor-pointer min-h-[38px]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Department Creation / Edit Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full sm:max-w-md sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {isEditingCategory ? 'Edit Department' : 'Add Department'}
              </h3>
              <button type="button" onClick={() => setShowCategoryModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-5 space-y-4">
                {categoryError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-lg flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{categoryError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department Name*</label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={e => {
                      setNewCatName(e.target.value);
                      if (categoryError) setCategoryError('');
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Telegram Chat ID</label>
                  <input
                    type="text"
                    value={newCatTelegramChatId}
                    onChange={e => setNewCatTelegramChatId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono text-slate-800"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Optional Telegram Chat/Group ID for department alerts</p>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 text-xs shrink-0 font-bold">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg min-h-[38px] cursor-pointer font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-category-btn"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 min-h-[38px] cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Creation/Edit Modal */}
      {showClientModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0 z-10 bg-white">
              <h3 className="text-sm font-bold text-slate-900">
                {isEditingClient ? `Edit Customer Details (${clientId})` : 'Add Customer'}
              </h3>
              <button type="button" onClick={() => setShowClientModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveClient} className="flex-1 flex flex-col overflow-hidden">
              {clientError && (
                <div id="client-registration-error-banner" className="bg-red-50 border-l-4 border-red-500 p-3 mx-5 mt-4 rounded-lg text-red-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                  <span>{clientError}</span>
                </div>
              )}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer Entity Name*</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Address*</label>
                  <textarea
                    required
                    rows={2}
                    value={clientAddress}
                    onChange={e => setClientAddress(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-medium text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Contact*</label>
                    <input
                      type="tel"
                      required
                      value={clientMobile}
                      onChange={e => setClientMobile(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-mono text-slate-800 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Id*</label>
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-mono text-slate-800 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person*</label>
                    <input
                      type="text"
                      required
                      value={clientContactPerson}
                      onChange={e => setClientContactPerson(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person Mobile*</label>
                    <input
                      type="tel"
                      required
                      value={clientContactPersonMobile}
                      onChange={e => setClientContactPersonMobile(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden font-mono text-slate-800 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <div className="flex items-center h-9">
                    <button
                      type="button"
                      onClick={() => setClientStatus(prev => prev === 'Active' ? 'Inactive' : 'Active')}
                      className="text-slate-500 hover:text-indigo-600 flex items-center space-x-1.5 text-xs font-medium cursor-pointer"
                    >
                      {clientStatus === 'Active' ? (
                        <ToggleRight className="h-6 w-6 text-indigo-600 transition-all font-bold" />
                      ) : (
                        <ToggleLeft className="h-6 w-6 text-slate-400 transition-all font-bold" />
                      )}
                      <span className="font-bold">{clientStatus}</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 text-xs shrink-0 font-bold">
                <button
                  type="button"
                  onClick={() => setShowClientModal(false)}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all shadow-sm cursor-pointer min-h-[38px]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Designation Creation/Edit Modal */}
      {showDesignationModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0 z-10 bg-white">
              <h3 className="text-sm font-bold text-slate-900">
                {isEditingDesignation ? `Edit Designation Details` : 'Add Designation'}
              </h3>
              <button type="button" onClick={() => setShowDesignationModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveDesignation} className="flex-1 flex flex-col overflow-hidden">
              {designationError && (
                <div className="bg-red-50 border-l-4 border-red-500 p-3 mx-5 mt-4 rounded-lg text-red-800 text-xs font-semibold flex items-center space-x-2 shrink-0">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                  <span>{designationError}</span>
                </div>
              )}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Designation Name*</label>
                  <input
                    type="text"
                    required
                    value={designationName}
                    onChange={e => setDesignationName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Is Active</label>
                  <div className="flex items-center h-10">
                    <button
                      type="button"
                      onClick={() => setDesignationActive(!designationActive)}
                      className="text-slate-500 hover:text-indigo-600 flex items-center space-x-1.5 text-xs font-medium cursor-pointer"
                    >
                      {designationActive ? (
                        <ToggleRight className="h-6 w-6 text-indigo-600 transition-all" />
                      ) : (
                        <ToggleLeft className="h-6 w-6 text-slate-400 transition-all" />
                      )}
                      <span>{designationActive ? 'Active' : 'Inactive'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end space-x-2 shrink-0 animate-fade-in_delay">
                <button
                  type="button"
                  onClick={() => setShowDesignationModal(false)}
                  className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs min-h-[38px] cursor-pointer font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 min-h-[38px] cursor-pointer"
                >
                  Save Designation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

</div>
  );
}

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [20, 30, 50, 100, 150]
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex justify-center items-center px-4 py-3 bg-slate-50 border-t border-slate-200 rounded-b-xl text-xs">
      <div className="flex items-center space-x-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage <= 1}
          className="px-2.5 py-1.5 border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-l-md disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-3xs cursor-pointer"
        >
          Previous
        </button>

        {getPageNumbers().map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-slate-400 select-none">
                ...
              </span>
            );
          }
          const active = p === currentPage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p as number)}
              className={`px-3 py-1.5 border text-xs font-extrabold transition-all cursor-pointer shadow-3xs ${
                active
                  ? 'bg-indigo-600 border-indigo-600 text-white z-10'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage >= totalPages}
          className="px-2.5 py-1.5 border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-r-md disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-3xs cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
