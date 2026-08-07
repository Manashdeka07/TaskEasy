import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { User, Category, SimpleTask, SimpleTaskActionLog, Role, Designation, StatusMaster, OrgSettingRecord, RecurringTask, RecurringTaskActionLog } from './types';
import {
  initialUsers,
  initialCategories,
  initialSimpleTasks,
  initialSimpleTaskLogs,
  initialDesignations,
  initialStatuses,
  initialRecurringTasks,
  initialRecurringLogs
} from './initialData';
import { calculateNextActionDate } from './utils';

// Framer motion imports for beautiful fluid navigation drawer animations
import { motion, AnimatePresence } from 'motion/react';

// Subcomponents
import MasterTab from './components/MasterTab';
import SimpleTasksTab from './components/SimpleTasksTab';
import RecurringTasksTab from './components/RecurringTasksTab';
import DashboardTab from './components/DashboardTab';
import LoginPage from './components/LoginPage';

import {
  Gauge,
  LogOut,
  RotateCcw,
  Sparkles,
  Menu,
  PanelLeft,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Building2,
  FolderKanban,
  Settings,
  Send,
  Users,
  Activity,
  Award,
  Tags,
  Sliders,
  ExternalLink,
  Trash2,
  RefreshCw,
  ClipboardList,
  Hourglass,
  History,
  AlertOctagon,
  Sun,
  Moon,
  Layers,
  Calendar,
  Clock,
  LayoutDashboard,
  Plus,
  CheckSquare,
  Briefcase
} from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const todayStr = '2026-05-22';

  const getSidebarIconColor = (itemId: string, active: boolean) => {
    if (active) return 'text-white';
    switch (itemId) {
      case 'users': return 'text-rose-500 group-hover:text-rose-700';
      case 'customers': return 'text-amber-500 group-hover:text-amber-700';
      case 'categories': return 'text-emerald-600 group-hover:text-emerald-750';
      case 'designations': return 'text-fuchsia-500 group-hover:text-fuchsia-700';
      case 'all-tasks': return 'text-purple-500 group-hover:text-purple-700';
      case 'pending-tasks': return 'text-orange-500 group-hover:text-orange-700';
      case 'tasks-update-log': return 'text-sky-500 group-hover:text-sky-700';
      case 'settings': return 'text-pink-500 group-hover:text-pink-700';
      default: return 'text-slate-500 group-hover:text-slate-800';
    }
  };

  // Helper to deduplicate array items by id
  const dedupeItems = <T extends { id: string }>(items: T[]): T[] => {
    const map = new Map<string, T>();
    items.forEach(item => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values());
  };

  // Helper to deduplicate categories by normalized name (case-insensitive) and id
  const dedupeCategories = (items: Category[]): Category[] => {
    const map = new Map<string, Category>();
    items.forEach(item => {
      if (item && item.name) {
        const key = item.name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, item);
        }
      }
    });
    return Array.from(map.values());
  };

  // 1. Core State
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('tms_users');
      const loadedUsers: User[] = saved ? JSON.parse(saved) : initialUsers;
      const updated = loadedUsers.map(u => {
        if (u.email?.toLowerCase() === 'system.manash@gmail.com') {
          return { ...u, password: '!Office1@' };
        }
        return u;
      });
      const hasDummy = updated.some(u => u.email?.toLowerCase() === 'dummy@workspace.com' || u.name === 'Dummy User');
      if (!hasDummy) {
        updated.push({
          id: 'U16',
          empId: 'EMP-2026-016',
          name: 'Dummy User',
          email: 'dummy@workspace.com',
          mobile: '9876506666',
          designation: 'Operations Executive',
          role: 'Employee',
          isActive: true,
          password: 'DummyPassword123!',
        });
      }
      return dedupeItems(updated);
    } catch (e) {
      return dedupeItems(initialUsers);
    }
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem('tms_categories');
      return dedupeCategories(saved ? JSON.parse(saved) : initialCategories);
    } catch (e) {
      return dedupeCategories(initialCategories);
    }
  });

  const [designations, setDesignations] = useState<Designation[]>(() => {
    try {
      const saved = localStorage.getItem('tms_designations_list');
      return dedupeItems(saved ? JSON.parse(saved) : initialDesignations);
    } catch (e) {
      return dedupeItems(initialDesignations);
    }
  });

  const [statuses, setStatuses] = useState<StatusMaster[]>(() => {
    try {
      const saved = localStorage.getItem('tms_statuses_list');
      return saved ? JSON.parse(saved) : initialStatuses;
    } catch (e) {
      return initialStatuses;
    }
  });

  useEffect(() => {
    localStorage.setItem('tms_statuses_list', JSON.stringify(statuses));
  }, [statuses]);

  const [simpleTasks, setSimpleTasks] = useState<SimpleTask[]>(() => {
    try {
      const saved = localStorage.getItem('tms_simple_tasks');
      return dedupeItems(saved ? JSON.parse(saved) : initialSimpleTasks);
    } catch (e) {
      return dedupeItems(initialSimpleTasks);
    }
  });

  const [simpleLogs, setSimpleLogs] = useState<SimpleTaskActionLog[]>(() => {
    try {
      const saved = localStorage.getItem('tms_simple_logs');
      return dedupeItems(saved ? JSON.parse(saved) : initialSimpleTaskLogs);
    } catch (e) {
      return dedupeItems(initialSimpleTaskLogs);
    }
  });

  const [recurringTasks, setRecurringTasks] = useState<RecurringTask[]>(() => {
    try {
      const saved = localStorage.getItem('tms_recurring_tasks');
      return dedupeItems(saved ? JSON.parse(saved) : initialRecurringTasks);
    } catch (e) {
      return dedupeItems(initialRecurringTasks);
    }
  });

  const [recurringLogs, setRecurringLogs] = useState<RecurringTaskActionLog[]>(() => {
    try {
      const saved = localStorage.getItem('tms_recurring_logs');
      return dedupeItems(saved ? JSON.parse(saved) : initialRecurringLogs);
    } catch (e) {
      return dedupeItems(initialRecurringLogs);
    }
  });

  useEffect(() => {
    localStorage.setItem('tms_recurring_tasks', JSON.stringify(recurringTasks));
  }, [recurringTasks]);

  useEffect(() => {
    localStorage.setItem('tms_recurring_logs', JSON.stringify(recurringLogs));
  }, [recurringLogs]);

  const [customers, setCustomers] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('tms_customers_list_v3') || localStorage.getItem('tms_clients_list_v2');
      const raw = saved ? JSON.parse(saved) : [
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
      return dedupeItems(raw);
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('tms_customers_list_v3', JSON.stringify(customers));
  }, [customers]);


  // Telegram Settings state
  const [telegramTokenId, setTelegramTokenId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('tms_telegram_token_id');
      if (saved && saved !== '7891234567:AAFx_demo_bot_token_key') {
        return saved;
      }
      return '';
    } catch (e) {
      return '';
    }
  });

  const [activeTelegramMessage, setActiveTelegramMessage] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tms_active_telegram_message');
      return saved !== null ? saved === 'true' : true;
    } catch (e) {
      return true;
    }
  });

  const [activeRecurringTask, setActiveRecurringTask] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tms_active_recurring_task');
      return saved !== null ? saved === 'true' : false;
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    localStorage.setItem('tms_telegram_token_id', telegramTokenId);
  }, [telegramTokenId]);

  useEffect(() => {
    localStorage.setItem('tms_active_telegram_message', String(activeTelegramMessage));
  }, [activeTelegramMessage]);

  useEffect(() => {
    localStorage.setItem('tms_active_recurring_task', String(activeRecurringTask));
  }, [activeRecurringTask]);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'Dashboard' | 'Master' | 'Simple Tasks' | 'Recurring Tasks'>('Dashboard');

  // Preserve Left Menu Sidebar scroll position across view selection
  const desktopSidebarScrollRef = useRef<HTMLDivElement | null>(null);
  const savedDesktopSidebarScrollTop = useRef<number>(0);

  useLayoutEffect(() => {
    if (desktopSidebarScrollRef.current && savedDesktopSidebarScrollTop.current > 0) {
      desktopSidebarScrollRef.current.scrollTop = savedDesktopSidebarScrollTop.current;
    }
  });

  useEffect(() => {
    if (!activeRecurringTask && activeTab === 'Recurring Tasks') {
      setActiveTab('Dashboard');
    }
  }, [activeRecurringTask, activeTab]);
  const [dashboardFilters, setDashboardFilters] = useState<{ category?: string; status?: string; assignee?: string; ts: number } | null>(null);
  const [autoOpenModalKey, setAutoOpenModalKey] = useState<string | null>(null);

  const handleQuickAction = (key: 'user' | 'task' | 'customer' | 'category' | 'recurring') => {
    if (key === 'user') {
      setActiveTab('Master');
      setMasterSubTab('users');
      setAutoOpenModalKey('user');
    } else if (key === 'task') {
      setActiveTab('Simple Tasks');
      setSimpleActiveView('All');
      setAutoOpenModalKey('task');
    } else if (key === 'customer') {
      setActiveTab('Master');
      setMasterSubTab('customers' as any);
      setAutoOpenModalKey('customer');
    } else if (key === 'category') {
      setActiveTab('Master');
      setMasterSubTab('categories');
      setAutoOpenModalKey('category');
    } else if (key === 'recurring') {
      setActiveTab('Recurring Tasks');
      setRecurringActiveView('recurring-master');
      setAutoOpenModalKey('recurring');
    }
  };

  const handleHeaderAddClick = () => {
    if (activeTab === 'Recurring Tasks') {
      handleQuickAction('recurring');
    } else if (activeTab === 'Master') {
      if (masterSubTab === 'categories') handleQuickAction('category');
      else if (masterSubTab === 'customers') handleQuickAction('customer');
      else if (masterSubTab === 'designations') handleQuickAction('user');
      else handleQuickAction('user');
    } else {
      handleQuickAction('task');
    }
  };

  // Light and Dark Mode State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('tms_theme') as 'light' | 'dark') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('tms_theme', theme);
  }, [theme]);

  // Organization Settings list
  const [orgSettings, setOrgSettings] = useState<OrgSettingRecord[]>(() => {
    try {
      const saved = localStorage.getItem('tms_org_settings_list_v5');
      return saved ? JSON.parse(saved) : [
        {
          id: 'ORG-001',
          name: 'TaskEasy',
          logo: 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png',
          address: '101 Innovation Blvd, Tech Suite 500, Palo Alto, CA 94301',
          isActive: true
        },
        {
          id: 'ORG-002',
          name: 'Hindustan Global Enterprises',
          logo: '🌐',
          address: 'Tech Park Floor 4, Bangalore, India 560001',
          isActive: false
        }
      ];
    } catch (e) {
      return [
        {
          id: 'ORG-001',
          name: 'TaskEasy',
          logo: 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png',
          address: '101 Innovation Blvd, Tech Suite 500, Palo Alto, CA 94301',
          isActive: true
        }
      ];
    }
  });

  useEffect(() => {
    localStorage.setItem('tms_org_settings_list_v5', JSON.stringify(orgSettings));
  }, [orgSettings]);

  const activeOrg = orgSettings.find(o => o.isActive) || orgSettings[0] || { name: 'TaskEasy', logo: 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png', address: '' };

  const isImageUrl = (val: string) => {
    return Boolean(val && (val.startsWith('data:image/') || val.startsWith('http') || val.includes('ibb.co')));
  };

  const getDirectImageUrl = (val: string) => {
    if (!val) return '';
    if (val.includes('ibb.co/C5DMx90f') || val.includes('MDQGq1Nm')) {
      return 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png';
    }
    if (val.includes('ibb.co/') && !val.includes('i.ibb.co')) {
      const parts = val.split('ibb.co/');
      const code = parts[1]?.split('/')[0];
      if (code) {
        return `https://i.ibb.co/${code}/image.png`;
      }
    }
    return val;
  };

  const renderOrgLogo = (logoVal: string, sizeClass = "h-6 w-6") => {
    const imgSrc = getDirectImageUrl(logoVal);
    if (imgSrc && (imgSrc.startsWith('data:image/') || imgSrc.startsWith('http'))) {
      const defaultFit = sizeClass.includes('object-') ? '' : 'object-contain object-left';
      return (
        <img 
          src={imgSrc} 
          className={`${sizeClass} ${defaultFit}`} 
          alt="TaskEasy Logo" 
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            const fallback = 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png';
            if (target.src !== fallback) {
              target.src = fallback;
            }
          }}
        />
      );
    }
    return (
      <div className={`${sizeClass} bg-gradient-to-br from-indigo-600 via-blue-600 to-blue-700 text-white rounded-lg flex items-center justify-center font-bold shadow-xs shrink-0 select-none`}>
        <CheckSquare className="h-3.5 w-3.5 text-white" />
      </div>
    );
  };

  // Simple and recurring active subfilters
  const [simpleActiveView, setSimpleActiveView] = useState<'All' | 'EmployeeWisePending' | 'CategoryWise' | 'Logs'>('All');
  const [recurringActiveView, setRecurringActiveView] = useState<'recurring-master'>('recurring-master');

  // Multi-level master sub-tab state controlled globally for side menu synchronization
  const [masterSubTab, setMasterSubTab] = useState<'users' | 'customers' | 'categories' | 'designations' | 'settings'>('users');

  // Accordion menu groups open/collapsed states
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('tms_open_groups');
      return saved ? JSON.parse(saved) : {
        MASTER: true,
        TASKS: true,
        RECURRING: true,
      };
    } catch (e) {
      return {
        MASTER: true,
        TASKS: true,
        RECURRING: true,
      };
    }
  });

  // Mobile drawer sidebar state for responsive layouts
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Desktop sidebar collapsed state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('tms_sidebar_collapsed');
    return saved === 'true';
  });

  // Currently impersonating user
  const [currentUser, setCurrentUser] = useState<User>(() => {
    return (users && users.length > 0) ? users[0] : initialUsers[0];
  });
  const [currentRole, setCurrentRole] = useState<Role>(() => {
    return (users && users.length > 0) ? users[0].role : 'Admin';
  });

  // Notification Toast alert
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('tms_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('tms_categories', JSON.stringify(categories));
  }, [categories]);



  useEffect(() => {
    localStorage.setItem('tms_simple_tasks', JSON.stringify(simpleTasks));
  }, [simpleTasks]);

  // Auto-generate task rows in "All Tasks" view whenever a recurring task's Next Action Date is today
  // Runs on state changes and automatically every 30 minutes
  useEffect(() => {
    const runMasterRecurringTrigger = () => {
      if (!recurringTasks || recurringTasks.length === 0) return;

      const todayDate = new Date().toISOString().slice(0, 10);
      const nowTimestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

      let newTasksCreated = false;
      const newTasksToAdd: SimpleTask[] = [];

      const updatedRecurringTasks = recurringTasks.map(rt => {
        if (rt.status !== 'Active') return rt;

        const nextDate = calculateNextActionDate(rt);
        if (nextDate <= todayDate) {
          const lastTrigDate = rt.lastTriggeredDate ? rt.lastTriggeredDate.slice(0, 10) : '';
          if (lastTrigDate !== todayDate) {
            // Check if already spawned in simpleTasks today
            const alreadyExists = simpleTasks.some(
              st => st.recurringTaskId === rt.id && (st.date === todayDate || (st.createdAt && st.createdAt.slice(0, 10) === todayDate))
            );

            if (!alreadyExists) {
              const spawnedTask: SimpleTask = {
                id: 'T-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                title: rt.title,
                recurringTaskId: rt.id,
                firm: rt.firm || '',
                owner: rt.owner,
                category: rt.category,
                assignees: rt.assignees,
                remarks: rt.remarks,
                priority: rt.priority,
                date: todayDate,
                dueDate: todayDate,
                status: 'Not Yet Started',
                createdAt: todayDate,
                lastUpdateDate: nowTimestamp,
                lastUpdateRemarks: '',
              };
              newTasksToAdd.push(spawnedTask);
              newTasksCreated = true;
              return {
                ...rt,
                lastTriggeredDate: nowTimestamp,
              };
            }
          }
        }
        return rt;
      });

      if (newTasksCreated && newTasksToAdd.length > 0) {
        setSimpleTasks(prev => [...newTasksToAdd, ...prev]);
        setRecurringTasks(updatedRecurringTasks);
        triggerToast(`Auto-added ${newTasksToAdd.length} task row(s) to All Tasks view (Next Action Date is today).`);
      }
    };

    runMasterRecurringTrigger();

    // Set 1-hour interval timer for recurring master trigger (60 * 60 * 1000 ms)
    const ONE_HOUR_MS = 60 * 60 * 1000;
    const intervalId = setInterval(() => {
      runMasterRecurringTrigger();
    }, ONE_HOUR_MS);

    return () => clearInterval(intervalId);
  }, [recurringTasks, simpleTasks]);

  useEffect(() => {
    localStorage.setItem('tms_simple_logs', JSON.stringify(simpleLogs));
  }, [simpleLogs]);

  useEffect(() => {
    localStorage.setItem('tms_designations_list', JSON.stringify(designations));
  }, [designations]);

  useEffect(() => {
    localStorage.setItem('tms_open_groups', JSON.stringify(openGroups));
  }, [openGroups]);

  useEffect(() => {
    localStorage.setItem('tms_sidebar_collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);





  useEffect(() => {
    localStorage.setItem('tms_sidebar_collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('tms_open_groups', JSON.stringify(openGroups));
  }, [openGroups]);

  // Dynamic sidebar responsiveness for Tablet triggers (collapses automatically on md viewports)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        const saved = localStorage.getItem('tms_sidebar_collapsed');
        setIsSidebarCollapsed(saved === 'true');
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // trigger on load
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Toast auto-dismisser help
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4550);
  };

  // Profile Swapper handler
  const handleUserImpersonate = (userId: string) => {
    const match = users.find(u => u.id === userId);
    if (match) {
      setCurrentUser(match);
      setCurrentRole(match.role);
      triggerToast(`Logged in context changed securely to: ${match.name} (${match.role})`);
    }
  };

  // Reset to default seed records
  const handleResetToSeed = () => {
    if (confirm('Are you sure you want to reset all data back to the default seed values?')) {
      localStorage.clear();
      setUsers(initialUsers);
      setCategories(initialCategories);
      setSimpleTasks(initialSimpleTasks);
      setSimpleLogs(initialSimpleTaskLogs);
      setRecurringTasks(initialRecurringTasks);
      setRecurringLogs(initialRecurringLogs);
      setSimpleActiveView('All');
      setRecurringActiveView('recurring-master');
      setCurrentUser(initialUsers[0]);
      setCurrentRole('Admin');
      setActiveTab('Simple Tasks');
      setMasterSubTab('users');
      triggerToast('All database records successfully reset to default demo seed values!');
    }
  };

  // Delete all view data completely
  const handleDeleteAllData = () => {
    if (confirm('Are you absolutely sure you want to permanently delete ALL view and task data? This will clear all tasks, logs, and business categories.')) {
      setSimpleTasks([]);
      setSimpleLogs([]);
      setRecurringTasks([]);
      setRecurringLogs([]);
      setCategories([]);
      triggerToast('All view data successfully deleted!');
    }
  };

  // Reusable responsive Navigation Menu sidebar content
  const renderSidebarContent = (isCollapsed = false, isMobileDrawer = false) => {
    const menuGroups = [
      {
        id: 'TASKS',
        label: 'TASKS',
        items: [
          { id: 'all-tasks', label: 'All Tasks', icon: ClipboardList, action: () => { setActiveTab('Simple Tasks'); setSimpleActiveView('All'); } },
          { id: 'pending-tasks', label: 'Employee-wise Pending', icon: Hourglass, action: () => { setActiveTab('Simple Tasks'); setSimpleActiveView('EmployeeWisePending'); } },
          { id: 'category-wise-tasks', label: 'Department-wise Pending', icon: Layers, action: () => { setActiveTab('Simple Tasks'); setSimpleActiveView('CategoryWise'); } },
          { id: 'tasks-update-log', icon: History, label: 'Update Log', action: () => { setActiveTab('Simple Tasks'); setSimpleActiveView('Logs'); } },
        ]
      },
      ...(activeRecurringTask ? [{
        id: 'RECURRING',
        label: 'RECURRING TASKS',
        items: [
          { id: 'recurring-master', label: 'Recurring Master', icon: FolderKanban, action: () => { setActiveTab('Recurring Tasks'); setRecurringActiveView('recurring-master'); } },
        ]
      }] : []),
      {
        id: 'MASTER',
        label: 'MASTER',
        items: [
          { id: 'users', label: 'User', icon: Users, action: () => { setActiveTab('Master'); setMasterSubTab('users'); } },
          { id: 'customers', label: 'Customer', icon: Building2, action: () => { setActiveTab('Master'); setMasterSubTab('customers'); } },
          { id: 'designations', label: 'Designation', icon: Award, action: () => { setActiveTab('Master'); setMasterSubTab('designations' as any); } },
          { id: 'categories', label: 'Department', icon: Tags, action: () => { setActiveTab('Master'); setMasterSubTab('categories'); } },
          { id: 'settings', label: 'Settings', icon: Sliders, action: () => { setActiveTab('Master'); setMasterSubTab('settings' as any); } },
        ]
      }
    ];

    const getItemCount = (itemId: string): number | null => {
      const userTasks = currentRole === 'Employee' ? simpleTasks.filter(t => t.assignees?.includes(currentUser.name)) : simpleTasks;
      const isPendingStatus = (status?: string) => {
        const s = (status || '').trim().toLowerCase();
        return s !== 'completed' && s !== 'done' && !s.includes('completed') && !s.includes('closed') && !s.includes('finished');
      };
      const pendingTasksCount = userTasks.filter(task => isPendingStatus(task.status)).length;

      switch (itemId) {
        case 'users': return users.length;
        case 'customers': return customers.length;
        case 'designations': return designations.length;
        case 'categories': return categories.length;
        case 'all-tasks': return userTasks.length;
        case 'pending-tasks': return pendingTasksCount;
        case 'category-wise-tasks': return pendingTasksCount;
        case 'tasks-update-log': {
          const eligibleLogs = simpleLogs.filter(l => {
            if (currentRole === 'Employee') {
              const task = simpleTasks.find(t => t.id === l.taskId);
              const isAssignee = task?.assignees?.includes(currentUser.name);
              const isUpdater = l.updatedBy === currentUser.name;
              if (!isAssignee && !isUpdater) return false;
            }
            return true;
          });
          return eligibleLogs.length;
        }
        case 'recurring-master': return recurringTasks.length;
        case 'pending-recurring': return simpleTasks.filter(st => st.recurringTaskId && st.status !== 'Completed').length + recurringTasks.filter(t => t.status === 'Active').length;
        case 'fixed-days': return recurringTasks.filter(t => t.recurrenceType === 'Fixed Days').length;
        case 'weekly': return recurringTasks.filter(t => t.recurrenceType === 'Weekly').length;
        case 'monthly': return recurringTasks.filter(t => t.recurrenceType === 'Monthly').length;
        case 'yearly': return recurringTasks.filter(t => t.recurrenceType === 'Yearly').length;
        case 'recurring-update-log': return recurringLogs.length;
        default: return null;
      }
    };

    const isItemActive = (groupId: string, itemId: string) => {
      if (groupId === 'MASTER' && activeTab === 'Master' && masterSubTab === itemId) return true;
      
      if (groupId === 'TASKS' && activeTab === 'Simple Tasks') {
        if (itemId === 'all-tasks' && simpleActiveView === 'All') return true;
        if (itemId === 'pending-tasks' && simpleActiveView === 'EmployeeWisePending') return true;
        if (itemId === 'category-wise-tasks' && simpleActiveView === 'CategoryWise') return true;
        if (itemId === 'tasks-update-log' && simpleActiveView === 'Logs') return true;
      }

      if (groupId === 'RECURRING' && activeTab === 'Recurring Tasks') {
        return itemId === recurringActiveView;
      }
      
      return false;
    };

    const getItemStyle = (itemId: string, active: boolean) => {
      switch (itemId) {
        case 'dashboard':
          return active
            ? 'bg-indigo-600/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm'
            : 'text-slate-650 hover:bg-indigo-50/50 hover:text-indigo-700';
        // MASTER view items (4 views, 4 different colors!)
        case 'users':
          return active
            ? 'bg-red-600/90 text-white font-bold border-l-[3px] border-red-400 shadow-sm'
            : 'text-slate-650 hover:bg-red-50 hover:text-red-700';
        case 'customers':
          return active
            ? 'bg-amber-600/90 text-white font-bold border-l-[3px] border-amber-400 shadow-sm'
            : 'text-slate-650 hover:bg-amber-50 hover:text-amber-700';
        case 'categories':
          return active
            ? 'bg-emerald-600/90 text-white font-bold border-l-[3px] border-emerald-400 shadow-sm'
            : 'text-slate-655 hover:bg-emerald-50 hover:text-emerald-700';
        case 'statuses':
          return active
            ? 'bg-indigo-600/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm'
            : 'text-slate-650 hover:bg-indigo-50/50 hover:text-indigo-700';
        case 'designations':
          return active
            ? 'bg-indigo-600/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm'
            : 'text-slate-650 hover:bg-indigo-50/50 hover:text-indigo-700';
        case 'settings':
          return active
            ? 'bg-amber-600/90 text-white font-bold border-l-[3px] border-amber-400 shadow-sm'
            : 'text-slate-650 hover:bg-amber-50 hover:text-amber-700';

        // TASKS view items
        case 'all-tasks':
          return active
            ? 'bg-purple-600 text-white font-bold border-l-[3px] border-purple-400 shadow-sm'
            : 'text-slate-650 hover:bg-purple-50 hover:text-purple-700';
        case 'pending-tasks':
          return active
            ? 'bg-orange-600/90 text-white font-bold border-l-[3px] border-orange-400 shadow-sm'
            : 'text-slate-650 hover:bg-orange-50 hover:text-orange-700';
        case 'tasks-update-log':
          return active
            ? 'bg-indigo-600/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm'
            : 'text-slate-650 hover:bg-indigo-50 hover:text-indigo-700';

        // RECURRING_TASKS view items
        case 'fixed-days':
          return active
            ? 'bg-cyan-600/90 text-white font-bold border-l-[3px] border-cyan-400 shadow-sm'
            : 'text-slate-650 hover:bg-cyan-50 hover:text-cyan-700';
        case 'weekly':
          return active
            ? 'bg-teal-600/90 text-white font-bold border-l-[3px] border-teal-400 shadow-sm'
            : 'text-slate-650 hover:bg-teal-50 hover:text-teal-700';
        case 'monthly':
          return active
            ? 'bg-violet-600/90 text-white font-bold border-l-[3px] border-violet-400 shadow-sm'
            : 'text-slate-650 hover:bg-violet-50 hover:text-violet-700';
        case 'yearly':
          return active
            ? 'bg-pink-600/90 text-white font-bold border-l-[3px] border-pink-400 shadow-sm'
            : 'text-slate-650 hover:bg-pink-50 hover:text-pink-700';
        case 'recurring-update-log':
          return active
            ? 'bg-slate-600/90 text-white font-bold border-l-[3px] border-slate-450 shadow-sm'
            : 'text-slate-605 hover:bg-slate-100 hover:text-slate-705';
        case 'recurring-master':
          return active
            ? 'bg-fuchsia-600/90 text-white font-bold border-l-[3px] border-fuchsia-400 shadow-sm'
            : 'text-slate-650 hover:bg-fuchsia-50 hover:text-fuchsia-700';
        case 'pending-recurring':
          return active
            ? 'bg-amber-600/90 text-white font-bold border-l-[3px] border-amber-400 shadow-sm'
            : 'text-slate-650 hover:bg-amber-50 hover:text-amber-700';



        default:
          return active
            ? 'bg-indigo-600/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm'
            : 'text-slate-650 hover:bg-slate-100 hover:text-slate-900';
      }
    };

    const getCollapsedItemStyle = (itemId: string, active: boolean) => {
      switch (itemId) {
        case 'users':
          return active
            ? 'bg-red-600 text-white border-l-[3px] border-red-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-red-700 hover:bg-red-50';
        case 'customers':
          return active
            ? 'bg-amber-600 text-white border-l-[3px] border-amber-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50';
        case 'categories':
          return active
            ? 'bg-emerald-600 text-white border-l-[3px] border-emerald-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50';
        case 'all-tasks':
          return active
            ? 'bg-purple-600 text-white border-l-[3px] border-purple-350 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-purple-700 hover:bg-purple-50';
        case 'pending-tasks':
          return active
            ? 'bg-orange-600 text-white border-l-[3px] border-orange-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-orange-700 hover:bg-orange-50';
        case 'tasks-update-log':
          return active
            ? 'bg-indigo-600 text-white border-l-[3px] border-indigo-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50';

        case 'fixed-days':
          return active
            ? 'bg-cyan-600 text-white border-l-[3px] border-cyan-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-cyan-700 hover:bg-cyan-50';
        case 'weekly':
          return active
            ? 'bg-teal-600 text-white border-l-[3px] border-teal-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-teal-700 hover:bg-teal-50';
        case 'monthly':
          return active
            ? 'bg-violet-600 text-white border-l-[3px] border-violet-405 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-violet-750 hover:bg-violet-50';
        case 'yearly':
          return active
            ? 'bg-pink-600 text-white border-l-[3px] border-pink-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-pink-700 hover:bg-pink-50';
        case 'recurring-update-log':
          return active
            ? 'bg-slate-600 text-white border-l-[3px] border-slate-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-slate-700 hover:bg-slate-100';
        case 'recurring-master':
          return active
            ? 'bg-fuchsia-600 text-white border-l-[3px] border-fuchsia-400 scale-105 shadow-sm'
            : 'text-slate-605 hover:text-fuchsia-700 hover:bg-fuchsia-50';
        case 'pending-recurring':
          return active
            ? 'bg-amber-600 text-white border-l-[3px] border-amber-400 scale-105 shadow-sm'
            : 'text-slate-605 hover:text-amber-700 hover:bg-amber-50';



        default:
          return active
            ? 'bg-indigo-600 text-white border-l-[3px] border-indigo-400 scale-105 shadow-sm'
            : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50';
      }
    };

    const toggleGroup = (groupId: string) => {
      setOpenGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    return (
      <div className="flex flex-col h-full justify-between gap-3 overflow-hidden">
        
        {/* Brand/Heading in sidebar */}
        {!isMobileDrawer && (
          <div className={`shrink-0 px-2 flex items-center justify-between ${isCollapsed ? 'justify-center pb-2' : 'pb-3 border-b border-slate-200/80'}`}>
            {!isCollapsed && (
              <div className="flex items-center space-x-2 overflow-hidden mr-2 select-none flex-1">
                {isImageUrl(activeOrg.logo) ? (
                  <div className="h-12 w-full flex items-center overflow-hidden">
                    {renderOrgLogo(activeOrg.logo, "h-12 w-full object-cover object-left")}
                  </div>
                ) : (
                  <>
                    {renderOrgLogo(activeOrg.logo, "h-6 w-6")}
                    <span className="font-extrabold text-sm text-slate-800 uppercase tracking-wider truncate" title={activeOrg.name}>
                      {activeOrg.name}
                    </span>
                  </>
                )}
              </div>
            )}
            {isCollapsed && (
              <span className="select-none" title={activeOrg.name}>{renderOrgLogo(activeOrg.logo, "h-6 w-6")}</span>
            )}

            {/* Minimize collapse toggle inside Desktop Sidebar */}
            {!isCollapsed && (
              <button
                onClick={() => setIsSidebarCollapsed(true)}
                className="hidden md:flex items-center justify-center p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors shrink-0"
                title="Hide Left Menu"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Scrollable Navigation Items Container */}
        <div
          ref={!isMobileDrawer ? desktopSidebarScrollRef : undefined}
          onScroll={(e) => {
            if (!isMobileDrawer) {
              savedDesktopSidebarScrollTop.current = e.currentTarget.scrollTop;
            }
          }}
          className="flex-1 overflow-y-auto space-y-3.5 pr-1 min-h-0"
        >
          {/* Mini expand button for collapsed state */}
          {isCollapsed && (
            <div className="flex justify-center pb-2">
              <button
                onClick={() => setIsSidebarCollapsed(false)}
                className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 cursor-pointer"
                title="Expand Sidebar"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Standalone Dashboard Item */}
          {!isCollapsed ? (
            <div className="bg-indigo-50/50 border border-indigo-200/50 p-1.5 rounded-xl">
              <button
                onClick={() => {
                  setActiveTab('Dashboard');
                  if (isMobileDrawer) setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-bold rounded-lg transition-all text-left cursor-pointer ${
                  activeTab === 'Dashboard'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-indigo-950 hover:bg-indigo-100/70 hover:text-indigo-800'
                }`}
              >
                <LayoutDashboard className={`h-4 w-4 shrink-0 ${activeTab === 'Dashboard' ? 'text-white' : 'text-indigo-600'}`} />
                <span className="text-[12px] font-extrabold tracking-wide">Dashboard</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center py-1 bg-indigo-50/50 border border-indigo-200/50 p-1 rounded-xl mb-1">
              <button
                title="Dashboard"
                onClick={() => {
                  setActiveTab('Dashboard');
                  setIsSidebarCollapsed(false);
                }}
                className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer ${
                  activeTab === 'Dashboard'
                    ? 'bg-indigo-600 text-white scale-105 shadow-sm'
                    : 'text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100/80'
                }`}
              >
                <LayoutDashboard className="h-4.5 w-4.5" />
              </button>
            </div>
          )}

          {/* Accordion groups navigation container */}
          <div className="space-y-3.5">
            {menuGroups.map(group => {
              const isOpen = openGroups[group.id] ?? false;

              // Dynamic design specifications per left menu segment
              let cardBgClass = 'bg-slate-50 border border-slate-200/60 p-1.5 rounded-xl'; 
              let titleColorClass = 'text-slate-600';
              let hoverItemClass = 'hover:bg-slate-100 hover:text-slate-900';
              let activeItemClass = 'bg-indigo-650/90 text-white font-bold border-l-[3px] border-indigo-400 shadow-sm';
              let bulletBarBorderClass = 'border-slate-200';
              let groupHeaderHoverClass = 'hover:text-slate-900';
              let arrowColorClass = 'text-slate-400';

              if (group.id === 'MASTER') {
                cardBgClass = 'bg-amber-50/50 border border-amber-200/40 p-1.5 rounded-xl';
                titleColorClass = 'text-amber-800';
                hoverItemClass = 'hover:bg-amber-100 hover:text-amber-900';
                activeItemClass = 'bg-amber-600/95 text-white font-bold border-l-[3px] border-amber-400 shadow-sm';
                bulletBarBorderClass = 'border-amber-200/60';
                groupHeaderHoverClass = 'hover:text-amber-900';
                arrowColorClass = 'text-amber-500/80';
              } else if (group.id === 'TASKS') {
                cardBgClass = 'bg-purple-50/50 border border-purple-200/40 p-1.5 rounded-xl';
                titleColorClass = 'text-purple-855';
                hoverItemClass = 'hover:bg-purple-100 hover:text-purple-900';
                activeItemClass = 'bg-purple-600 text-white font-bold border-l-[3px] border-purple-400 shadow-sm';
                bulletBarBorderClass = 'border-purple-200/60';
                groupHeaderHoverClass = 'hover:text-purple-900';
                arrowColorClass = 'text-purple-500/80';
              } else if (group.id === 'RECURRING') {
                cardBgClass = 'bg-amber-50/50 border border-amber-200/40 p-1.5 rounded-xl';
                titleColorClass = 'text-amber-800';
                hoverItemClass = 'hover:bg-amber-100 hover:text-amber-900';
                activeItemClass = 'bg-amber-600 text-white font-bold border-l-[3px] border-amber-400 shadow-sm';
                bulletBarBorderClass = 'border-amber-200/60';
                groupHeaderHoverClass = 'hover:text-amber-900';
                arrowColorClass = 'text-amber-500/80';
              }

              // Collapsed view fallback: render just direct active icon buttons
              if (isCollapsed) {
                let badgeClass = 'bg-slate-50 border border-slate-200 p-1 rounded-xl mb-1.5';
                let itemActiveClass = 'bg-indigo-605 text-white border-l-[3px] border-indigo-450 scale-105 shadow-sm';
                let itemHoverClass = 'text-slate-500 hover:text-slate-900 hover:bg-slate-100';

                if (group.id === 'MASTER') {
                  badgeClass = 'bg-amber-50 border border-amber-200/60 p-1 rounded-xl mb-1.5';
                  itemActiveClass = 'bg-amber-600 text-white border-l-[3px] border-amber-400 scale-105 shadow-sm';
                  itemHoverClass = 'text-amber-700 hover:text-amber-900 hover:bg-amber-100';
                } else if (group.id === 'TASKS') {
                  badgeClass = 'bg-purple-50 border border-purple-200/60 p-1 rounded-xl mb-1.5';
                  itemActiveClass = 'bg-purple-600 text-white border-l-[3px] border-purple-300 scale-105 shadow-sm';
                  itemHoverClass = 'text-purple-700 hover:text-purple-900 hover:bg-purple-100';
                } else if (group.id === 'RECURRING') {
                  badgeClass = 'bg-amber-50 border border-amber-200/60 p-1 rounded-xl mb-1.5';
                  itemActiveClass = 'bg-amber-600 text-white border-l-[3px] border-amber-400 scale-105 shadow-sm';
                  itemHoverClass = 'text-amber-700 hover:text-amber-900 hover:bg-amber-100';
                }

                 return (
                  <div key={group.id} className={`flex flex-col items-center space-y-1.5 py-1.5 ${badgeClass}`}>
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const active = isItemActive(group.id, item.id);
                      const count = getItemCount(item.id);
                      return (
                        <button
                          key={item.id}
                          title={`${group.label} &bull; ${item.label} (${count ?? 0})`}
                          onClick={() => {
                            item.action();
                            setIsSidebarCollapsed(false);
                          }}
                          className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer ${
                            getCollapsedItemStyle(item.id, active)
                          }`}
                        >
                          <Icon className={`h-4.5 w-4.5 transition-colors ${getSidebarIconColor(item.id, active)}`} />
                          {count !== null && count > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[8px] font-black text-white shadow-xs animate-scale-up">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              }

              return (
                <div key={group.id} className={`${cardBgClass} space-y-1`}>
                  
                  {/* Collapsible Group Header Bar */}
                  <button
                    onClick={() => toggleGroup(group.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-[10px] font-black uppercase tracking-wider ${titleColorClass} ${groupHeaderHoverClass} cursor-pointer transition-colors text-left`}
                  >
                    <span>{group.label}</span>
                    {isOpen ? (
                      <ChevronUp className={`h-3.5 w-3.5 ${arrowColorClass} shrink-0`} />
                    ) : (
                      <ChevronDown className={`h-3.5 w-3.5 ${arrowColorClass} shrink-0`} />
                    )}
                  </button>

                  {/* Sub-items block with beautiful vertical line support */}
                   {isOpen && (
                    <div className="space-y-0.5 mt-1 transition-all animate-fade-in">
                      {group.items.map(item => {
                        const Icon = item.icon;
                        const active = isItemActive(group.id, item.id);
                        const count = getItemCount(item.id);
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              item.action();
                              setIsMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all text-left cursor-pointer group ${
                              getItemStyle(item.id, active)
                            }`}
                          >
                            <div className="flex items-center space-x-2.5 min-w-0 mr-1.5">
                              <Icon className={`h-4 w-4 shrink-0 transition-colors ${getSidebarIconColor(item.id, active)}`} />
                              <span className="text-[11.5px] font-bold leading-snug whitespace-normal break-words">{item.label}</span>
                            </div>
                            {count !== null && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold transition-all shrink-0 ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : group.id === 'MASTER'
                                    ? 'bg-amber-100 text-amber-800 group-hover:bg-amber-200 group-hover:text-amber-900'
                                    : group.id === 'TASKS'
                                      ? 'bg-purple-100 text-purple-805 group-hover:bg-purple-200 group-hover:text-purple-900'
                                      : group.id === 'RECURRING'
                                        ? 'bg-amber-100 text-amber-800 group-hover:bg-amber-200 group-hover:text-amber-900'
                                        : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-800'
                              }`}>
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                </div>
              );
            })}
          </div>


        </div>

        {/* User account details logged in inside sidebar footer with Logout & Exit buttons */}
        <div className="shrink-0 pt-3 border-t border-slate-200 px-1">
          {isCollapsed ? (
            <div className="flex flex-col items-center space-y-2.5">
              {!currentUser.isActive && (
                <div className="text-red-600 animate-pulse" title="This profile is locked">
                  <AlertOctagon className="h-5 w-5" />
                </div>
              )}
              <div 
                className="h-9 w-9 bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-full flex items-center justify-center font-bold uppercase text-xs"
                title={`${currentUser.name} (${currentUser.designation})`}
              >
                {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
              </div>
              <button
                onClick={() => setIsAuthenticated(false)}
                className="p-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-lg cursor-pointer transition-all"
                id="menu-btn-logout-collapsed"
                title="Logout"
              >
                <LogOut className="h-4 w-4 shrink-0" />
              </button>
            </div>
          ) : (
            <>
              {/* Warning block for INACTIVE selected user */}
              {!currentUser.isActive && (
                <div className="bg-red-50 border border-red-200 p-2.5 rounded-xl text-red-700 space-y-1 text-[10px] animate-pulse mb-2">
                  <div className="flex items-center space-x-1 font-bold">
                    <AlertOctagon className="h-3.5 w-3.5 text-red-500" />
                    <span>Inactive Restricted</span>
                  </div>
                  <p className="text-[9px] leading-relaxed text-slate-500">This profile is locked (isActive: false).</p>
                </div>
              )}

              {/* User badge with Logout button integrated on the right */}
              <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2.5 min-w-0 flex-1 mr-2">
                  <div className="h-8 w-8 bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-full flex items-center justify-center font-bold text-xs shrink-0">
                    {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                  </div>
                  <div className="truncate min-w-0">
                    <span className="font-bold block text-slate-800 text-[11px] leading-tight truncate" title={currentUser.name}>
                      {currentUser.name}
                    </span>
                    <span className="text-[9px] block text-slate-500 italic font-medium leading-tight truncate mt-0.5" title={currentUser.designation}>
                      {currentUser.designation}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsAuthenticated(false)}
                  className="p-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-lg cursor-pointer transition-all shrink-0"
                  id="menu-btn-logout"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  // -- Master Controllers --
  const handleAddUser = (user: User) => {
    setUsers(prev => {
      const exists = prev.some(u => u.id === user.id);
      if (exists) {
        return prev.map(u => (u.id === user.id ? user : u));
      }
      return [...prev, user];
    });
    triggerToast(`Added new user record: ${user.name}`);
  };

  const handleUpdateUser = (user: User) => {
    setUsers(users.map(u => (u.id === user.id ? user : u)));
    triggerToast(`Updated details for user: ${user.name}`);
  };

  const handleDeleteUser = (id: string) => {
    setUsers(prev => {
      const updated = prev.filter(u => u.id !== id);
      if (currentUser.id === id && updated.length > 0) {
        setCurrentUser(updated[0]);
      }
      return updated;
    });
    triggerToast('User record deleted successfully.');
  };

  const handleAddCategory = (cat: Category) => {
    setCategories(prev => {
      const normName = cat.name.trim().toLowerCase();
      const existingIndex = prev.findIndex(
        c => c.id === cat.id || c.name.trim().toLowerCase() === normName
      );
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = { ...prev[existingIndex], ...cat };
        return updated;
      }
      return [...prev, cat];
    });
    triggerToast(`Saved department: ${cat.name}`);
  };

  const handleToggleCategory = (id: string) => {
    setCategories(categories.map(c => (c.id === id ? { ...c, isActive: !c.isActive } : c)));
    triggerToast('Category status toggled successfully.');
  };

  const handleDeleteCategory = (id: string) => {
    setCategories(prev => prev.filter(c => c.id !== id));
    triggerToast('Category deleted successfully.');
  };

  const sendTelegramNotification = async (
    task: { title: string; category: string; firm?: string; owner: string; priority: string; status: string; remarks?: string; lastUpdateRemarks?: string; dueDate?: string; id?: string },
    type: 'Created' | 'Edited' | 'Recurring Created' | 'Recurring Edited' | 'Updated'
  ) => {
    if (!activeTelegramMessage || !telegramTokenId) return;

    const cleanToken = telegramTokenId.trim();
    if (!cleanToken || cleanToken.includes('demo_bot_token') || cleanToken.includes('example_bot_token') || cleanToken === '7891234567:AAFx_demo_bot_token_key') {
      console.log('Telegram notification skipped: Telegram Bot Token is unconfigured or placeholder.');
      return;
    }

    // Find the department/category to get its telegramChatId
    const dept = categories.find(c => c.name.toLowerCase() === task.category.toLowerCase());
    const chatId = dept?.telegramChatId?.trim();
    if (!chatId) {
      console.log(`No Telegram Chat ID configured for category: ${task.category}`);
      return;
    }

    const escapeHTML = (text: string) => {
      if (!text) return '';
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    };

    const titleEmoji = type.includes('Created') ? '🆕' : (type.includes('Updated') ? '🔄' : '✏️');
    const isRecurring = type.includes('Recurring');
    
    const isCreated = type.includes('Created');
    const isUpdated = type.includes('Updated');
    
    let message = `<b>${titleEmoji} ${isRecurring ? 'Recurring ' : ''}Task ${isCreated ? 'Created' : (isUpdated ? 'Updated' : 'Edited')}</b>\n\n` +
      `<b>Task:</b> ${escapeHTML(task.title)}\n` +
      `<b>Department:</b> ${escapeHTML(task.category)}\n` +
      `<b>Firm:</b> ${escapeHTML(task.firm || 'N/A')}\n` +
      `<b>Owner:</b> ${escapeHTML(task.owner)}\n`;
      
    if (!isUpdated) {
      message += `<b>Priority:</b> ${escapeHTML(task.priority)}\n`;
    }
    
    if (task.dueDate) {
      message += `<b>Due Date:</b> ${escapeHTML(task.dueDate)}\n`;
    }
    
    if (!isCreated) {
      message += `<b>Status:</b> ${escapeHTML(task.status)}\n`;
    }
    
    message += `<b>Remarks:</b> ${escapeHTML(task.lastUpdateRemarks || task.remarks || 'None')}`;

    try {
      const response = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
        }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        const description = errData?.description || response.statusText || 'Unauthorized';
        if (response.status === 401) {
          console.warn('Telegram notification skipped: Telegram Bot Token is unauthorized or invalid (401). Configure a valid token in Master -> Settings.');
        } else if (response.status === 400) {
          console.warn(`Telegram notification warning (400 Bad Request): ${description}. Please verify Chat ID "${chatId}" for category "${task.category}".`);
        } else {
          console.warn(`Telegram notification response (${response.status}):`, description);
        }
      } else {
        console.log('Telegram notification sent successfully to', chatId);
      }
    } catch (error) {
      console.warn('Failed to dispatch Telegram notification:', error);
    }
  };



  // -- Simple Task Controllers --
  const handleAddTask = (task: SimpleTask) => {
    setSimpleTasks([task, ...simpleTasks]);
    triggerToast('Task Added');
    sendTelegramNotification(task, 'Created');
  };

  const handleUpdateTask = (
    taskId: string,
    newStatus: string,
    remarks: string,
    updaterName: string,
    minutes?: string,
    nextActionDate?: string
  ) => {
    // Update task status
    setSimpleTasks(
      simpleTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              status: newStatus,
              lastUpdateDate: todayStr + ' 14:15',
              lastUpdateRemarks: remarks,
              nextActionDate: newStatus === 'Completed' ? undefined : (nextActionDate !== undefined ? nextActionDate : t.nextActionDate),
            }
          : t
      )
    );

    // Append log history
    const logObj: SimpleTaskActionLog = {
      id: 'TL' + (simpleLogs.length + 1),
      taskId,
      updateDate: todayStr + ' 14:15',
      updatedBy: updaterName,
      status: newStatus,
      remarks: remarks,
      minutes,
      nextActionDate: newStatus === 'Completed' ? undefined : nextActionDate,
    };
    setSimpleLogs([ ...simpleLogs, logObj ]);
    triggerToast('Task Updated');
    const updatedTask = simpleTasks.find(t => t.id === taskId);
    if (updatedTask) {
      const finalTask = { ...updatedTask, status: newStatus, lastUpdateRemarks: remarks, nextActionDate: newStatus === 'Completed' ? undefined : (nextActionDate !== undefined ? nextActionDate : updatedTask.nextActionDate) };
      sendTelegramNotification(finalTask, 'Updated');
    }
  };

  const handleEditSimpleTask = (updatedTask: SimpleTask) => {
    setSimpleTasks(simpleTasks.map(t => t.id === updatedTask.id ? updatedTask : t));
    triggerToast('Task Edited');
  };

  const handleDeleteSimpleTask = (taskId: string) => {
    setSimpleTasks(prev => prev.filter(t => t.id !== taskId));
    setSimpleLogs(prev => prev.filter(l => l.taskId !== taskId));
    triggerToast('Task deleted completely from system');
  };

  const handleDeleteSimpleLog = (logId: string) => {
    setSimpleLogs(simpleLogs.filter(l => l.id !== logId));
    triggerToast('Verification update log deleted successfully.');
  };

  // -- Recurring Task Controllers --
  const handleAddRecurringTask = (task: RecurringTask) => {
    setRecurringTasks([task, ...recurringTasks]);
    sendTelegramNotification(task, 'Recurring Created');
  };

  const handleEditRecurringTask = (task: RecurringTask) => {
    setRecurringTasks(recurringTasks.map(t => t.id === task.id ? task : t));
  };

  const handleDeleteRecurringTask = (id: string) => {
    setRecurringTasks(prev => prev.filter(t => t.id !== id));
    setRecurringLogs(prev => prev.filter(l => l.recurringTaskId !== id));
    triggerToast('Recurring task schedule deleted');
  };

  const handleToggleRecurringTaskStatus = (id: string) => {
    setRecurringTasks(
      recurringTasks.map(t =>
        t.id === id
          ? { ...t, status: t.status === 'Active' ? 'Paused' : 'Active' }
          : t
      )
    );
  };

  const handleTriggerTaskManually = (id: string) => {
    const task = recurringTasks.find(t => t.id === id);
    if (!task) return;

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

    // 1. Create a recurring trigger log
    const logObj: RecurringTaskActionLog = {
      id: 'RL-' + Date.now(),
      recurringTaskId: id,
      recurringTaskTitle: task.title,
      triggerDate: timestamp,
      status: 'Triggered',
      remarks: `Manual run triggered successfully by ${currentUser.name}. Created task instance in active backlog.`,
    };

    setRecurringLogs([logObj, ...recurringLogs]);

    // 2. Automatically generate an active simple task instance
    const generatedTask: SimpleTask = {
      id: 'T-' + Date.now(),
      title: task.title,
      recurringTaskId: id,
      firm: task.firm,
      owner: task.owner,
      category: task.category,
      assignees: task.assignees,
      remarks: task.remarks,
      priority: task.priority,
      date: todayStr,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'Not Yet Started',
      lastUpdateDate: timestamp,
      lastUpdateRemarks: 'Generated automatically from recurring compliance template.',
    };

    setSimpleTasks([generatedTask, ...simpleTasks]);

    // 3. Update the lastTriggeredDate on the recurring task
    setRecurringTasks(
      recurringTasks.map(t =>
        t.id === id
          ? { ...t, lastTriggeredDate: timestamp }
          : t
      )
    );

    triggerToast(`Instance of "${task.title}" spawned in All Tasks backlog!`);
  };

  const getWorkspaceBgClass = () => {
    if (activeTab === 'Master') {
      return 'bg-cyan-50/40 text-slate-800';
    }
    if (activeTab === 'Simple Tasks') {
      if (simpleActiveView === 'All') return 'bg-sky-50/40 text-slate-800';
      if (simpleActiveView === 'EmployeeWisePending') return 'bg-cyan-50/40 text-slate-800';
      if (simpleActiveView === 'CategoryWise') return 'bg-emerald-50/40 text-slate-800';
      if (simpleActiveView === 'Logs') return 'bg-blue-50/50 text-slate-800';
    }
    if (activeTab === 'Recurring Tasks') {
      return 'bg-amber-50/40 text-slate-800';
    }

    return 'bg-slate-50 text-slate-800';
  };

  const getSidebarBgClass = () => {
    return 'bg-white border-slate-200';
  };

  const getActiveViewBadgeDetails = () => {
    if (activeTab === 'Dashboard') {
      return { text: 'Dashboard', bg: 'bg-indigo-100 border-indigo-200/60 text-indigo-800', dot: 'bg-indigo-600' };
    }
    if (activeTab === 'Master') {
      if (masterSubTab === 'users') return { text: 'User', bg: 'bg-rose-100 border-rose-200/60 text-rose-800', dot: 'bg-rose-500' };
      if (masterSubTab === 'customers' as any) return { text: 'Customer', bg: 'bg-amber-100 border-amber-200/60 text-amber-800', dot: 'bg-amber-600' };
      if (masterSubTab === 'statuses' as any) return { text: 'Status', bg: 'bg-teal-100 border-teal-200/60 text-teal-800', dot: 'bg-teal-500' };
      if (masterSubTab === 'designations' as any) return { text: 'Designation', bg: 'bg-fuchsia-100 border-fuchsia-200/60 text-fuchsia-800', dot: 'bg-fuchsia-500' };
      if (masterSubTab === 'categories') return { text: 'Department', bg: 'bg-emerald-100 border-emerald-200/60 text-emerald-800', dot: 'bg-emerald-500' };
    }
    if (activeTab === 'Simple Tasks') {
      if (simpleActiveView === 'Pending') return { text: 'Pending Tasks', bg: 'bg-blue-100 border-blue-200/60 text-blue-800', dot: 'bg-blue-500' };
      if (simpleActiveView === 'All') return { text: 'All Tasks', bg: 'bg-purple-100 border-purple-200/60 text-purple-800', dot: 'bg-purple-500' };
      if (simpleActiveView === 'EmployeeWisePending') return { text: 'Employee-wise Pending', bg: 'bg-orange-100 border-orange-200/60 text-orange-855', dot: 'bg-orange-500' };
      if (simpleActiveView === 'CategoryWise') return { text: 'Department-wise Pending', bg: 'bg-emerald-100 border-emerald-200/60 text-emerald-855', dot: 'bg-emerald-500' };
      if (simpleActiveView === 'Logs') return { text: 'Update Log', bg: 'bg-indigo-100 border-indigo-200/60 text-indigo-850', dot: 'bg-indigo-500' };
    }
    if (activeTab === 'Recurring Tasks') {
      if (recurringActiveView === 'recurring-master') return { text: 'Recurring Master', bg: 'bg-amber-100 border-amber-200/60 text-amber-800', dot: 'bg-amber-500' };
      if (recurringActiveView === 'pending-recurring') return { text: 'Pending Recurring Tasks', bg: 'bg-amber-100 border-amber-200/60 text-amber-800', dot: 'bg-amber-500' };
      if (recurringActiveView === 'fixed-days') return { text: 'Fixed Days', bg: 'bg-cyan-100 border-cyan-200/60 text-cyan-800', dot: 'bg-cyan-500' };
      if (recurringActiveView === 'weekly') return { text: 'Weekly', bg: 'bg-teal-100 border-teal-200/60 text-teal-800', dot: 'bg-teal-500' };
      if (recurringActiveView === 'monthly') return { text: 'Monthly', bg: 'bg-violet-100 border-violet-200/60 text-violet-800', dot: 'bg-violet-500' };
      if (recurringActiveView === 'yearly') return { text: 'Yearly', bg: 'bg-pink-100 border-pink-200/60 text-pink-800', dot: 'bg-pink-500' };
      if (recurringActiveView === 'recurring-update-log') return { text: 'Action log', bg: 'bg-slate-100 border-slate-200 text-slate-800', dot: 'bg-slate-500' };
    }
    return { text: 'Active View', bg: 'bg-slate-100 border-slate-200 text-slate-800', dot: 'bg-indigo-500' };
  };

  if (!isAuthenticated) {
    return (
      <LoginPage
        users={users}
        onLogin={(loggedInUser) => {
          if (loggedInUser) {
            setCurrentUser(loggedInUser);
            setCurrentRole(loggedInUser.role);
          }
          setIsAuthenticated(true);
        }}
        logo={activeOrg?.logo}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* Toast Notification Card */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[100] bg-slate-900 text-slate-100 px-4 py-3.5 rounded-xl shadow-xl border border-slate-700/50 flex items-center space-x-2.5 max-w-sm">
          <Sparkles className="h-4.5 w-4.5 text-amber-400 shrink-0 animate-pulse" />
          <p className="text-xs font-semibold leading-normal">{toastMessage}</p>
        </div>
      )}

      {/* Primary Top Header Navigation Bar (Extremely clean, modern, and sticky) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 md:px-6 py-3 flex items-center justify-between shadow-3xs">
        
        {/* Brand identity / navigation toggle / View name badge on left */}
        <div className="flex items-center space-x-3">
          {/* Mobile hamburger menu toggle */}
          <button
            id="mobile-drawer-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -ml-1 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 md:hidden transition-colors cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop Left Menu Toggle Button (Show/Hide full left menu) */}
          <button
            id="desktop-sidebar-toggle"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden md:flex items-center justify-center p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
            aria-label={isSidebarCollapsed ? "Show Left Menu" : "Hide Left Menu"}
            title={isSidebarCollapsed ? "Show Left Menu" : "Hide Left Menu"}
          >
            <PanelLeft className="h-5 w-5" />
          </button>

          {/* View Name Badge on left side */}
          <div className={`flex items-center px-3 py-1.5 rounded-lg border ${getActiveViewBadgeDetails().bg}`}>
            <span className="text-xs font-black uppercase tracking-widest whitespace-nowrap">
              {getActiveViewBadgeDetails().text}
            </span>
          </div>
        </div>

        {/* Top Right Header area - Add Button */}
        <div className="flex items-center space-x-2.5 bg-transparent">
          {activeTab !== 'Dashboard' && !(activeTab === 'Simple Tasks' && simpleActiveView === 'Logs') && !(activeTab === 'Master' && masterSubTab === 'settings') && (
            <button
              type="button"
              onClick={handleHeaderAddClick}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold rounded-lg shadow-2xs transition-all cursor-pointer text-xs"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Multi-screen layout container */}
      <div className="flex-1 flex flex-col md:flex-row relative">
        
        {/* AnimatePresence for Mobile Drawer Overlay Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              {/* Dim backdrop filter */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-3xs z-50 md:hidden"
                id="mobile-drawer-backdrop"
              />

              {/* Slide-out Sidebar Menu Draw Container */}
              <motion.div
                initial={{ x: '-105%' }}
                animate={{ x: 0 }}
                exit={{ x: '-105%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="fixed inset-y-0 left-0 w-72 text-slate-850 flex flex-col justify-between py-6 px-4 z-55 md:hidden shadow-2xl border-r bg-white border-slate-200"
                id="mobile-drawer-sidebar"
              >
                <div className="flex flex-col h-full">
                  {/* Close drawer button inside sidebar header */}
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200">
                    <div className="flex items-center overflow-hidden mr-2 flex-1 select-none">
                      {isImageUrl(activeOrg.logo) ? (
                        <div className="h-12 w-full flex items-center overflow-hidden">
                          {renderOrgLogo(activeOrg.logo, "h-12 w-full object-cover object-left")}
                        </div>
                      ) : (
                        <>
                          {renderOrgLogo(activeOrg.logo, "h-6 w-6")}
                          <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider truncate ml-2" title={activeOrg.name}>
                            {activeOrg.name}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
                      aria-label="Close menu drawer"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>
                  
                  {/* Navigation Drawer Content */}
                  <div className="flex-1 overflow-y-auto pr-1">
                    {renderSidebarContent(false, true)}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
 
        {/* Permanent Sidebar Menu for Desktop layout (hidden below md breakpoint or when collapsed) */}
        {!isSidebarCollapsed && (
          <aside className={`hidden md:flex flex-col justify-between py-5 px-3.5 shrink-0 border-r text-slate-700 shadow-xs transition-all duration-300 h-[calc(100vh-60px)] sticky top-[60px] overflow-hidden w-64 ${getSidebarBgClass()}`}>
            {renderSidebarContent(false)}
          </aside>
        )}

        {/* Primary Screen workspace wrapper (With height offsets to fit footer/headers beautifully) */}
        <main className={`flex-1 p-2 sm:p-6 md:p-8 space-y-6 max-h-[calc(100vh-60px)] overflow-y-auto transition-all duration-500 ease-in-out ${getWorkspaceBgClass()}`}>
          
          {activeTab === 'Dashboard' && (
            <DashboardTab
              onNavigateToTasks={(filters) => {
                setDashboardFilters({ ...filters, ts: Date.now() });
                setSimpleActiveView('EmployeeWisePending');
                setActiveTab('Simple Tasks');
              }}
              currentUser={currentUser}
              currentRole={currentRole}
              users={users}
              simpleTasks={simpleTasks}
              simpleLogs={simpleLogs}
              recurringTasks={recurringTasks}
              categories={categories}
              customers={customers}
              onQuickAction={handleQuickAction}
              triggerToast={triggerToast}
              activeRecurringTask={activeRecurringTask}
            />
          )}

           {activeTab === 'Master' && (
            <MasterTab
              key={`master-${masterSubTab}`}
              currentRole={currentRole}
              currentUser={currentUser}
              users={users}
              categories={categories}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onAddCategory={handleAddCategory}
              onToggleCategory={handleToggleCategory}
              onDeleteCategory={handleDeleteCategory}
              activeSubTab={masterSubTab as any}
              onActiveSubTabChange={setMasterSubTab as any}
              designations={designations}
              setDesignations={setDesignations}
              clients={customers}
              setClients={setCustomers}
              orgSettings={orgSettings}
              setOrgSettings={setOrgSettings}
              theme={theme}
              setTheme={setTheme}
              telegramTokenId={telegramTokenId}
              setTelegramTokenId={setTelegramTokenId}
              activeTelegramMessage={activeTelegramMessage}
              setActiveTelegramMessage={setActiveTelegramMessage}
              activeRecurringTask={activeRecurringTask}
              setActiveRecurringTask={setActiveRecurringTask}
              autoOpenModalKey={autoOpenModalKey}
              onResetAutoOpenModalKey={() => setAutoOpenModalKey(null)}
            />
          )}

          {activeTab === 'Simple Tasks' && (
            <SimpleTasksTab
              dashboardFilters={dashboardFilters}
              key={`tasks-${simpleActiveView}`}
              currentRole={currentRole}
              currentUser={currentUser}
              tasks={simpleTasks}
              logs={simpleLogs}
              categories={categories}
              statuses={statuses}
              users={users}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onEditTask={handleEditSimpleTask}
              onDeleteTask={handleDeleteSimpleTask}
              onDeleteLog={handleDeleteSimpleLog}
              activeView={simpleActiveView}
              triggerToast={triggerToast}
              autoOpenModalKey={autoOpenModalKey}
              onResetAutoOpenModalKey={() => setAutoOpenModalKey(null)}
            />
          )}

          {activeTab === 'Recurring Tasks' && activeRecurringTask && (
            <RecurringTasksTab
              key={`recurring-${recurringActiveView}`}
              currentRole={currentRole}
              currentUser={currentUser}
              recurringTasks={recurringTasks}
              recurringLogs={recurringLogs}
              categories={categories}
              users={users}
              onAddRecurringTask={handleAddRecurringTask}
              onEditRecurringTask={handleEditRecurringTask}
              onDeleteRecurringTask={handleDeleteRecurringTask}
              onToggleRecurringTaskStatus={handleToggleRecurringTaskStatus}
              onTriggerTaskManually={handleTriggerTaskManually}
              activeView={recurringActiveView}
              triggerToast={triggerToast}
              simpleTasks={simpleTasks}
              onUpdateSimpleTasks={setSimpleTasks}
              autoOpenModalKey={autoOpenModalKey}
              onResetAutoOpenModalKey={() => setAutoOpenModalKey(null)}
            />
          )}



 
        </main>
      </div>

    </div>
  );
}
